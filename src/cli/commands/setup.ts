import { Command } from 'commander'
import { checkAllPrerequisites } from '../../transcription/prerequisite-checker'
import { isModelReady, getModelInfo } from '../../transcription/model-manager'
import { ConfigManager } from '../../config'

export function createSetupCommand(): Command {
  return new Command('setup').description('Check system prerequisites and setup status').action(() => {
    console.log('🔍 Checking Prerequisites...')
    console.log('')

    const prereqs = checkAllPrerequisites()
    const configManager = new ConfigManager()
    const appConfig = configManager.getConfig()

    // Node.js
    if (prereqs.node.installed) {
      console.log(`✓ Node.js (${prereqs.node.version})`)
    } else {
      console.log(`✗ Node.js - REQUIRED (v18 or higher)`)
      console.log(`  Current: ${prereqs.node.version}`)
      console.log(`  → Update Node.js to v18 or higher`)
    }

    // Xcode Command Line Tools
    if (prereqs.xcode.installed) {
      console.log(`✓ Xcode CLI Tools`)
    } else {
      console.log(`✗ Xcode CLI Tools - REQUIRED`)
      console.log(`  → Install: ${prereqs.xcode.installCommand}`)
    }

    // Make
    if (prereqs.make.installed) {
      console.log(`✓ Make${prereqs.make.version !== undefined ? ` (${prereqs.make.version})` : ''}`)
    } else {
      console.log(`✗ Make - REQUIRED`)
      console.log(`  → Install: ${prereqs.make.installCommand}`)
    }

    // CMake
    if (prereqs.cmake.installed) {
      console.log(`✓ CMake${prereqs.cmake.version !== undefined ? ` (${prereqs.cmake.version})` : ''}`)
    } else {
      console.log(`✗ CMake - REQUIRED`)
      console.log(`  → Install: ${prereqs.cmake.installCommand}`)
    }

    console.log('')

    // Check whisper model
    const modelSize = appConfig.transcription.modelSize
    const modelReady = isModelReady(modelSize)
    const modelInfo = getModelInfo(modelSize)

    if (modelReady) {
      console.log(`✓ Whisper model (${modelSize}) - Ready`)
      console.log(`  Size: ${modelInfo.size} | Speed: ${modelInfo.speed} | Accuracy: ${modelInfo.accuracy}`)
    } else if (prereqs.cmake.installed) {
      console.log(`⚠ Whisper model (${modelSize}) - Not installed`)
      console.log(`  → Install: pnpm start install-model`)
    } else {
      console.log(`⚠ Whisper model (${modelSize}) - Cannot install (CMake required)`)
      console.log(`  → Install CMake first, then run: pnpm start install-model`)
    }

    console.log('')

    // Overall status
    if (prereqs.allPassed && modelReady) {
      console.log('✅ All prerequisites met! Ready to transcribe.')
      console.log('')
      console.log('Start transcribing:')
      console.log('  pnpm start start')
      process.exit(0)
    } else if (prereqs.allPassed) {
      console.log('⚠️  Prerequisites met, but model not installed.')
      console.log('')
      console.log('Next step:')
      console.log(`  pnpm start install-model -m ${modelSize}`)
      process.exit(1)
    } else {
      console.log('❌ Setup incomplete - prerequisites missing.')
      console.log('')
      console.log('Next steps:')
      if (!prereqs.cmake.installed) {
        console.log(`  1. ${prereqs.cmake.installCommand}`)
        console.log(`  2. pnpm start install-model -m ${modelSize}`)
      }
      if (!prereqs.xcode.installed) {
        console.log(`  1. ${prereqs.xcode.installCommand}`)
      }
      console.log('  3. pnpm start setup (to verify)')
      process.exit(1)
    }
  })
}
