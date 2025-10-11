import { Command } from 'commander'
import { checkCMake } from '../../transcription/prerequisite-checker'
import { downloadAndCompileModel, getModelInfo, type ModelSize } from '../../transcription/model-manager'

export function createInstallModelCommand(): Command {
  return new Command('install-model')
    .description('Download and compile Whisper model for offline transcription')
    .option('-m, --model <size>', 'Model size (tiny, base, small, medium, large)', 'base')
    .action((options: { model: string }) => {
      const modelSize = options.model as ModelSize

      // Validate model size
      const validModels: ModelSize[] = ['tiny', 'base', 'small', 'medium', 'large']
      if (!validModels.includes(modelSize)) {
        console.error(`❌ Invalid model size: ${modelSize}`)
        console.log(`Valid options: ${validModels.join(', ')}`)
        process.exit(1)
      }

      console.log('🚀 Installing Whisper Model')
      console.log('===========================')
      console.log('')

      const modelInfo = getModelInfo(modelSize)
      console.log(`Model: ${modelSize}`)
      console.log(`Size: ${modelInfo.size}`)
      console.log(`Speed: ${modelInfo.speed}`)
      console.log(`Accuracy: ${modelInfo.accuracy}`)
      console.log('')

      // Check CMake
      const cmake = checkCMake()
      if (!cmake.installed) {
        console.error('❌ CMake is required but not installed')
        console.log('')
        console.log('CMake is needed to compile whisper.cpp')
        console.log('')
        console.log('Install CMake:')
        console.log(`  ${cmake.installCommand}`)
        console.log('')
        console.log('Then run this command again.')
        process.exit(1)
      }

      // Download and compile
      try {
        downloadAndCompileModel(modelSize)
        console.log('')
        console.log('🎉 Installation complete!')
        console.log('')
        console.log('You can now start transcribing:')
        console.log(`  pnpm start start -m ${modelSize}`)
      } catch (error) {
        console.error('')
        console.error('❌ Installation failed:', (error as Error).message)
        console.log('')
        console.log('Troubleshooting:')
        console.log('  1. Ensure CMake is installed: cmake --version')
        console.log('  2. Check system requirements')
        console.log('  3. Try running: pnpm start setup')
        process.exit(1)
      }
    })
}
