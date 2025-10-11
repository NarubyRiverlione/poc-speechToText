import { describe, it, expect } from 'vitest'
import { AudioRecorder } from '../../src/audio/recorder'

describe('AudioRecorder', () => {
  describe('constructor', () => {
    it('should create an instance with default config', () => {
      const recorder = new AudioRecorder()
      expect(recorder).toBeInstanceOf(AudioRecorder)
      expect(recorder.isActive()).toBe(false)
    })

    it('should create an instance with custom config', () => {
      const recorder = new AudioRecorder({
        sampleRate: 48000,
        chunkDuration: 5,
        overlapDuration: 2,
      })
      expect(recorder).toBeInstanceOf(AudioRecorder)
      expect(recorder.isActive()).toBe(false)
    })
  })

  describe('getAvailableDevices', () => {
    it('should return an array of devices', () => {
      // This test will skip if no audio devices are available (CI environment)
      try {
        const devices = AudioRecorder.getAvailableDevices()
        expect(Array.isArray(devices)).toBe(true)
        if (devices.length > 0) {
          expect(devices[0]).toHaveProperty('index')
          expect(devices[0]).toHaveProperty('name')
          expect(typeof devices[0].index).toBe('number')
          expect(typeof devices[0].name).toBe('string')
        }
      } catch (error) {
        // In CI or environments without audio devices, this is expected
        expect((error as Error).message).toContain('Failed to get audio devices')
      }
    })
  })

  describe('isActive', () => {
    it('should return false when not recording', () => {
      const recorder = new AudioRecorder()
      expect(recorder.isActive()).toBe(false)
    })
  })

  describe('event emitter', () => {
    it('should allow registering event listeners', () => {
      const recorder = new AudioRecorder()
      const mockChunkHandler = (): void => {
        // Mock handler
      }
      const mockErrorHandler = (): void => {
        // Mock handler
      }
      const mockStartedHandler = (): void => {
        // Mock handler
      }
      const mockStoppedHandler = (): void => {
        // Mock handler
      }

      expect(() => {
        recorder.on('chunk', mockChunkHandler)
        recorder.on('error', mockErrorHandler)
        recorder.on('started', mockStartedHandler)
        recorder.on('stopped', mockStoppedHandler)
      }).not.toThrow()
    })
  })

  describe('stop', () => {
    it('should not throw when called without starting', () => {
      const recorder = new AudioRecorder()
      expect(() => recorder.stop()).not.toThrow()
      expect(recorder.isActive()).toBe(false)
    })
  })

  // Note: We cannot test start() without actual audio hardware
  // Integration tests with real microphone should be done manually
})
