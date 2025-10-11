// This file is longer then usual the 200 line limit but this can be ignored as its for testing purposes only. Don't refactor to reduce lines.
import { Command } from 'commander'
import {
  AudioRecorder,
  VoiceActivityDetector,
  findDeviceByName,
  getDeviceDescription,
  calculateRMS,
  calculatePeak,
  createMeterBar,
  formatLevel,
  getLevelDescription,
} from '../../audio'
import { ConfigManager } from '../../config'

export function createTestAudioCommand(): Command {
  return new Command('test-audio')
    .description('Test microphone audio capture (Phase 2)')
    .option('-d, --duration <seconds>', 'Recording duration in seconds')
    .option('-v, --vad', 'Enable Voice Activity Detection')
    .option('--device <name>', 'Microphone device name or index (use --list-devices to see options)')
    .option('--save-device', 'Save the selected device as preferred in config')
    .option('--gain <multiplier>', 'Audio gain multiplier (e.g., 1.5 = 150% volume, range: 0.1-10.0)')
    .option('--save-gain', 'Save the gain setting to config')
    .option('--list-devices', 'List available audio devices and exit')
    .action(
      (options: {
        duration?: string
        vad?: boolean
        device?: string
        saveDevice?: boolean
        gain?: string
        saveGain?: boolean
        listDevices?: boolean
      }) => {
        const configManager = new ConfigManager()
        const appConfig = configManager.getConfig()

        // List devices if requested
        if (options.listDevices === true) {
          console.log('Available audio devices:')
          try {
            const devices = AudioRecorder.getAvailableDevices()
            devices.forEach(device => {
              console.log(`  [${device.index}] ${device.name}`)
            })
            console.log('')
            console.log(
              `Preferred device (from config): ${appConfig.audio.preferredDeviceName || '(none - using default)'}`
            )
          } catch (error) {
            console.error('Error listing devices:', (error as Error).message)
            process.exit(1)
          }
          return
        }

        const duration = options.duration !== undefined ? parseInt(options.duration) : 10
        const vadEnabled = options.vad ?? appConfig.vad.enabled
        const gain = options.gain !== undefined ? parseFloat(options.gain) : appConfig.audio.gain

        // Validate gain range
        if (gain < 0.1 || gain > 10.0) {
          console.error('❌ Gain must be between 0.1 and 10.0')
          process.exit(1)
        }

        // Save gain if requested
        if (options.saveGain === true && options.gain !== undefined) {
          configManager.set('audio.gain', gain)
          configManager.save()
          console.log(`✓ Saved gain ${gain.toFixed(1)}x to config`)
          console.log('')
        }

        console.log('🎤 Testing Phase 2: Audio Capture')
        console.log('================================')

        // Determine device to use
        let deviceIndex = -1
        let devices: ReturnType<typeof AudioRecorder.getAvailableDevices> = []

        try {
          devices = AudioRecorder.getAvailableDevices()
        } catch (error) {
          console.error('❌ Error listing devices:', (error as Error).message)
          process.exit(1)
        }

        if (options.device !== undefined) {
          // User specified a device via CLI
          const deviceInput = options.device
          // Try parsing as number first
          const asNumber = parseInt(deviceInput)
          if (!isNaN(asNumber)) {
            deviceIndex = asNumber
          } else {
            // Try matching by name
            deviceIndex = findDeviceByName(devices, deviceInput)
          }

          // Save device if requested
          if (options.saveDevice === true && deviceInput !== '') {
            configManager.set('audio.preferredDeviceName', deviceInput)
            configManager.save()
            console.log(`✓ Saved "${deviceInput}" as preferred device`)
            console.log('')
          }
        } else if (appConfig.audio.preferredDeviceName !== '') {
          // Use configured preferred device
          deviceIndex = findDeviceByName(devices, appConfig.audio.preferredDeviceName)
        }

        // Show selected device
        const deviceDescription = getDeviceDescription(devices, deviceIndex, appConfig.audio.preferredDeviceName)
        console.log(`Device: ${deviceDescription}`)

        // Validate device index
        if (deviceIndex !== -1 && !devices.some(d => d.index === deviceIndex)) {
          console.error(`❌ Device index ${deviceIndex} not found`)
          console.log('\nAvailable devices:')
          devices.forEach(device => {
            console.log(`  [${device.index}] ${device.name}`)
          })
          process.exit(1)
        }

        console.log(`Duration: ${duration} seconds`)
        console.log(`VAD: ${vadEnabled ? 'Enabled' : 'Disabled'}`)
        console.log(
          `Gain: ${gain.toFixed(1)}x ${gain !== 1.0 ? `(${gain > 1.0 ? 'amplified' : 'reduced'})` : '(no change)'}`
        )
        console.log('')

        const recorder = new AudioRecorder({
          sampleRate: appConfig.audio.sampleRate,
          chunkDuration: appConfig.audio.chunkDuration,
          overlapDuration: appConfig.audio.overlapDuration,
          deviceIndex,
          gain,
        })

        const vad = vadEnabled ? new VoiceActivityDetector({ energyThreshold: appConfig.vad.energyThreshold }) : null
        let chunkCount = 0
        let speechChunks = 0
        let silenceChunks = 0
        let totalRMS = 0
        let maxPeak = 0

        recorder.on('started', () => {
          console.log('✓ Recording started')
          console.log('Speak into your microphone...')
          console.log('')
        })

        recorder.on('chunk', chunk => {
          chunkCount++
          const hasSpeech = vad !== null ? vad.isSpeech(chunk.data) : null

          // Calculate audio levels
          const rms = calculateRMS(chunk.data)
          const peak = calculatePeak(chunk.data)
          const meterBar = createMeterBar(rms, 30)
          const levelDesc = getLevelDescription(rms)

          // Track stats
          totalRMS += rms
          if (peak > maxPeak) {
            maxPeak = peak
          }

          // Status icon
          let icon = '📦'
          if (hasSpeech === true) {
            speechChunks++
            icon = '📢'
          } else if (hasSpeech === false) {
            silenceChunks++
            icon = '🔇'
          }

          // Display chunk info with audio levels
          console.log(`${icon} Chunk #${chunkCount}: ${chunk.duration.toFixed(2)}s`)
          console.log(`   Level: ${meterBar} ${formatLevel(rms)} (${levelDesc})`)
          console.log(`   Peak:  ${formatLevel(peak)} | VAD Threshold: ${formatLevel(appConfig.vad.energyThreshold)}`)
          if (hasSpeech === true) {
            console.log(`   Status: SPEECH DETECTED ✓`)
          } else if (hasSpeech === false) {
            console.log(`   Status: Silence (below VAD threshold)`)
          }
          console.log('')
        })

        recorder.on('error', error => {
          console.error('❌ Error:', error.message)
          process.exit(1)
        })

        recorder.on('stopped', () => {
          console.log('')
          console.log('✓ Recording stopped')
          console.log('')
          console.log('Summary:')
          console.log(`  Total chunks: ${chunkCount}`)
          if (vad !== null) {
            console.log(`  Speech chunks: ${speechChunks}`)
            console.log(`  Silence chunks: ${silenceChunks}`)
          }
          if (chunkCount > 0) {
            const avgRMS = totalRMS / chunkCount
            console.log(`  Average level: ${formatLevel(avgRMS)} (${getLevelDescription(avgRMS)})`)
            console.log(`  Max peak: ${formatLevel(maxPeak)}`)
            console.log(`  VAD threshold: ${formatLevel(appConfig.vad.energyThreshold)}`)
            console.log('')
            if (avgRMS < 0.01) {
              console.log('⚠️  WARNING: Very low audio levels detected!')
              console.log('   Possible issues:')
              console.log('   - Microphone muted or volume too low')
              console.log('   - Wrong microphone selected')
              console.log('   - Microphone positioned too far away')
              console.log('   Try:')
              console.log('   - Increase system microphone volume')
              console.log('   - Select different device with --device')
              console.log('   - Use software gain: --gain 2.0 (or higher)')
            }
          }
          // Bell notification for task completion
          process.stdout.write('\x07')
          process.exit(0)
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
