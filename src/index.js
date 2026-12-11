const UL_RGBA_DESC = [
  0x06, 0x0e, 0x2b, 0x34, 0x02, 0x53, 0x01, 0x01, 0x0d, 0x01, 0x01, 0x01, 0x01, 0x01, 0x29,
];
const UL_CDCI_DESC = [
  0x06, 0x0e, 0x2b, 0x34, 0x02, 0x53, 0x01, 0x01, 0x0d, 0x01, 0x01, 0x01, 0x01, 0x01, 0x28,
];
const UL_WAVE_DESC = [
  0x06, 0x0e, 0x2b, 0x34, 0x02, 0x53, 0x01, 0x01, 0x0d, 0x01, 0x01, 0x01, 0x01, 0x01, 0x48,
];
const UL_MCA_CHANNEL_SUBDESC = [
  0x06, 0x0e, 0x2b, 0x34, 0x02, 0x53, 0x01, 0x01, 0x0d, 0x01, 0x01, 0x01, 0x01, 0x01, 0x6b,
];
const UL_PRIMER_PACK = [
  0x06, 0x0e, 0x2b, 0x34, 0x02, 0x05, 0x01, 0x01, 0x0d, 0x01, 0x02, 0x01, 0x01, 0x05, 0x01,
];
const UL_MCA_LABEL_DICT_ID = '060e2b340101010e0103070101000000';
const UL_MCA_CHANNEL_ID = '060e2b340101010e0103040a00000000';
const UL_STEREO_SUBDESC = [
  0x06, 0x0e, 0x2b, 0x34, 0x02, 0x53, 0x01, 0x01, 0x0d, 0x01, 0x01, 0x01, 0x01, 0x01, 0x63,
];
const UL_CRYPTO_CONTEXT = [
  0x06, 0x0e, 0x2b, 0x34, 0x02, 0x53, 0x01, 0x01, 0x0d, 0x01, 0x04, 0x01, 0x02, 0x02, 0x00,
];

const CHANNEL_LABELS = {
  '03020101': 'L',
  '03020102': 'R',
  '03020103': 'C',
  '03020104': 'LFE',
  '03020105': 'Ls',
  '03020106': 'Rs',
  '03020107': 'Lss',
  '03020108': 'Rss',
  '03020109': 'Lrs',
  '0302010a': 'Rrs',
  '0302010b': 'Lc',
  '0302010c': 'Rc',
  '0302010d': 'Cs',
  '0302010e': 'HI',
  '0302010f': 'VIN',
  '03020110': 'FSKSync',
};

export function decodeBER(data, offset) {
  const b = data[offset];
  if (b < 0x80) return { length: b, bytesRead: 1 };
  const n = b & 0x7f;
  if (n > 8 || offset + 1 + n > data.length) return { length: 0, bytesRead: 1 };
  let len = 0;
  for (let i = 0; i < n; i++) len = len * 256 + data[offset + 1 + i];
  return { length: len, bytesRead: 1 + n };
}

export function matchUL(data, offset, ul) {
  for (let i = 0; i < ul.length; i++) {
    if (data[offset + i] !== ul[i]) return false;
  }
  return true;
}

export function isPictureElement(data, offset) {
  return (
    data[offset] === 0x06 &&
    data[offset + 1] === 0x0e &&
    data[offset + 2] === 0x2b &&
    data[offset + 3] === 0x34 &&
    data[offset + 4] === 0x01 &&
    data[offset + 5] === 0x02 &&
    data[offset + 6] === 0x01 &&
    data[offset + 8] === 0x0d &&
    data[offset + 9] === 0x01 &&
    data[offset + 10] === 0x03 &&
    data[offset + 11] === 0x01 &&
    (data[offset + 12] === 0x15 || data[offset + 12] === 0x05)
  );
}

export function isSoundElement(data, offset) {
  return (
    data[offset] === 0x06 &&
    data[offset + 1] === 0x0e &&
    data[offset + 2] === 0x2b &&
    data[offset + 3] === 0x34 &&
    data[offset + 4] === 0x01 &&
    data[offset + 5] === 0x02 &&
    data[offset + 6] === 0x01 &&
    data[offset + 8] === 0x0d &&
    data[offset + 9] === 0x01 &&
    data[offset + 10] === 0x03 &&
    data[offset + 11] === 0x01 &&
    data[offset + 12] === 0x16
  );
}

