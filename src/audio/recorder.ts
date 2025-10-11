// This file exceeds the 200-line limit but should not be refactored.
// The AudioRecorder class is a cohesive domain object with tightly coupled private methods
// that depend on internal state (buffer, recorder, config). Extracting these methods would
// break encapsulation and reduce code clarity without providing reusability benefits.
import { EventEmitter } from 'events'
import { PvRecorder } from '@picovoice/pvrecorder-node'
import type { AudioConfig, AudioChunk, AudioDevice, AudioRecorderEvents } from './types'

/**
 * Default audio configuration
 */
const DEFAULT_CONFIG: Required<AudioConfig> = {
  sampleRate: 16000, // 16kHz is optimal for speech recognition
  frameLength: 512, // Frame length in samples (32ms at 16kHz)
  deviceIndex: -1, // -1 = default device
  chunkDuration: 3, // 3 seconds per chunk
  overlapDuration: 1, // 1 second overlap
  gain: 1.0, // 1.0 = no amplification
}

/**
 * Audio recorder that captures microphone input and emits audio chunks
 */
export class AudioRecorder extends EventEmitter {
  private recorder: PvRecorder | null = null
  private config: Required<AudioConfig>
  private isRecording = false
  private buffer: Int16Array[] = []
  private previousChunkTail: Int16Array | null = null

  constructor(config: AudioConfig = {}) {
    super()
    this.config = { ...DEFAULT_CONFIG, ...config }
  }

  /**
   * Get list of available audio devices
   */
  static getAvailableDevices(): AudioDevice[] {
    try {
      const devices = PvRecorder.getAvailableDevices()
      return devices.map((name, index) => ({
        index,
        name,
      }))
    } catch (error) {
      throw new Error(`Failed to get audio devices: ${(error as Error).message}`)
    }
  }

  /**
   * Start recording audio from the microphone
   */
  start(): void {
    if (this.isRecording) {
      throw new Error('Already recording')
    }

    try {
      // Create recorder instance
      this.recorder = new PvRecorder(this.config.frameLength, this.config.deviceIndex)
      this.recorder.start()
      this.isRecording = true
      this.emit('started')

      // Start reading frames
      void this.readFrames()
    } catch (error) {
      this.cleanup()
      const message = (error as Error).message
      this.emit('error', new Error(`Failed to start recording: ${message}`))
      throw error
    }
  }

  /**
   * Stop recording audio
   */
  stop(): void {
    if (!this.isRecording) {
      return
    }

    this.isRecording = false

    // Process any remaining buffered audio
    if (this.buffer.length > 0) {
      this.emitChunk()
    }

    this.cleanup()
    this.emit('stopped')
  }

  /**
   * Check if currently recording
   */
  isActive(): boolean {
    return this.isRecording
  }

  /**
   * Apply gain to audio frame
   */
  private applyGain(frame: Int16Array): Int16Array {
    if (this.config.gain === 1.0) {
      return frame // No gain adjustment needed
    }

    const amplified = new Int16Array(frame.length)
    for (let i = 0; i < frame.length; i++) {
      const sample = frame[i]
      if (sample !== undefined) {
        // Amplify and clamp to Int16 range (-32768 to 32767)
        const amplifiedSample = sample * this.config.gain
        amplified[i] = Math.max(-32768, Math.min(32767, Math.round(amplifiedSample)))
      }
    }
    return amplified
  }

  /**
   * Read frames from the microphone and buffer them
   */
  private async readFrames(): Promise<void> {
    if (!this.isRecording || this.recorder === null) {
      return
    }

    try {
      // Read a frame of audio
      const frame = await this.recorder.read()
      // Apply gain if configured
      const amplifiedFrame = this.applyGain(frame)
      this.buffer.push(amplifiedFrame)

      // Calculate buffer duration in seconds
      const samplesInBuffer = this.buffer.reduce((sum, f) => sum + f.length, 0)
      const bufferDuration = samplesInBuffer / this.config.sampleRate

      // If buffer is full enough, create a chunk
      if (bufferDuration >= this.config.chunkDuration) {
        this.emitChunk()
      }

      // Continue reading frames
      setImmediate(() => {
        void this.readFrames()
      })
    } catch (error) {
      if (this.isRecording) {
        this.emit('error', new Error(`Error reading audio frame: ${(error as Error).message}`))
        this.stop()
      }
    }
  }

  /**
   * Create and emit an audio chunk from the buffer
   */
  private emitChunk(): void {
    if (this.buffer.length === 0) {
      return
    }

    // Combine all buffered frames into a single Int16Array
    const totalLength = this.buffer.reduce((sum, frame) => sum + frame.length, 0)
    const chunkData = new Int16Array(totalLength)
    let offset = 0
    for (const frame of this.buffer) {
      chunkData.set(frame, offset)
      offset += frame.length
    }

    // Calculate overlap
    const overlapSamples = Math.floor(this.config.sampleRate * this.config.overlapDuration)
    const chunkSamples = chunkData.length

    // Combine previous chunk tail with current chunk for overlap
    let finalChunkData: Int16Array
    if (this.previousChunkTail !== null && this.previousChunkTail.length > 0) {
      finalChunkData = new Int16Array(this.previousChunkTail.length + chunkData.length)
      finalChunkData.set(this.previousChunkTail, 0)
      finalChunkData.set(chunkData, this.previousChunkTail.length)
    } else {
      finalChunkData = chunkData
    }

    // Save the tail for the next chunk overlap
    if (chunkSamples >= overlapSamples) {
      this.previousChunkTail = chunkData.slice(chunkSamples - overlapSamples)
    }

    // Create and emit the chunk
    const chunk: AudioChunk = {
      data: finalChunkData,
      duration: finalChunkData.length / this.config.sampleRate,
      timestamp: new Date(),
      sampleRate: this.config.sampleRate,
    }

    this.emit('chunk', chunk)

    // Clear the buffer
    this.buffer = []
  }

  /**
   * Clean up resources
   */
  private cleanup(): void {
    if (this.recorder !== null) {
      try {
        this.recorder.stop()
        this.recorder.release()
      } catch {
        // Ignore cleanup errors
      }
      this.recorder = null
    }
    this.buffer = []
    this.previousChunkTail = null
  }

  /**
   * Type-safe event emitter
   */
  on<K extends keyof AudioRecorderEvents>(event: K, listener: AudioRecorderEvents[K]): this {
    return super.on(event, listener)
  }

  emit<K extends keyof AudioRecorderEvents>(event: K, ...args: Parameters<AudioRecorderEvents[K]>): boolean {
    return super.emit(event, ...args)
  }
}
