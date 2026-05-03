const UL_RGBA_DESC = [0x06,0x0e,0x2b,0x34,0x02,0x53,0x01,0x01,0x0d,0x01,0x01,0x01,0x01,0x01,0x29];
const UL_CDCI_DESC = [0x06,0x0e,0x2b,0x34,0x02,0x53,0x01,0x01,0x0d,0x01,0x01,0x01,0x01,0x01,0x28];
const UL_WAVE_DESC = [0x06,0x0e,0x2b,0x34,0x02,0x53,0x01,0x01,0x0d,0x01,0x01,0x01,0x01,0x01,0x48];
const UL_MCA_SUBDESC = [0x06,0x0e,0x2b,0x34,0x02,0x53,0x01,0x01,0x0d,0x01,0x01,0x01,0x01,0x01,0x5C];

const CHANNEL_LABELS = {
  '00010001': 'L',
  '00010002': 'R',
  '00010003': 'C',
  '00010004': 'LFE',
  '00010005': 'Ls',
  '00010006': 'Rs',
  '00010007': 'Lrs',
  '00010008': 'Rrs',
  '00010009': 'Lw',
  '0001000a': 'Rw',
  '00010011': 'Ltf',
  '00010012': 'Rtf',
  '00010013': 'Ltr',
  '00010014': 'Rtr',
  '00010015': 'Ltb',
  '00010016': 'Rtb',
  '00020001': 'HI',
  '00020002': 'VIN',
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
  return data[offset]    === 0x06 && data[offset+1]  === 0x0e &&
         data[offset+2]  === 0x2b && data[offset+3]  === 0x34 &&
         data[offset+4]  === 0x01 && data[offset+5]  === 0x02 &&
         data[offset+6]  === 0x01 &&
         data[offset+8]  === 0x0d && data[offset+9]  === 0x01 &&
         data[offset+10] === 0x03 && data[offset+11] === 0x01 &&
         (data[offset+12] === 0x15 || data[offset+12] === 0x05);
}

export function isSoundElement(data, offset) {
  return data[offset]    === 0x06 && data[offset+1]  === 0x0e &&
         data[offset+2]  === 0x2b && data[offset+3]  === 0x34 &&
         data[offset+4]  === 0x01 && data[offset+5]  === 0x02 &&
         data[offset+6]  === 0x01 &&
         data[offset+8]  === 0x0d && data[offset+9]  === 0x01 &&
         data[offset+10] === 0x03 && data[offset+11] === 0x01 &&
         data[offset+12] === 0x16;
}

export function isBodyPartition(data, offset) {
  return data[offset]    === 0x06 && data[offset+1]  === 0x0e &&
         data[offset+2]  === 0x2b && data[offset+3]  === 0x34 &&
         data[offset+4]  === 0x02 && data[offset+5]  === 0x05 &&
         data[offset+6]  === 0x01 &&
         data[offset+8]  === 0x0d && data[offset+9]  === 0x01 &&
         data[offset+10] === 0x02 && data[offset+11] === 0x01 &&
         data[offset+12] === 0x01 && data[offset+13] === 0x03;
}