export function isBodyPartition(data, offset) {
  return (
    data[offset] === 0x06 &&
    data[offset + 1] === 0x0e &&
    data[offset + 2] === 0x2b &&
    data[offset + 3] === 0x34 &&
    data[offset + 4] === 0x02 &&
    data[offset + 5] === 0x05 &&
    data[offset + 6] === 0x01 &&
    data[offset + 8] === 0x0d &&
    data[offset + 9] === 0x01 &&
    data[offset + 10] === 0x02 &&
    data[offset + 11] === 0x01 &&
    data[offset + 12] === 0x01 &&
    data[offset + 13] === 0x03
  );
}

export function isSMPTEKey(data, offset) {
  return (
    data[offset] === 0x06 &&
    data[offset + 1] === 0x0e &&
    data[offset + 2] === 0x2b &&
    data[offset + 3] === 0x34
  );
}

export function parseLocalSet(data, offset, end) {
  const props = {};
  let pos = offset;
  while (pos + 4 <= end) {
    const tag = (data[pos] << 8) | data[pos + 1];
    const pLen = (data[pos + 2] << 8) | data[pos + 3];
    pos += 4;
    if (pos + pLen > end) break;
    props[tag] = data.slice(pos, pos + pLen);
    pos += pLen;
  }
  return props;
}

export async function probeMXFType(mxfFile) {
  const headerSize = Math.min(mxfFile.size, 2 * 1024 * 1024);
  const hdr = new Uint8Array(await mxfFile.slice(0, headerSize).arrayBuffer());

  if (hdr.length < 16 || !isSMPTEKey(hdr, 0)) return 'unknown';

  let hasVideo = false,
    hasAudio = false;
  let pos = 0;

  while (pos + 16 < hdr.length) {
    if (!isSMPTEKey(hdr, pos)) {
      pos++;
      continue;
    }

    if (matchUL(hdr, pos, UL_RGBA_DESC) || matchUL(hdr, pos, UL_CDCI_DESC)) {
      hasVideo = true;
    }
    if (matchUL(hdr, pos, UL_WAVE_DESC)) {
      hasAudio = true;
    }

    if (hasVideo && hasAudio) break;

    pos += 16;
    if (pos >= hdr.length) break;
    const ber = decodeBER(hdr, pos);
    pos += ber.bytesRead;
    if (ber.length > 0) pos += ber.length;
  }

  if (hasVideo) return 'video';
  if (hasAudio) return 'audio';
  return 'unknown';
}

