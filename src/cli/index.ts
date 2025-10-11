#!/usr/bin/env node

import { Command } from 'commander'
import { config } from 'dotenv'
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
} from '../audio'
import { ConfigManager } from '../config'

// Load environment variables
config()

const program = new Command()

program.name('speechtotext').description('Real-time speech-to-text console application').version('0.1.0')

program
  .command('start')
  .description('Start recording and transcribing audio')
  .option('-l, --language <language>', 'Language code (e.g., en, es, fr)', 'en')
  .option('-m, --model <size>', 'Model size (tiny, base, small, medium, large)', 'base')
  .option('--api', 'Use OpenAI Whisper API instead of offline model')
  .action(options => {
    console.log('Starting speech-to-text...')
    console.log('Options:', options)
    console.log('\nPress Ctrl+C to stop recording')
    // Implementation will be added in Phase 2-3
  })

program
  .command('config')
  .description('Configure application settings')
  .option('-s, --show', 'Show current configuration')
  .option('--set <key=value>', 'Set a configuration value')
  .option('--reset', 'Reset configuration to defaults')
  .option('--path', 'Show configuration file path')
  .action((options: { show?: boolean; set?: string; reset?: boolean; path?: boolean }) => {
    const configManager = new ConfigManager()

    // Show config file path
    if (options.path === true) {
      console.log('Configuration file:', configManager.getConfigPath())
      return
    }

    // Reset configuration
    if (options.reset === true) {
      configManager.reset()
      configManager.save()
      console.log('✓ Configuration reset to defaults')
      console.log('Configuration file:', configManager.getConfigPath())
      return
    }

    // Set a configuration value
    if (options.set !== undefined) {
      const parts = options.set.split('=')
      if (parts.length !== 2) {
        console.error('❌ Invalid format. Use: --set key=value')
        console.log('Examples:')
        console.log('  --set audio.preferredDeviceName="Blue Yeti"')
        console.log('  --set transcription.language=es')
        console.log('  --set vad.enabled=true')
        process.exit(1)
      }

      const [key, rawValue] = parts
      if (key === undefined || rawValue === undefined) {
        console.error('❌ Invalid format. Use: --set key=value')
        process.exit(1)
      }

      let value: string | number | boolean = rawValue

      // Parse boolean values
      if (rawValue === 'true') value = true
      else if (rawValue === 'false') value = false
      // Parse number values
      else if (!isNaN(Number(rawValue)) && rawValue !== '') value = Number(rawValue)

      try {
        configManager.set(key, value)
        configManager.save()
        console.log(`✓ Set ${key} = ${JSON.stringify(value)}`)
        console.log('Configuration file:', configManager.getConfigPath())
      } catch (error) {
        console.error('❌ Error:', (error as Error).message)
        process.exit(1)
      }
      return
    }

    // Show configuration (default or explicit)
    const config = configManager.getConfig()
    console.log('Current configuration:')
    console.log(JSON.stringify(config, null, 2))
    console.log('')
    console.log('Configuration file:', configManager.getConfigPath())
  })

program
  .command('test-audio')
  .description('Test microphone audio capture (Phase 2)')
  .option('-d, --duration <seconds>', 'Recording duration in seconds')
  .option('-v, --vad', 'Enable Voice Activity Detection')
  .option('--device <name>', 'Microphone device name or index (use --list-devices to see options)')
  .option('--save-device', 'Save the selected device as preferred in config')
  .option('--list-devices', 'List available audio devices and exit')
  .action(
    (options: { duration?: string; vad?: boolean; device?: string; saveDevice?: boolean; listDevices?: boolean }) => {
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
      console.log('')

      const recorder = new AudioRecorder({
        sampleRate: appConfig.audio.sampleRate,
        chunkDuration: appConfig.audio.chunkDuration,
        overlapDuration: appConfig.audio.overlapDuration,
        deviceIndex,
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
            console.log('   Try: Increase system microphone volume or select different device')
          }
        }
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

program.parse()
