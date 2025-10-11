/**
 * Transcription configuration
 */
export interface TranscriptionConfig {
  /** Language code (e.g., 'en', 'es', 'fr') */
  language?: string
  /** Model size */
  modelSize?: 'tiny' | 'base' | 'small' | 'medium' | 'large'
}

/**
 * Model size options with their characteristics
 */
export const MODEL_SIZES = {
  tiny: { size: '~75MB', speed: 'fastest', accuracy: 'lowest' },
  base: { size: '~140MB', speed: 'fast', accuracy: 'good' },
  small: { size: '~466MB', speed: 'medium', accuracy: 'better' },
  medium: { size: '~1.5GB', speed: 'slow', accuracy: 'high' },
  large: { size: '~2.9GB', speed: 'slowest', accuracy: 'highest' },
} as const

/**
 * Result from transcribing an audio chunk
 */
export interface TranscriptionResult {
  /** Transcribed text */
  text: string
  /** Language detected (if auto-detection used) */
  language?: string
  /** Processing time in milliseconds */
  processingTime: number
}

/**
 * Audio chunk ready for transcription
 */
export interface TranscriptionChunk {
  /** Audio data as Int16Array */
  data: Int16Array
  /** Sample rate in Hz */
  sampleRate: number
  /** Duration in seconds */
  duration: number
}

/**
 * Events emitted by the Transcriber
 */
export interface TranscriberEvents {
  /** Emitted when model is being downloaded */
  downloading: (modelSize: string) => void
  /** Emitted when model download is complete */
  ready: () => void
  /** Emitted when transcription completes */
  transcription: (result: TranscriptionResult) => void
  /** Emitted when an error occurs */
  error: (error: Error) => void
}
