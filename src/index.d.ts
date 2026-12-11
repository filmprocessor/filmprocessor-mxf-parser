export interface BERLength {
  length: number;
  bytesRead: number;
}
export type MXFType = 'video' | 'audio' | 'unknown';
export interface MXFEditRate {
  numerator: number;
  denominator: number;
}
export interface MXFVideoMetadata {
  width: number;
  height: number;
  frameRate: number;
  editRate: MXFEditRate | null;
  bitDepth: number;
  stereoscopic: boolean;
}
export interface MXFAudioMetadata {
  sampleRate: number;
  bitDepth: number;
  channelCount: number;
}
export interface MXFMetadata {
  video: MXFVideoMetadata | null;
  audio: MXFAudioMetadata | null;
  stereoscopic: boolean;
  encrypted: boolean;
}
export interface MXFEssenceRange {
  offset: number;
  size: number;
}
export interface MXFFrameIndexEntry extends MXFEssenceRange {
  rightEye?: MXFEssenceRange;
}
export type MCAChannelLabel =
  | 'L'
  | 'R'
  | 'C'
  | 'LFE'
  | 'Ls'
  | 'Rs'
  | 'Lss'
  | 'Rss'
  | 'Lrs'
  | 'Rrs'
  | 'Lc'
  | 'Rc'
  | 'Cs'
  | 'HI'
  | 'VIN'
  | 'FSKSync';
export interface MCALabel {
  channelIndex: number;
  label: MCAChannelLabel;
}
export interface ExtractAudioOptions {
  progressiveThresholdSec?: number;
  forceProgressive?: boolean;
}
export interface MXFProgressiveAudio {
  progressive: true;
  audioMxfFile: Blob | File;
  pcmOffset: number;
  pcmSize: number;
  channelCount: number;
  sampleRate: number;
  bitDepth: number;
  bytesPerSample: number;
  blockAlign: number;
  duration: number;
  totalSamples: number;
  mcaLabels: MCALabel[] | null;
  isFrameWrapped: boolean;
  audioFrameIndex: MXFEssenceRange[] | null;
}
export interface MXFDecodedAudio {
  progressive?: undefined;
  audioBuffer: AudioBuffer;
  channelCount: number;
  sampleRate: number;
  bitDepth: number;
  duration: number;
  totalSamples: number;
  mcaLabels: MCALabel[] | null;
}
export type MXFAudioChunkSource = Pick<
  MXFProgressiveAudio,
  | 'audioMxfFile'
  | 'pcmOffset'
  | 'channelCount'
  | 'bytesPerSample'
  | 'blockAlign'
  | 'totalSamples'
  | 'isFrameWrapped'
  | 'audioFrameIndex'
>;
export function decodeBER(data: ArrayLike<number>, offset: number): BERLength;
export function matchUL(data: ArrayLike<number>, offset: number, ul: ArrayLike<number>): boolean;
export function isPictureElement(data: ArrayLike<number>, offset: number): boolean;
export function isSoundElement(data: ArrayLike<number>, offset: number): boolean;
export function isBodyPartition(data: ArrayLike<number>, offset: number): boolean;
export function isSMPTEKey(data: ArrayLike<number>, offset: number): boolean;
export function parseLocalSet(
  data: Uint8Array,
  offset: number,
  end: number,
): Record<number, Uint8Array>;
export function probeMXFType(mxfFile: Blob | File): Promise<MXFType>;
export function parseMXFMetadata(mxfFile: Blob | File): Promise<MXFMetadata>;
export function isEncryptedMXF(mxfFile: Blob | File): Promise<boolean>;
export function buildMXFFrameIndex(
  mxfFile: Blob | File,
  progressCallback?: ((frameCount: number) => void) | null,
  log?: ((message: string) => void) | null,
): Promise<MXFFrameIndexEntry[]>;
export function parseMCALabels(headerData: Uint8Array): MCALabel[] | null;
export function extractAudioFromMXF(
  audioMxfFile: Blob | File,
  options?: ExtractAudioOptions,
): Promise<MXFProgressiveAudio | MXFDecodedAudio>;
export function readAudioChunk(
  audioMeta: MXFAudioChunkSource,
  startSample: number,
  sampleCount: number,
): Promise<Float32Array[] | null>;
