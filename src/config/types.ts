/**
 * Application configuration structure
 */
export interface AppConfig {
  /** Audio configuration */
  audio: {
    /** Preferred microphone device name (empty string = use default) */
    preferredDeviceName: string
    /** Sample rate in Hz */
    sampleRate: number
    /** Chunk duration in seconds */
    chunkDuration: number
    /** Overlap duration in seconds */
    overlapDuration: number
    /** Audio gain multiplier (1.0 = no change, 2.0 = double volume) */
    gain: number
  }
  /** Transcription configuration */
  transcription: {
    /** Language code (e.g., 'en', 'es', 'fr') */
    language: string
    /** Model size for offline transcription */
    modelSize: 'tiny' | 'base' | 'small' | 'medium' | 'large'
    /** Use OpenAI API instead of offline model */
    useApi: boolean
  }
  /** Voice Activity Detection configuration */
  vad: {
    /** Enable VAD */
    enabled: boolean
    /** Energy threshold for speech detection (0-1) */
    energyThreshold: number
  }
}

/**
 * Default configuration values
 */
export const DEFAULT_CONFIG: AppConfig = {
  audio: {
    preferredDeviceName: '', // Empty = use system default
    sampleRate: 16000,
    chunkDuration: 3,
    overlapDuration: 1,
    gain: 1.0, // 1.0 = no change
  },
  transcription: {
    language: 'en',
    modelSize: 'base',
    useApi: false,
  },
  vad: {
    enabled: false,
    energyThreshold: 0.01,
  },
}
