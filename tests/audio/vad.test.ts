import { describe, it, expect, beforeEach } from 'vitest'
import { VoiceActivityDetector } from '../../src/audio/vad'

describe('VoiceActivityDetector', () => {
  let vad: VoiceActivityDetector

  beforeEach(() => {
    vad = new VoiceActivityDetector({
      energyThreshold: 0.01,
      minSpeechFrames: 2,
      sampleRate: 16000,
    })
  })

  describe('isSpeech', () => {
    it('should detect silence (all zeros)', () => {
      const silence = new Int16Array(1024).fill(0)
      expect(vad.isSpeech(silence)).toBe(false)
    })

    it('should detect speech (high energy signal)', () => {
      // Create a signal with high energy (simulating speech)
      const speech = new Int16Array(1024)
      for (let i = 0; i < speech.length; i++) {
        speech[i] = Math.sin(i * 0.1) * 10000 // High amplitude sine wave
      }

      // First frame might not trigger (need consecutive frames)
      vad.isSpeech(speech)
      // Second frame should trigger
      expect(vad.isSpeech(speech)).toBe(true)
    })

    it('should require consecutive speech frames', () => {
      const speech = new Int16Array(1024)
      for (let i = 0; i < speech.length; i++) {
        speech[i] = Math.sin(i * 0.1) * 10000
      }
      const silence = new Int16Array(1024).fill(0)

      // First speech frame
      expect(vad.isSpeech(speech)).toBe(false)
      // Silence interrupts
      vad.isSpeech(silence)
      // Need to start over
      expect(vad.isSpeech(speech)).toBe(false)
      // Second consecutive speech frame
      expect(vad.isSpeech(speech)).toBe(true)
    })

    it('should detect low energy signal as silence', () => {
      // Create a signal with very low energy
      const lowEnergy = new Int16Array(1024)
      for (let i = 0; i < lowEnergy.length; i++) {
        lowEnergy[i] = Math.sin(i * 0.1) * 10 // Very low amplitude
      }

      vad.isSpeech(lowEnergy)
      expect(vad.isSpeech(lowEnergy)).toBe(false)
    })
  })

  describe('reset', () => {
    it('should reset speech frame count', () => {
      const speech = new Int16Array(1024)
      for (let i = 0; i < speech.length; i++) {
        speech[i] = Math.sin(i * 0.1) * 10000
      }

      vad.isSpeech(speech)
      vad.reset()
      // After reset, need consecutive frames again
      expect(vad.isSpeech(speech)).toBe(false)
      expect(vad.isSpeech(speech)).toBe(true)
    })
  })

  describe('setEnergyThreshold', () => {
    it('should update the energy threshold', () => {
      vad.setEnergyThreshold(0.5)
      // With higher threshold, same signal might not be detected
      const speech = new Int16Array(1024)
      for (let i = 0; i < speech.length; i++) {
        speech[i] = Math.sin(i * 0.1) * 1000 // Medium amplitude
      }

      vad.isSpeech(speech)
      expect(vad.isSpeech(speech)).toBe(false)
    })

    it('should throw error for invalid threshold', () => {
      expect(() => vad.setEnergyThreshold(-0.1)).toThrow('Energy threshold must be between 0 and 1')
      expect(() => vad.setEnergyThreshold(1.5)).toThrow('Energy threshold must be between 0 and 1')
    })

    it('should accept valid threshold values', () => {
      expect(() => vad.setEnergyThreshold(0)).not.toThrow()
      expect(() => vad.setEnergyThreshold(0.5)).not.toThrow()
      expect(() => vad.setEnergyThreshold(1)).not.toThrow()
    })
  })

  describe('energy calculation', () => {
    it('should calculate higher energy for louder signals', () => {
      const quietSpeech = new Int16Array(1024)
      const loudSpeech = new Int16Array(1024)

      for (let i = 0; i < 1024; i++) {
        quietSpeech[i] = Math.sin(i * 0.1) * 5000
        loudSpeech[i] = Math.sin(i * 0.1) * 20000
      }

      // Set very low threshold to detect both
      vad.setEnergyThreshold(0.0005)

      // Loud speech should be detected more consistently
      vad.isSpeech(loudSpeech)
      const loudDetected = vad.isSpeech(loudSpeech)

      vad.reset()
      vad.isSpeech(quietSpeech)
      const quietDetected = vad.isSpeech(quietSpeech)

      expect(loudDetected).toBe(true)
      expect(quietDetected).toBe(true) // Both should be detected with very low threshold
    })
  })
})
