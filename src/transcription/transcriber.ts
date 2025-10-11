import { EventEmitter } from 'events'
import { nodewhisper } from 'nodejs-whisper'
import { writeFileSync, unlinkSync } from 'fs'
import { tmpdir } from 'os'
import { join } from 'path'
import type { TranscriptionConfig, TranscriptionChunk, TranscriptionResult, TranscriberEvents } from './types'

/**
 * Default transcription configuration
 */
const DEFAULT_CONFIG: Required<TranscriptionConfig> = {
  language: 'en',
  modelSize: 'base',
}

/**
 * Transcriber that converts audio chunks to text using Whisper
 */
export class Transcriber extends EventEmitter {
  private config: Required<TranscriptionConfig>
  private isInitialized = false

  constructor(config: TranscriptionConfig = {}) {
    super()
    this.config = { ...DEFAULT_CONFIG, ...config }
  }

  /**
   * Initialize the transcriber
   * Note: Model must already be installed via 'pnpm start install-model'
   */
  initialize(): void {
    if (this.isInitialized) {
      return
    }

    try {
      // Model is expected to be pre-installed
      // Pre-flight checks in start command ensure this
      this.isInitialized = true
      this.emit('ready')
    } catch (error) {
      const message = (error as Error).message
      this.emit('error', new Error(`Failed to initialize transcriber: ${message}`))
      throw error
    }
  }

  /**
   * Transcribe an audio chunk
   */
  async transcribe(chunk: TranscriptionChunk): Promise<TranscriptionResult> {
    if (!this.isInitialized) {
      throw new Error('Transcriber not initialized. Call initialize() first.')
    }

    const startTime = Date.now()

    try {
      // nodejs-whisper expects a WAV file path, so we need to create a temporary file
      const audioPath = this.writeAudioToTempFile(chunk)

      try {
        // Transcribe the audio file
        // Model must be pre-installed (checked by start command)
        // Redirect stdout and stderr to suppress whisper.cpp verbose output
        const originalStdout = process.stdout.write.bind(process.stdout)
        const originalStderr = process.stderr.write.bind(process.stderr)
        process.stdout.write = (): boolean => true
        process.stderr.write = (): boolean => true

        const result = await nodewhisper(audioPath, {
          modelName: this.config.modelSize,
          whisperOptions: {
            language: this.config.language,
            wordTimestamps: false, // We don't need word-level timestamps for POC
          },
          // Suppress verbose nodejs-whisper output
          logger: {
            debug: (): void => {
              // Intentionally empty - suppress debug logs
            },
            error: (): void => {
              // Intentionally empty - suppress error logs (we handle errors ourselves)
            },
            log: (): void => {
              // Intentionally empty - suppress info logs
            },
          },
        })

        // Restore stdout and stderr
        process.stdout.write = originalStdout
        process.stderr.write = originalStderr

        const processingTime = Date.now() - startTime

        // Clean up the result - remove timestamp markers like [00:00:00.000 --> 00:00:03.040]
        const cleanedText = result.replace(/\[\d{2}:\d{2}:\d{2}\.\d{3} --> \d{2}:\d{2}:\d{2}\.\d{3}\]/g, '').trim()

        const transcriptionResult: TranscriptionResult = {
          text: cleanedText,
          language: this.config.language,
          processingTime,
        }

        this.emit('transcription', transcriptionResult)
        return transcriptionResult
      } finally {
        // Clean up temporary file
        try {
          unlinkSync(audioPath)
        } catch {
          // Ignore cleanup errors
        }
      }
    } catch (error) {
      const message = (error as Error).message
      const errorObj = new Error(`Transcription failed: ${message}`)
      this.emit('error', errorObj)
      throw errorObj
    }
  }

  /**
   * Write audio chunk to temporary WAV file
   * nodejs-whisper expects a file path, not raw audio data
   */
  private writeAudioToTempFile(chunk: TranscriptionChunk): string {
    const tempPath = join(tmpdir(), `whisper-${Date.now()}-${Math.random().toString(36).slice(2)}.wav`)

    // Create WAV header
    const wavHeader = this.createWavHeader(chunk.data.length * 2, chunk.sampleRate)

    // Convert Int16Array to Buffer
    const audioBuffer = Buffer.from(chunk.data.buffer)

    // Combine header and audio data
    const wavFile = Buffer.concat([wavHeader, audioBuffer])

    // Write to temporary file
    writeFileSync(tempPath, wavFile)

    return tempPath
  }

  /**
   * Create WAV file header for PCM audio
   */
  private createWavHeader(dataSize: number, sampleRate: number): Buffer {
    const header = Buffer.alloc(44)

    // RIFF header
    header.write('RIFF', 0)
    header.writeUInt32LE(36 + dataSize, 4) // File size - 8
    header.write('WAVE', 8)

    // fmt chunk
    header.write('fmt ', 12)
    header.writeUInt32LE(16, 16) // fmt chunk size
    header.writeUInt16LE(1, 20) // Audio format (1 = PCM)
    header.writeUInt16LE(1, 22) // Number of channels (1 = mono)
    header.writeUInt32LE(sampleRate, 24) // Sample rate
    header.writeUInt32LE(sampleRate * 2, 28) // Byte rate (sample rate * block align)
    header.writeUInt16LE(2, 32) // Block align (channels * bytes per sample)
    header.writeUInt16LE(16, 34) // Bits per sample

    // data chunk
    header.write('data', 36)
    header.writeUInt32LE(dataSize, 40) // Data size

    return header
  }

  /**
   * Type-safe event emitter
   */
  on<K extends keyof TranscriberEvents>(event: K, listener: TranscriberEvents[K]): this {
    return super.on(event, listener)
  }

  emit<K extends keyof TranscriberEvents>(event: K, ...args: Parameters<TranscriberEvents[K]>): boolean {
    return super.emit(event, ...args)
  }
}