export async function parseMXFMetadata(mxfFile) {
  const headerSize = Math.min(mxfFile.size, 2 * 1024 * 1024);
  const hdr = new Uint8Array(await mxfFile.slice(0, headerSize).arrayBuffer());

  if (!isSMPTEKey(hdr, 0)) {
    throw new Error(`Invalid MXF file: ${mxfFile.name}`);
  }

  let width = 0,
    height = 0,
    frameRate = 24,
    bitDepth = 12;
  let pictureRateNumerator = null,
    pictureRateDenominator = null;
  let audioSampleRate = 0,
    audioBitDepth = 0,
    audioChannels = 0;
  let foundVideo = false,
    foundAudio = false,
    stereoscopic = false,
    encrypted = false;

  let pos = 0;
  while (pos + 16 < hdr.length) {
    if (!isSMPTEKey(hdr, pos)) {
      pos++;
      continue;
    }
    const keyStart = pos;
    pos += 16;
    if (pos >= hdr.length) break;
    const ber = decodeBER(hdr, pos);
    pos += ber.bytesRead;
    const valEnd = Math.min(pos + ber.length, hdr.length);

    if (matchUL(hdr, keyStart, UL_CRYPTO_CONTEXT)) {
      encrypted = true;
    }

    if (matchUL(hdr, keyStart, UL_RGBA_DESC) || matchUL(hdr, keyStart, UL_CDCI_DESC)) {
      foundVideo = true;
      const props = parseLocalSet(hdr, pos, valEnd);
      if (props[0x3203]?.length >= 4)
        width = new DataView(props[0x3203].buffer, props[0x3203].byteOffset).getUint32(0, false);
      if (props[0x3202]?.length >= 4)
        height = new DataView(props[0x3202].buffer, props[0x3202].byteOffset).getUint32(0, false);
      if (props[0x3001]?.length >= 8) {
        const dv = new DataView(props[0x3001].buffer, props[0x3001].byteOffset);
        const num = dv.getUint32(0, false);
        const denom = dv.getUint32(4, false);
        if (num > 0 && denom > 0) {
          pictureRateNumerator = num;
          pictureRateDenominator = denom;
        }
      }
      if (props[0x3301]?.length >= 4)
        bitDepth = new DataView(props[0x3301].buffer, props[0x3301].byteOffset).getUint32(0, false);
    }

    if (matchUL(hdr, keyStart, UL_WAVE_DESC)) {
      foundAudio = true;
      const props = parseLocalSet(hdr, pos, valEnd);
      if (props[0x3d03]?.length >= 8)
        audioSampleRate = new DataView(props[0x3d03].buffer, props[0x3d03].byteOffset).getUint32(
          0,
          false,
        );
      if (props[0x3d01]?.length >= 4)
        audioBitDepth = new DataView(props[0x3d01].buffer, props[0x3d01].byteOffset).getUint32(
          0,
          false,
        );
      if (props[0x3d07]?.length >= 4)
        audioChannels = new DataView(props[0x3d07].buffer, props[0x3d07].byteOffset).getUint32(
          0,
          false,
        );
    }

    if (matchUL(hdr, keyStart, UL_STEREO_SUBDESC)) {
      stereoscopic = true;
    }
    pos = valEnd;
  }

  if (!foundVideo) {
    width = 2048;
    height = 1080;
  }
  if (width === 0) width = 2048;
  if (height === 0) height = 1080;

  let editRate = null;
  if (foundVideo && pictureRateNumerator !== null && pictureRateDenominator !== null) {
    let numerator = pictureRateNumerator;
    let denominator = pictureRateDenominator * (stereoscopic ? 2 : 1);
    let a = numerator;
    let b = denominator;
    while (b !== 0) [a, b] = [b, a % b];
    numerator /= a;
    denominator /= a;
    editRate = { numerator, denominator };
    frameRate = numerator / denominator;
  }

  return {
    video: foundVideo ? { width, height, frameRate, editRate, bitDepth, stereoscopic } : null,
    audio: foundAudio
      ? { sampleRate: audioSampleRate, bitDepth: audioBitDepth, channelCount: audioChannels }
      : null,
    stereoscopic,
    encrypted,
  };
}

export async function isEncryptedMXF(mxfFile) {
  const headerSize = Math.min(mxfFile.size, 2 * 1024 * 1024);
  const hdr = new Uint8Array(await mxfFile.slice(0, headerSize).arrayBuffer());
  if (hdr.length < 16 || !isSMPTEKey(hdr, 0)) return false;

  let pos = 0;
  while (pos + 16 < hdr.length) {
    if (!isSMPTEKey(hdr, pos)) {
      pos++;
      continue;
    }
    if (matchUL(hdr, pos, UL_CRYPTO_CONTEXT)) return true;
    pos += 16;
    if (pos >= hdr.length) break;
    const ber = decodeBER(hdr, pos);
    pos += ber.bytesRead;
    if (ber.length > 0) pos += ber.length;
  }
  return false;
}

