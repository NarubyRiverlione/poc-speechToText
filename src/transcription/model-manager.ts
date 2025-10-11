import { existsSync } from 'fs'
import { execSync } from 'child_process'
import { join, dirname } from 'path'
import { fileURLToPath } from 'url'

/**
 * Model size type
 */
export type ModelSize = 'tiny' | 'base' | 'small' | 'medium' | 'large'

/**
 * Get the path to the whisper.cpp models directory
 */
function getModelsDir(): string {
  // nodejs-whisper stores models in its package directory
  const currentDir = dirname(fileURLToPath(import.meta.url))
  const projectRoot = join(currentDir, '..', '..')

  // Path to nodejs-whisper models directory
  return join(
    projectRoot,
    'node_modules',
    '.pnpm',
    'nodejs-whisper@0.2.9',
    'node_modules',
    'nodejs-whisper',
    'cpp',
    'whisper.cpp',
    'models'
  )
}

/**
 * Get the path to the whisper-cli executable
 */
function getWhisperCliPath(): string {
  const currentDir = dirname(fileURLToPath(import.meta.url))
  const projectRoot = join(currentDir, '..', '..')

  return join(
    projectRoot,
    'node_modules',
    '.pnpm',
    'nodejs-whisper@0.2.9',
    'node_modules',
    'nodejs-whisper',
    'cpp',
    'whisper.cpp',
    'build',
    'bin',
    'whisper-cli'
  )
}

/**
 * Get model file path
 */
export function getModelPath(modelSize: ModelSize): string {
  return join(getModelsDir(), `ggml-${modelSize}.bin`)
}

/**
 * Check if a model is downloaded
 */
export function isModelDownloaded(modelSize: ModelSize): boolean {
  const modelPath = getModelPath(modelSize)
  return existsSync(modelPath)
}

/**
 * Check if whisper.cpp is compiled
 */
export function isWhisperCompiled(): boolean {
  const cliPath = getWhisperCliPath()
  if (!existsSync(cliPath)) {
    return false
  }

  // Try to run it to verify it works
  try {
    execSync(`"${cliPath}" --help`, { stdio: 'ignore' })
    return true
  } catch {
    return false
  }
}

/**
 * Check if model is ready (downloaded AND compiled)
 */
export function isModelReady(modelSize: ModelSize): boolean {
  return isModelDownloaded(modelSize) && isWhisperCompiled()
}

/**
 * Download and compile a model
 */
export function downloadAndCompileModel(modelSize: ModelSize): void {
  const currentDir = dirname(fileURLToPath(import.meta.url))
  const projectRoot = join(currentDir, '..', '..')
  const whisperDir = join(
    projectRoot,
    'node_modules',
    '.pnpm',
    'nodejs-whisper@0.2.9',
    'node_modules',
    'nodejs-whisper',
    'cpp',
    'whisper.cpp'
  )

  // Download model if not present
  if (!isModelDownloaded(modelSize)) {
    console.log(`📥 Downloading ${modelSize} model...`)
    console.log('')

    const downloadScript = join(whisperDir, 'models', 'download-ggml-model.sh')

    try {
      execSync(`bash "${downloadScript}" ${modelSize}`, {
        stdio: 'inherit',
        cwd: join(whisperDir, 'models'),
      })
      console.log('')
      console.log(`✓ Model downloaded: ${getModelPath(modelSize)}`)
      console.log('')
    } catch (error) {
      throw new Error(`Failed to download model: ${(error as Error).message}`)
    }
  } else {
    console.log(`✓ Model already downloaded: ${modelSize}`)
  }

  // Compile whisper.cpp if not compiled
  if (!isWhisperCompiled()) {
    console.log('🔨 Compiling whisper.cpp...')
    console.log('   This may take 1-2 minutes on first run.')
    console.log('')

    try {
      // Create build directory
      const buildDir = join(whisperDir, 'build')
      execSync(`mkdir -p "${buildDir}"`, { stdio: 'inherit' })

      // Run CMake
      console.log('   → Running CMake...')
      execSync('cmake ..', {
        stdio: 'inherit',
        cwd: buildDir,
      })

      // Run make
      console.log('   → Building...')
      execSync('make', {
        stdio: 'inherit',
        cwd: buildDir,
      })

      console.log('')
      console.log('✓ whisper.cpp compiled successfully')
      console.log('')
    } catch (error) {
      throw new Error(`Failed to compile whisper.cpp: ${(error as Error).message}`)
    }
  } else {
    console.log('✓ whisper.cpp already compiled')
  }

  // Verify installation
  if (!isModelReady(modelSize)) {
    throw new Error('Model installation verification failed')
  }

  console.log(`✅ Model '${modelSize}' is ready to use!`)
}

/**
 * Get model info
 */
export function getModelInfo(modelSize: ModelSize): {
  size: string
  speed: string
  accuracy: string
} {
  const info = {
    tiny: { size: '~75MB', speed: 'fastest', accuracy: 'lowest' },
    base: { size: '~140MB', speed: 'fast', accuracy: 'good' },
    small: { size: '~466MB', speed: 'medium', accuracy: 'better' },
    medium: { size: '~1.5GB', speed: 'slow', accuracy: 'high' },
    large: { size: '~2.9GB', speed: 'slowest', accuracy: 'highest' },
  }

  return info[modelSize]
}
