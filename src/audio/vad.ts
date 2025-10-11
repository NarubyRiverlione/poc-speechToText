/**
 * Simple Voice Activity Detection (VAD) using energy-based approach
 * This is a lightweight implementation for detecting speech vs silence
 */

export interface VADConfig {
  /** Minimum energy threshold for speech detection (0-1) */
  energyThreshold?: number
  /** Number of consecutive frames that must exceed threshold */
  minSpeechFrames?: number
  /** Sample rate of the audio */
  sampleRate?: number
}

const DEFAULT_VAD_CONFIG: Required<VADConfig> = {
  energyThreshold: 0.01, // Adjust based on testing
  minSpeechFrames: 3, // ~3 frames to confirm speech
  sampleRate: 16000,
}

/**
 * Voice Activity Detector
 */
export class VoiceActivityDetector {
  private config: Required<VADConfig>
  private speechFrameCount = 0

  constructor(config: VADConfig = {}) {
    this.config = { ...DEFAULT_VAD_CONFIG, ...config }
  }

  /**
   * Detect if the audio chunk contains speech
   * @param audioData - PCM audio data (16-bit signed integers)
   * @returns true if speech is detected, false otherwise
   */
  isSpeech(audioData: Int16Array): boolean {
    const energy = this.calculateEnergy(audioData)
    const normalizedEnergy = energy / audioData.length

    if (normalizedEnergy > this.config.energyThreshold) {
      this.speechFrameCount++
    } else {
      this.speechFrameCount = 0
    }

    return this.speechFrameCount >= this.config.minSpeechFrames
  }

  /**
   * Calculate the energy of the audio signal
   * Energy is the sum of squared samples
   */
  private calculateEnergy(audioData: Int16Array): number {
    let energy = 0
    for (const value of audioData) {
      const sample = value / 32768.0 // Normalize to [-1, 1]
      energy += sample * sample
    }
    return energy
  }

  /**
   * Reset the VAD state
   */
  reset(): void {
    this.speechFrameCount = 0
  }

  /**
   * Update the energy threshold
   */
  setEnergyThreshold(threshold: number): void {
    if (threshold < 0 || threshold > 1) {
      throw new Error('Energy threshold must be between 0 and 1')
    }
    this.config.energyThreshold = threshold
  }
}