export async function buildMXFFrameIndex(mxfFile, progressCallback = null, log = null) {
  const _log = log || (() => {});

  if (await isEncryptedMXF(mxfFile)) {
    const error = new Error(
      'This MXF is encrypted (SMPTE ST 429-6). Playback and transcoding require the content key / KDM, which this tool does not decrypt.',
    );
    error.code = 'ENCRYPTED_MXF';
    throw error;
  }

  const frameIndex = [];
  const chunkSize = 4 * 1024 * 1024;
  const overlap = 32;
  let fileOffset = 0;
  const t0 = performance.now();
  let firstKLVLogged = false;
  let stereoscopic = false;

  while (fileOffset < mxfFile.size) {
    const readStart = fileOffset;
    const readEnd = Math.min(fileOffset + chunkSize, mxfFile.size);
    const chunk = new Uint8Array(await mxfFile.slice(readStart, readEnd).arrayBuffer());
    let p = 0;

    while (p + 20 < chunk.length) {
      if (!isSMPTEKey(chunk, p)) {
        p++;
        continue;
      }
      if (p + 17 >= chunk.length) break;

      if (!firstKLVLogged && readStart + p > 32768) {
        const keyHex = Array.from(chunk.slice(p, p + 16))
          .map((b) => b.toString(16).padStart(2, '0'))
          .join(' ');
        const isPic = isPictureElement(chunk, p);
        _log(`First body KLV @${readStart + p}: ${keyHex} (picture=${isPic})`);
        firstKLVLogged = true;
      }

      if (!stereoscopic && matchUL(chunk, p, UL_STEREO_SUBDESC)) {
        stereoscopic = true;
        _log(
          `StereoscopicPictureSubDescriptor @${readStart + p} — ST 429-10 left/right interleaved essence`,
        );
      }

      if (isPictureElement(chunk, p)) {
        const ber = decodeBER(chunk, p + 16);
        if (ber.length > 0) {
          const klvHdr = 16 + ber.bytesRead;
          const absOffset = readStart + p + klvHdr;
          frameIndex.push({ offset: absOffset, size: ber.length });

          if (frameIndex.length <= 3) {
            _log(`Frame ${frameIndex.length}: offset=${absOffset}, size=${ber.length}`);
          }

          if (progressCallback && frameIndex.length % 100 === 0) {
            progressCallback(stereoscopic ? frameIndex.length / 2 : frameIndex.length);
          }

          const totalKLV = klvHdr + ber.length;
          if (totalKLV > 0 && p + totalKLV <= chunk.length) {
            p += totalKLV;
          } else {
            fileOffset = readStart + p + totalKLV;
            break;
          }
          continue;
        }
      }

      const ber = decodeBER(chunk, p + 16);
      if (ber.length > 0) {
        const totalKLV = 16 + ber.bytesRead + ber.length;
        if (totalKLV > 0 && p + totalKLV <= chunk.length) {
          p += totalKLV;
        } else {
          fileOffset = readStart + p + totalKLV;
          break;
        }
      } else {
        p += 16;
      }
      continue;
    }

    if (readEnd === mxfFile.size) break;
    if (fileOffset <= readStart) {
      const nextOffset = Math.max(readStart + p, readEnd > overlap ? readEnd - overlap : readEnd);
      if (nextOffset <= readStart) break;
      fileOffset = nextOffset;
    }
  }
  _log(
    `Pass 1 (KLV scan): ${frameIndex.length} frames in ${((performance.now() - t0) / 1000).toFixed(1)}s`,
  );

  if (frameIndex.length === 0) {
    console.warn('KLV scan found 0 picture elements — falling back to J2K SOC marker scan');
    fileOffset = 0;

    while (fileOffset < mxfFile.size) {
      const readEnd = Math.min(fileOffset + chunkSize, mxfFile.size);
      const chunk = new Uint8Array(await mxfFile.slice(fileOffset, readEnd).arrayBuffer());

      for (let p = 0; p + 4 < chunk.length; p++) {
        if (
          chunk[p] === 0xff &&
          chunk[p + 1] === 0x4f &&
          chunk[p + 2] === 0xff &&
          chunk[p + 3] === 0x51
        ) {
          if (p + 6 < chunk.length) {
            const sizLen = (chunk[p + 4] << 8) | chunk[p + 5];
            let frameEnd = p + 1;
            let foundEnd = false;

            for (let q = p + sizLen + 4; q + 1 < chunk.length; q++) {
              if (
                chunk[q] === 0xff &&
                chunk[q + 1] === 0x4f &&
                q + 3 < chunk.length &&
                chunk[q + 2] === 0xff &&
                chunk[q + 3] === 0x51
              ) {
                frameEnd = q;
                foundEnd = true;
                break;
              }
              if (chunk[q] === 0xff && chunk[q + 1] === 0xd9) {
                frameEnd = q + 2;
                foundEnd = true;
                break;
              }
            }

            if (!foundEnd) continue;

            const frameSize = frameEnd - p;
            if (frameSize > 1000) {
              frameIndex.push({ offset: fileOffset + p, size: frameSize });
              if (progressCallback && frameIndex.length % 100 === 0) {
                progressCallback(stereoscopic ? frameIndex.length / 2 : frameIndex.length);
              }
              p = frameEnd - 1;
            }
          }
        }
      }
      const nextOffset = readEnd > overlap ? readEnd - overlap : readEnd;
      if (nextOffset <= fileOffset) break;
      fileOffset = nextOffset;
    }
    _log(`Pass 2 (J2K SOC fallback): ${frameIndex.length} frames`);
  }

  if (stereoscopic && frameIndex.length > 0) {
    if (frameIndex.length % 2 !== 0) {
      console.warn(
        `Stereoscopic MXF has odd picture element count (${frameIndex.length}) — dropping unpaired trailing element`,
      );
    }
    const editUnits = Math.floor(frameIndex.length / 2);
    for (let i = 0; i < editUnits; i++) {
      const left = frameIndex[i * 2];
      const right = frameIndex[i * 2 + 1];
      frameIndex[i] = {
        offset: left.offset,
        size: left.size,
        rightEye: { offset: right.offset, size: right.size },
      };
    }
    frameIndex.length = editUnits;
    _log(`Stereoscopic fold: ${editUnits} edit units (left/right paired)`);
  }

  const elapsed = ((performance.now() - t0) / 1000).toFixed(1);
  _log(
    `Frame index complete: ${frameIndex.length} frames from ${(mxfFile.size / 1024 / 1024).toFixed(1)}MB file (${elapsed}s)`,
  );
  return frameIndex;
}

