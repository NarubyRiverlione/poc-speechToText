import { Command } from 'commander'
import { AudioRecorder, findDeviceByName, getDeviceDescription } from '../../audio'
import { Transcriber } from '../../transcription'
import { ConfigManager } from '../../config'
import type { AudioChunk } from '../../audio/types'
import { checkCMake } from '../../transcription/prerequisite-checker'
import { isModelReady } from '../../transcription/model-manager'

export function createStartCommand(): Command {
  return new Command('start')
    .description('Start recording and transcribing audio')
    .option('-d, --duration <seconds>', 'Recording duration in seconds', '10')
    .option('-l, --language <language>', 'Language code (e.g., en, es, fr)')
    .option('-m, --model <size>', 'Model size (tiny, base, small, medium, large)')
    .option('--device <name>', 'Microphone device name or index')
    .option('--gain <multiplier>', 'Audio gain multiplier (e.g., 1.5 = 150% volume)')
    .option('--api', 'Use OpenAI Whisper API instead of offline model (not yet implemented)')
    .action(
      (options: {
        duration: string
        language?: string
        model?: string
        device?: string
        gain?: string
        api?: boolean
      }) => {
        const configManager = new ConfigManager()
        const appConfig = configManager.getConfig()

        // Parse options with config fallbacks
        const duration = parseInt(options.duration)
        const language = options.language ?? appConfig.transcription.language
        const modelSize = (options.model ?? appConfig.transcription.modelSize) as
          | 'tiny'
          | 'base'
          | 'small'
          | 'medium'
          | 'large'
        const gain = options.gain !== undefined ? parseFloat(options.gain) : appConfig.audio.gain

        // Check for API flag (not implemented yet)
        if (options.api === true) {
          console.error('❌ OpenAI Whisper API support is not yet implemented')
          console.log('   Use offline models for now (default behavior)')
          process.exit(1)
        }

        // Validate gain
        if (gain < 0.1 || gain > 10.0) {
          console.error('❌ Gain must be between 0.1 and 10.0')
          process.exit(1)
        }

        // PRE-FLIGHT CHECKS
        // Check CMake is installed
        const cmake = checkCMake()
        if (!cmake.installed) {
          console.error('❌ Prerequisites not met')
          console.log('')
          console.log('Missing: CMake')
          console.log('')
          console.log('CMake is required to run offline transcription.')
          console.log('')
          console.log('Install CMake:')
          console.log(`  ${cmake.installCommand}`)
          console.log('')
          console.log('Then install the model:')
          console.log(`  pnpm start install-model -m ${modelSize}`)
          console.log('')
          console.log('Or check full setup:')
          console.log('  pnpm start setup')
          process.exit(1)
        }

        // Check model is ready
        if (!isModelReady(modelSize)) {
          console.error(`❌ Model '${modelSize}' is not installed`)
          console.log('')
          console.log('The Whisper model needs to be downloaded and compiled before first use.')
          console.log('')
          console.log('Install the model:')
          console.log(`  pnpm start install-model -m ${modelSize}`)
          console.log('')
          console.log('Or check setup status:')
          console.log('  pnpm start setup')
          process.exit(1)
        }

        console.log('🎤 Starting Speech-to-Text')
        console.log('==========================')

        // Determine device
        let deviceIndex = -1
        let devices: ReturnType<typeof AudioRecorder.getAvailableDevices> = []

        try {
          devices = AudioRecorder.getAvailableDevices()
        } catch (error) {
          console.error('❌ Error listing devices:', (error as Error).message)
          process.exit(1)
        }

        if (options.device !== undefined) {
          const deviceInput = options.device
          const asNumber = parseInt(deviceInput)
          if (!isNaN(asNumber)) {
            deviceIndex = asNumber
          } else {
            deviceIndex = findDeviceByName(devices, deviceInput)
          }
        } else if (appConfig.audio.preferredDeviceName !== '') {
          deviceIndex = findDeviceByName(devices, appConfig.audio.preferredDeviceName)
        }

        // Show configuration
        const deviceDescription = getDeviceDescription(devices, deviceIndex, appConfig.audio.preferredDeviceName)
        console.log(`Device: ${deviceDescription}`)
        console.log(`Duration: ${duration}s`)
        console.log(`Language: ${language}`)
        console.log(`Model: ${modelSize}`)
        if (gain !== 1.0) {
          console.log(`Gain: ${gain.toFixed(1)}x ${gain > 1.0 ? '(amplified)' : '(reduced)'}`)
        }
        console.log('')

        // Initialize transcriber
        const transcriber = new Transcriber({
          language,
          modelSize,
        })

        // Set up transcriber events
        transcriber.on('error', error => {
          console.error('❌ Transcription error:', error.message)
        })

        // Initialize transcriber
        try {
          transcriber.initialize()
        } catch (error) {
          console.error('❌ Failed to initialize transcriber:', (error as Error).message)
          process.exit(1)
        }

        // Initialize recorder
        const recorder = new AudioRecorder({
          sampleRate: appConfig.audio.sampleRate,
          chunkDuration: appConfig.audio.chunkDuration,
          overlapDuration: appConfig.audio.overlapDuration,
          deviceIndex,
          gain,
        })

        let chunkCount = 0
        let transcriptionCount = 0
        const startTime = Date.now()
        const pendingTranscriptions: Promise<void>[] = []

        // Handle audio chunks
        recorder.on('chunk', (chunk: AudioChunk) => {
          chunkCount++

          // Transcribe asynchronously without blocking
          const transcriptionPromise = (async (): Promise<void> => {
            try {
              // Transcribe the chunk
              const result = await transcriber.transcribe({
                data: chunk.data,
                sampleRate: chunk.sampleRate,
                duration: chunk.duration,
              })

              if (result.text.length > 0) {
                transcriptionCount++
                // Output transcription continuously (no separators)
                process.stdout.write(result.text)
                // Add space if text doesn't end with punctuation
                if (!/[.!?,;:]$/.test(result.text)) {
                  process.stdout.write(' ')
                }
              }
            } catch (error) {
              // Log error but continue recording
              console.error(`\n⚠️  Chunk #${chunkCount} transcription failed:`, (error as Error).message)
            }
          })()

          pendingTranscriptions.push(transcriptionPromise)
        })

        recorder.on('started', () => {
          console.log('🎤 Recording... (speak now)\n')
        })

        recorder.on('error', error => {
          console.error('\n❌ Recording error:', error.message)
          process.exit(1)
        })

        recorder.on('stopped', () => {
          const totalTime = ((Date.now() - startTime) / 1000).toFixed(1)

          console.log('\n')
          console.log('✓ Recording stopped')
          console.log(`⏳ Waiting for ${pendingTranscriptions.length} transcription(s) to complete...`)
          console.log('   (Large models can take 30-60 seconds to process)')
          console.log('')

          // Show periodic progress
          const progressInterval = setInterval(() => {
            const remaining = pendingTranscriptions.length - transcriptionCount
            if (remaining > 0) {
              process.stdout.write(`   Processing... (${transcriptionCount}/${chunkCount} complete)\r`)
            }
          }, 1000)

          // Wait for all pending transcriptions before exiting (with timeout)
          const timeoutPromise = new Promise<void>(resolve => {
            setTimeout(() => {
              console.log('\n⚠️  Timeout waiting for transcriptions')
              console.log('   Some transcriptions may have failed or are taking too long')
              resolve()
            }, 120000) // 2 minute timeout
          })

          void Promise.race([Promise.all(pendingTranscriptions), timeoutPromise]).then(() => {
            clearInterval(progressInterval)
            console.log('\n')
            console.log('Summary:')
            console.log(`  Duration: ${totalTime}s`)
            console.log(`  Audio chunks: ${chunkCount}`)
            console.log(`  Transcriptions: ${transcriptionCount}`)

            if (transcriptionCount < chunkCount) {
              console.log('')
              console.log('⚠️  Warning: Some chunks failed to transcribe')
              console.log('   Possible issues:')
              console.log('   - Model file corrupted (check with: pnpm start setup)')
              console.log('   - Model too large/slow for this system')
              console.log('   - Try: pnpm start install-model -m base')
            }
            console.log('')

            // Bell notification
            process.stdout.write('\x07')
            process.exit(transcriptionCount === chunkCount ? 0 : 1)
          })
        })

        // Start recording
        try {
          recorder.start()
        } catch (error) {
          console.error('❌ Failed to start recording:', (error as Error).message)
          console.log('')
          console.log('Possible issues:')
          console.log('  - Microphone not connected or accessible')
          console.log('  - Microphone permission not granted')
          console.log('  - Another application is using the microphone')
          process.exit(1)
        }

        // Stop after duration
        const durationMs = duration * 1000
        setTimeout(() => {
          recorder.stop()
        }, durationMs)

        // Handle Ctrl+C
        process.on('SIGINT', () => {
          console.log('\n\nStopping recording...')
          recorder.stop()
        })
      }
    )
}