export function isSMPTEKey(data, offset) {
  return data[offset] === 0x06 && data[offset+1] === 0x0e &&
         data[offset+2] === 0x2b && data[offset+3] === 0x34;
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

  let hasVideo = false, hasAudio = false;
  let pos = 0;

  while (pos + 16 < hdr.length) {
    if (!isSMPTEKey(hdr, pos)) { pos++; continue; }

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

  let width = 0, height = 0, frameRate = 24, bitDepth = 12;
  let audioSampleRate = 0, audioBitDepth = 0, audioChannels = 0;
  let foundVideo = false, foundAudio = false;

  let pos = 0;
  while (pos + 16 < hdr.length) {
    if (!isSMPTEKey(hdr, pos)) { pos++; continue; }
    const keyStart = pos;
    pos += 16;
    if (pos >= hdr.length) break;
    const ber = decodeBER(hdr, pos);
    pos += ber.bytesRead;
    const valEnd = Math.min(pos + ber.length, hdr.length);

    if (matchUL(hdr, keyStart, UL_RGBA_DESC) || matchUL(hdr, keyStart, UL_CDCI_DESC)) {
      foundVideo = true;
      const props = parseLocalSet(hdr, pos, valEnd);
      if (props[0x3203]?.length >= 4) width = new DataView(props[0x3203].buffer, props[0x3203].byteOffset).getUint32(0, false);
      if (props[0x3202]?.length >= 4) height = new DataView(props[0x3202].buffer, props[0x3202].byteOffset).getUint32(0, false);
      if (props[0x3001]?.length >= 8) {
        const dv = new DataView(props[0x3001].buffer, props[0x3001].byteOffset);
        const num = dv.getUint32(0, false);
        const denom = dv.getUint32(4, false);
        if (denom > 0) frameRate = num / denom;
      }
      if (props[0x3301]?.length >= 4) bitDepth = new DataView(props[0x3301].buffer, props[0x3301].byteOffset).getUint32(0, false);
    }

    if (matchUL(hdr, keyStart, UL_WAVE_DESC)) {
      foundAudio = true;
      const props = parseLocalSet(hdr, pos, valEnd);
      if (props[0x3D03]?.length >= 8) audioSampleRate = new DataView(props[0x3D03].buffer, props[0x3D03].byteOffset).getUint32(0, false);
      if (props[0x3D01]?.length >= 4) audioBitDepth = new DataView(props[0x3D01].buffer, props[0x3D01].byteOffset).getUint32(0, false);
      if (props[0x3D07]?.length >= 4) audioChannels = new DataView(props[0x3D07].buffer, props[0x3D07].byteOffset).getUint32(0, false);
    }
    pos = valEnd;
  }

  if (!foundVideo) { width = 2048; height = 1080; }
  if (width === 0) width = 2048;
  if (height === 0) height = 1080;

  return {
    video: foundVideo ? { width, height, frameRate, bitDepth } : null,
    audio: foundAudio ? { sampleRate: audioSampleRate, bitDepth: audioBitDepth, channelCount: audioChannels } : null,
  };
}

export async function buildMXFFrameIndex(mxfFile, progressCallback = null, log = null) {
  const _log = log || (() => {});
  const frameIndex = [];
  const chunkSize = 4 * 1024 * 1024;
  const overlap = 32;
  let fileOffset = 0;
  const t0 = performance.now();
  let firstKLVLogged = false;

  while (fileOffset < mxfFile.size) {
    const readStart = fileOffset;
    const readEnd = Math.min(fileOffset + chunkSize, mxfFile.size);
    const chunk = new Uint8Array(await mxfFile.slice(readStart, readEnd).arrayBuffer());
    let p = 0;

    while (p + 20 < chunk.length) {
      if (!isSMPTEKey(chunk, p)) { p++; continue; }
      if (p + 17 >= chunk.length) break;

      if (!firstKLVLogged && readStart + p > 32768) {
        const keyHex = Array.from(chunk.slice(p, p + 16)).map(b => b.toString(16).padStart(2, '0')).join(' ');
        const isPic = isPictureElement(chunk, p);
        _log(`First body KLV @${readStart + p}: ${keyHex} (picture=${isPic})`);
        firstKLVLogged = true;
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
            progressCallback(frameIndex.length);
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

    if (fileOffset <= readStart) {
      const nextOffset = readEnd > overlap ? readEnd - overlap : readEnd;
      if (nextOffset <= readStart) break;
      fileOffset = nextOffset;
    }
  }
  _log(`Pass 1 (KLV scan): ${frameIndex.length} frames in ${((performance.now() - t0) / 1000).toFixed(1)}s`);

  if (frameIndex.length === 0) {
    console.warn('KLV scan found 0 picture elements — falling back to J2K SOC marker scan');
    fileOffset = 0;

    while (fileOffset < mxfFile.size) {
      const readEnd = Math.min(fileOffset + chunkSize, mxfFile.size);
      const chunk = new Uint8Array(await mxfFile.slice(fileOffset, readEnd).arrayBuffer());

      for (let p = 0; p + 4 < chunk.length; p++) {
        if (chunk[p] === 0xFF && chunk[p+1] === 0x4F &&
            chunk[p+2] === 0xFF && chunk[p+3] === 0x51) {
          if (p + 6 < chunk.length) {
            const sizLen = (chunk[p+4] << 8) | chunk[p+5];
            let frameEnd = p + 1;
            let foundEnd = false;

            for (let q = p + sizLen + 4; q + 1 < chunk.length; q++) {
              if (chunk[q] === 0xFF && chunk[q+1] === 0x4F && q + 3 < chunk.length && chunk[q+2] === 0xFF && chunk[q+3] === 0x51) {
                frameEnd = q;
                foundEnd = true;
                break;
              }
              if (chunk[q] === 0xFF && chunk[q+1] === 0xD9) {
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
                progressCallback(frameIndex.length);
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

  const elapsed = ((performance.now() - t0) / 1000).toFixed(1);
  _log(`Frame index complete: ${frameIndex.length} frames from ${(mxfFile.size / 1024 / 1024).toFixed(1)}MB file (${elapsed}s)`);
  return frameIndex;
}

export function parseMCALabels(headerData) {
  const labels = [];
  let pos = 0;

  while (pos + 20 < headerData.length) {
    if (headerData[pos] !== 0x06 || headerData[pos+1] !== 0x0e) { pos++; continue; }
    if (!matchUL(headerData, pos, UL_MCA_SUBDESC)) { pos++; continue; }

    const ber = decodeBER(headerData, pos + 16);
    const setStart = pos + 16 + ber.bytesRead;
    const setEnd = Math.min(setStart + ber.length, headerData.length);

    try {
      const props = parseLocalSet(headerData, setStart, setEnd);
      let channelIndex = -1;
      let label = null;

      if (props[0x3F01]?.length >= 4) {
        channelIndex = new DataView(props[0x3F01].buffer, props[0x3F01].byteOffset).getUint32(0, false) - 1;
      }
      if (props[0x3F02]?.length >= 16) {
        const suffix = Array.from(props[0x3F02].slice(12, 16))
          .map(b => b.toString(16).padStart(2, '0'))
          .join('');
        label = CHANNEL_LABELS[suffix] || null;
      }

      if (channelIndex >= 0 && label) {
        labels.push({ channelIndex, label });
      }
    } catch (e) {
    }

    pos = setEnd;
  }

  return labels.length > 0 ? labels : null;
}

export async function extractAudioFromMXF(audioMxfFile, options = {}) {
  const { progressiveThresholdSec = 600, forceProgressive = false } = options;

  const hdrSize = Math.min(audioMxfFile.size, 2 * 1024 * 1024);
  const hdr = new Uint8Array(await audioMxfFile.slice(0, hdrSize).arrayBuffer());
  let sampleRate = 48000, bitDepth = 24, channelCount = 6;
  let pos = 0;

  while (pos + 16 < hdr.length) {
    if (!isSMPTEKey(hdr, pos)) { pos++; continue; }
    if (matchUL(hdr, pos, UL_WAVE_DESC)) {
      const ber = decodeBER(hdr, pos + 16);
      const vStart = pos + 16 + ber.bytesRead;
      const vEnd = Math.min(vStart + ber.length, hdr.length);
      const props = parseLocalSet(hdr, vStart, vEnd);
      if (props[0x3D03]?.length >= 8) sampleRate = new DataView(props[0x3D03].buffer, props[0x3D03].byteOffset).getUint32(0, false);
      if (props[0x3D01]?.length >= 4) bitDepth = new DataView(props[0x3D01].buffer, props[0x3D01].byteOffset).getUint32(0, false);
      if (props[0x3D07]?.length >= 4) channelCount = new DataView(props[0x3D07].buffer, props[0x3D07].byteOffset).getUint32(0, false);
      console.log(`Audio MXF: ${channelCount}ch, ${sampleRate}Hz, ${bitDepth}-bit`);
      break;
    }
    pos++;
  }

  let mcaLabels = null;
  try {
    mcaLabels = parseMCALabels(hdr);
    if (mcaLabels) {
      console.log(`[MXF Audio] MCA labels: ${mcaLabels.map(l => `ch${l.channelIndex}=${l.label}`).join(', ')}`);
    }
  } catch (e) {
    console.warn('[MXF Audio] MCA label parsing failed:', e.message);
  }

  const bytesPerSample = bitDepth / 8;
  const chunkSize = 4 * 1024 * 1024;
  let fileOffset = 0, pcmOffset = 0, pcmSize = 0;
  let bodyPartitionOffset = 0;

  while (fileOffset < audioMxfFile.size && bodyPartitionOffset === 0) {
    const end = Math.min(fileOffset + chunkSize, audioMxfFile.size);
    const chunk = new Uint8Array(await audioMxfFile.slice(fileOffset, end).arrayBuffer());
    let sp = 0;
    while (sp + 20 < chunk.length) {
      if (!isSMPTEKey(chunk, sp)) { sp++; continue; }
      if (isBodyPartition(chunk, sp)) {
        bodyPartitionOffset = fileOffset + sp;
        console.log(`[MXF Audio] Body Partition Pack at offset ${bodyPartitionOffset}`);
        break;
      }
      sp++;
    }
    fileOffset = end;
  }

  fileOffset = bodyPartitionOffset;
  let audioFrameCount = 0;
  let isFrameWrapped = false;
  const audioFrameIndex = [];

  while (fileOffset < audioMxfFile.size) {
    const end = Math.min(fileOffset + chunkSize, audioMxfFile.size);
    const chunk = new Uint8Array(await audioMxfFile.slice(fileOffset, end).arrayBuffer());
    let sp = 0;
    while (sp + 20 < chunk.length) {
      if (!isSMPTEKey(chunk, sp)) { sp++; continue; }
      if (isSoundElement(chunk, sp)) {
        const ber = decodeBER(chunk, sp + 16);
        if (ber.length > 0) {
          const dataOffset = fileOffset + sp + 16 + ber.bytesRead;
          audioFrameCount++;

          if (ber.length > chunkSize) {
            pcmOffset = dataOffset;
            pcmSize = ber.length;
            console.log(`[MXF Audio] Clip-wrapped audio: ${(pcmSize / 1048576).toFixed(1)}MB`);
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
    console.log(`[MXF Audio] Frame-wrapped: ${audioFrameIndex.length} elements, ${(pcmSize / 1048576).toFixed(1)}MB PCM`);
  }

  if (pcmSize === 0 && !isFrameWrapped) {
    throw new Error('No audio essence found in MXF');
  }

  const blockAlign = channelCount * bytesPerSample;
  const totalSamples = Math.floor(pcmSize / blockAlign);
  const totalDurationSec = totalSamples / sampleRate;

  if (forceProgressive || totalDurationSec > progressiveThresholdSec) {
    console.log(`[MXF Audio] Progressive mode: ${totalDurationSec.toFixed(1)}s`);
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
    console.log(`[MXF Audio] Reading ${audioFrameIndex.length} frame-wrapped elements → ${totalDurationSec.toFixed(1)}s`);
    pcm = new Uint8Array(pcmCappedSize);
    let writePos = 0;
    for (const frame of audioFrameIndex) {
      if (writePos + frame.size > pcmCappedSize) break;
      const frameData = new Uint8Array(await audioMxfFile.slice(frame.offset, frame.offset + frame.size).arrayBuffer());
      pcm.set(frameData, writePos);
      writePos += frame.size;
    }
  } else {
    pcm = new Uint8Array(await audioMxfFile.slice(pcmOffset, pcmOffset + pcmCappedSize).arrayBuffer());
  }

  const audioCtx = new OfflineAudioContext(channelCount, totalSamples, sampleRate);
  const audioBuffer = audioCtx.createBuffer(channelCount, totalSamples, sampleRate);

  for (let ch = 0; ch < channelCount; ch++) {
    const chData = audioBuffer.getChannelData(ch);
    for (let s = 0; s < totalSamples; s++) {
      const off = s * blockAlign + ch * bytesPerSample;
      if (bytesPerSample === 3) {
        let v = pcm[off] | (pcm[off+1] << 8) | (pcm[off+2] << 16);
        if (v & 0x800000) v |= ~0xFFFFFF;
        chData[s] = v / 8388608.0;
      } else if (bytesPerSample === 2) {
        let v = pcm[off] | (pcm[off+1] << 8);
        if (v & 0x8000) v |= ~0xFFFF;
        chData[s] = v / 32768.0;
      }
    }
  }

  return { audioBuffer, channelCount, sampleRate, bitDepth, duration: totalSamples / sampleRate, totalSamples, mcaLabels };
}

export async function readAudioChunk(audioMeta, startSample, sampleCount) {
  const { audioMxfFile, pcmOffset, channelCount, bytesPerSample, blockAlign,
          isFrameWrapped, audioFrameIndex } = audioMeta;

  const actualCount = Math.min(sampleCount, audioMeta.totalSamples - startSample);
  if (actualCount <= 0) return null;

  let pcm;

  if (isFrameWrapped && audioFrameIndex) {
    const samplesPerFrame = audioFrameIndex.length > 0
      ? Math.floor(audioFrameIndex[0].size / blockAlign)
      : 0;

    if (samplesPerFrame === 0) return null;

    const startFrame = Math.floor(startSample / samplesPerFrame);
    const endFrame = Math.min(
      Math.ceil((startSample + actualCount) / samplesPerFrame),
      audioFrameIndex.length
    );

    const chunks = [];
    for (let f = startFrame; f < endFrame; f++) {
      const frame = audioFrameIndex[f];
      const data = new Uint8Array(await audioMxfFile.slice(frame.offset, frame.offset + frame.size).arrayBuffer());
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
        let v = pcm[off] | (pcm[off+1] << 8) | (pcm[off+2] << 16);
        if (v & 0x800000) v |= ~0xFFFFFF;
        chData[s] = v / 8388608.0;
      } else if (bytesPerSample === 2) {
        let v = pcm[off] | (pcm[off+1] << 8);
        if (v & 0x8000) v |= ~0xFFFF;
        chData[s] = v / 32768.0;
      }
    }
    channels.push(chData);
  }

  return channels;
}