function parsePrimerPack(headerData) {
  const map = new Map();
  for (let pos = 0; pos + 20 < headerData.length; pos++) {
    if (headerData[pos] !== 0x06 || headerData[pos + 1] !== 0x0e) continue;
    if (!matchUL(headerData, pos, UL_PRIMER_PACK)) continue;

    const ber = decodeBER(headerData, pos + 16);
    let p = pos + 16 + ber.bytesRead;
    const end = Math.min(p + ber.length, headerData.length);
    if (p + 8 > end) break;

    const count = new DataView(headerData.buffer, headerData.byteOffset + p).getUint32(0, false);
    const itemLength = new DataView(headerData.buffer, headerData.byteOffset + p + 4).getUint32(
      0,
      false,
    );
    p += 8;
    if (itemLength !== 18) break;

    for (let i = 0; i < count && p + 18 <= end; i++, p += 18) {
      const tag = (headerData[p] << 8) | headerData[p + 1];
      const ul = Array.from(headerData.subarray(p + 2, p + 18))
        .map((b) => b.toString(16).padStart(2, '0'))
        .join('');
      map.set(tag, ul);
    }
    break;
  }
  return map;
}

export function parseMCALabels(headerData) {
  const labels = [];
  const primer = parsePrimerPack(headerData);
  const tagFor = (targetUL) => {
    for (const [tag, ul] of primer) if (ul === targetUL) return tag;
    return null;
  };
  const tagLabelDictID = tagFor(UL_MCA_LABEL_DICT_ID);
  const tagChannelID = tagFor(UL_MCA_CHANNEL_ID);
  if (tagLabelDictID === null || tagChannelID === null) return null;

  let pos = 0;
  while (pos + 20 < headerData.length) {
    if (headerData[pos] !== 0x06 || headerData[pos + 1] !== 0x0e) {
      pos++;
      continue;
    }
    if (!matchUL(headerData, pos, UL_MCA_CHANNEL_SUBDESC)) {
      pos++;
      continue;
    }

    const ber = decodeBER(headerData, pos + 16);
    const setStart = pos + 16 + ber.bytesRead;
    const setEnd = Math.min(setStart + ber.length, headerData.length);

    try {
      const props = parseLocalSet(headerData, setStart, setEnd);
      let channelIndex = -1;
      let label = null;

      const idBytes = props[tagChannelID];
      if (idBytes?.length >= 4) {
        channelIndex = new DataView(idBytes.buffer, idBytes.byteOffset).getUint32(0, false) - 1;
      }
      const ulBytes = props[tagLabelDictID];
      if (ulBytes?.length >= 16) {
        const identity = Array.from(ulBytes.slice(8, 12))
          .map((b) => b.toString(16).padStart(2, '0'))
          .join('');
        label = CHANNEL_LABELS[identity] || null;
      }

      if (channelIndex >= 0 && label) {
        labels.push({ channelIndex, label });
      }
    } catch (error) {
      if (!(error instanceof RangeError)) throw error;
    }

    pos = setEnd;
  }

  return labels.length > 0 ? labels : null;
}

