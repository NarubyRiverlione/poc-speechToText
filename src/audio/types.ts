/**
 * Audio device information
 */
export interface AudioDevice {
  index: number
  name: string
}

/**
 * Configuration for audio recording
 */
export interface AudioConfig {
  /** Sample rate in Hz (default: 16000) */
  sampleRate?: number
  /** Frame length in milliseconds (default: 512) */
  frameLength?: number
  /** Device index to use for recording (default: -1 for default device) */
  deviceIndex?: number
  /** Buffer size in seconds before chunks are created (default: 3) */
  chunkDuration?: number
  /** Overlap duration between chunks in seconds (default: 1) */
  overlapDuration?: number
  /** Audio gain multiplier (default: 1.0, range: 0.1-10.0) */
  gain?: number
}

/**
 * Audio chunk data
 */
export interface AudioChunk {
  /** PCM audio data (16-bit signed integers) */
  data: Int16Array
  /** Duration of the chunk in seconds */
  duration: number
  /** Timestamp when the chunk was created */
  timestamp: Date
  /** Sample rate of the audio */
  sampleRate: number
}

/**
 * Audio recorder event types
 */
export interface AudioRecorderEvents {
  chunk: (chunk: AudioChunk) => void
  error: (error: Error) => void
  started: () => void
  stopped: () => void
}
