/**
 * Speech-to-text transcription module
 */

export { Transcriber } from './transcriber'
export type { TranscriptionConfig, TranscriptionChunk, TranscriptionResult, TranscriberEvents } from './types'
export { MODEL_SIZES } from './types'
export { checkAllPrerequisites, checkCMake, checkMake, checkXcodeTools, checkNode } from './prerequisite-checker'
export type { PrerequisiteCheck } from './prerequisite-checker'
export {
  isModelDownloaded,
  isWhisperCompiled,
  isModelReady,
  downloadAndCompileModel,
  getModelPath,
  getModelInfo,
} from './model-manager'
export type { ModelSize } from './model-manager'