export async function extractAudioFromMXF(audioMxfFile, options = {}) {
  const { progressiveThresholdSec = 600, forceProgressive = false } = options;

  const hdrSize = Math.min(audioMxfFile.size, 2 * 1024 * 1024);
  const hdr = new Uint8Array(await audioMxfFile.slice(0, hdrSize).arrayBuffer());
  let sampleRate = 48000,
    bitDepth = 24,
    channelCount = 6;
  let pos = 0;

  while (pos + 16 < hdr.length) {
    if (!isSMPTEKey(hdr, pos)) {
      pos++;
      continue;
    }
    if (matchUL(hdr, pos, UL_WAVE_DESC)) {
      const ber = decodeBER(hdr, pos + 16);
      const vStart = pos + 16 + ber.bytesRead;
      const vEnd = Math.min(vStart + ber.length, hdr.length);
      const props = parseLocalSet(hdr, vStart, vEnd);
      if (props[0x3d03]?.length >= 8)
        sampleRate = new DataView(props[0x3d03].buffer, props[0x3d03].byteOffset).getUint32(
          0,
          false,
        );
      if (props[0x3d01]?.length >= 4)
        bitDepth = new DataView(props[0x3d01].buffer, props[0x3d01].byteOffset).getUint32(0, false);
      if (props[0x3d07]?.length >= 4)
        channelCount = new DataView(props[0x3d07].buffer, props[0x3d07].byteOffset).getUint32(
          0,
          false,
        );
      break;
    }
    pos++;
  }

  let mcaLabels = null;
  try {
    mcaLabels = parseMCALabels(hdr);
  } catch (e) {
    console.warn('[MXF Audio] MCA label parsing failed:', e.message);
  }

  const bytesPerSample = bitDepth / 8;
  const chunkSize = 4 * 1024 * 1024;
  let fileOffset = 0,
    pcmOffset = 0,
    pcmSize = 0;
  let bodyPartitionOffset = 0;

  while (fileOffset < audioMxfFile.size && bodyPartitionOffset === 0) {
    const end = Math.min(fileOffset + chunkSize, audioMxfFile.size);
    const chunk = new Uint8Array(await audioMxfFile.slice(fileOffset, end).arrayBuffer());
    let sp = 0;
    while (sp + 20 < chunk.length) {
      if (!isSMPTEKey(chunk, sp)) {
        sp++;
        continue;
      }
      if (isBodyPartition(chunk, sp)) {
        bodyPartitionOffset = fileOffset + sp;
        break;
      }
      sp++;
    }
    fileOffset = end;
  }

  fileOffset = bodyPartitionOffset;
  let isFrameWrapped = false;
  const audioFrameIndex = [];

  while (fileOffset < audioMxfFile.size) {
    const end = Math.min(fileOffset + chunkSize, audioMxfFile.size);
    const chunk = new Uint8Array(await audioMxfFile.slice(fileOffset, end).arrayBuffer());
    let sp = 0;
    while (sp + 20 < chunk.length) {
      if (!isSMPTEKey(chunk, sp)) {
        sp++;
        continue;
      }
      if (isSoundElement(chunk, sp)) {
        const ber = decodeBER(chunk, sp + 16);
        if (ber.length > 0) {
          const dataOffset = fileOffset + sp + 16 + ber.bytesRead;

          if (ber.length > chunkSize) {
            pcmOffset = dataOffset;
            pcmSize = ber.length;
            break;
          }

          audioFrameIndex.push({ offset: dataOffset, size: ber.length });
          pcmSize += ber.length;

          const totalKLV = 16 + ber.bytesRead + ber.length;
          if (sp + totalKLV <= chunk.length) {
            sp += totalKLV;
          } else {
            fileOffset = fileOffset + sp + totalKLV;
            sp = chunk.length;
          }
          continue;
        }
      }
      sp++;
    }
    if (pcmOffset > 0) break;
    fileOffset = end;
  }

  if (pcmOffset === 0 && audioFrameIndex.length > 0) {
    isFrameWrapped = true;
  }

  if (pcmSize === 0 && !isFrameWrapped) {
    throw new Error('No audio essence found in MXF');
  }

  const blockAlign = channelCount * bytesPerSample;
  const totalSamples = Math.floor(pcmSize / blockAlign);
  const totalDurationSec = totalSamples / sampleRate;

  if (forceProgressive || totalDurationSec > progressiveThresholdSec) {
    return {
      progressive: true,
      audioMxfFile,
      pcmOffset,
      pcmSize,
      channelCount,
      sampleRate,
      bitDepth,
      bytesPerSample,
      blockAlign,
      duration: totalDurationSec,
      totalSamples,
      mcaLabels,
      isFrameWrapped,
      audioFrameIndex: isFrameWrapped ? audioFrameIndex : null,
    };
  }

  const pcmCappedSize = totalSamples * blockAlign;
  let pcm;

  if (isFrameWrapped) {
    pcm = new Uint8Array(pcmCappedSize);
    let writePos = 0;
    for (const frame of audioFrameIndex) {
      if (writePos + frame.size > pcmCappedSize) break;
      const frameData = new Uint8Array(
        await audioMxfFile.slice(frame.offset, frame.offset + frame.size).arrayBuffer(),
      );
      pcm.set(frameData, writePos);
      writePos += frame.size;
    }
  } else {
    pcm = new Uint8Array(
      await audioMxfFile.slice(pcmOffset, pcmOffset + pcmCappedSize).arrayBuffer(),
    );
  }

  const audioCtx = new OfflineAudioContext(channelCount, totalSamples, sampleRate);
  const audioBuffer = audioCtx.createBuffer(channelCount, totalSamples, sampleRate);

  for (let ch = 0; ch < channelCount; ch++) {
    const chData = audioBuffer.getChannelData(ch);
    for (let s = 0; s < totalSamples; s++) {
      const off = s * blockAlign + ch * bytesPerSample;
      if (bytesPerSample === 3) {
        let v = pcm[off] | (pcm[off + 1] << 8) | (pcm[off + 2] << 16);
        if (v & 0x800000) v |= ~0xffffff;
        chData[s] = v / 8388608.0;
      } else if (bytesPerSample === 2) {
        let v = pcm[off] | (pcm[off + 1] << 8);
        if (v & 0x8000) v |= ~0xffff;
        chData[s] = v / 32768.0;
      }
    }
  }

  return {
    audioBuffer,
    channelCount,
    sampleRate,
    bitDepth,
    duration: totalSamples / sampleRate,
    totalSamples,
    mcaLabels,
  };
}

export async function readAudioChunk(audioMeta, startSample, sampleCount) {
  const {
    audioMxfFile,
    pcmOffset,
    channelCount,
    bytesPerSample,
    blockAlign,
    isFrameWrapped,
    audioFrameIndex,
  } = audioMeta;

  const actualCount = Math.min(sampleCount, audioMeta.totalSamples - startSample);
  if (actualCount <= 0) return null;

  let pcm;

  if (isFrameWrapped && audioFrameIndex) {
    const samplesPerFrame =
      audioFrameIndex.length > 0 ? Math.floor(audioFrameIndex[0].size / blockAlign) : 0;

    if (samplesPerFrame === 0) return null;

    const startFrame = Math.floor(startSample / samplesPerFrame);
    const endFrame = Math.min(
      Math.ceil((startSample + actualCount) / samplesPerFrame),
      audioFrameIndex.length,
    );

    const chunks = [];
    for (let f = startFrame; f < endFrame; f++) {
      const frame = audioFrameIndex[f];
      const data = new Uint8Array(
        await audioMxfFile.slice(frame.offset, frame.offset + frame.size).arrayBuffer(),
      );
      chunks.push(data);
    }

    const totalBytes = chunks.reduce((sum, c) => sum + c.length, 0);
    pcm = new Uint8Array(totalBytes);
    let writePos = 0;
    for (const chunk of chunks) {
      pcm.set(chunk, writePos);
      writePos += chunk.length;
    }

    const offsetInFirstFrame = (startSample - startFrame * samplesPerFrame) * blockAlign;
    pcm = pcm.slice(offsetInFirstFrame, offsetInFirstFrame + actualCount * blockAlign);
  } else {
    const byteStart = pcmOffset + startSample * blockAlign;
    const byteEnd = byteStart + actualCount * blockAlign;
    pcm = new Uint8Array(await audioMxfFile.slice(byteStart, byteEnd).arrayBuffer());
  }

  const channels = [];
  for (let ch = 0; ch < channelCount; ch++) {
    const chData = new Float32Array(actualCount);
    for (let s = 0; s < actualCount; s++) {
      const off = s * blockAlign + ch * bytesPerSample;
      if (off + bytesPerSample > pcm.length) break;
      if (bytesPerSample === 3) {
        let v = pcm[off] | (pcm[off + 1] << 8) | (pcm[off + 2] << 16);
        if (v & 0x800000) v |= ~0xffffff;
        chData[s] = v / 8388608.0;
      } else if (bytesPerSample === 2) {
        let v = pcm[off] | (pcm[off + 1] << 8);
        if (v & 0x8000) v |= ~0xffff;
        chData[s] = v / 32768.0;
      }
    }
    channels.push(chData);
  }

  return channels;
}
