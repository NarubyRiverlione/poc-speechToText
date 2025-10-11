import { execSync } from 'child_process'

/**
 * Result of a prerequisite check
 */
export interface PrerequisiteCheck {
  installed: boolean
  version?: string
  installCommand?: string
  path?: string
}

/**
 * Check if CMake is installed
 */
export function checkCMake(): PrerequisiteCheck {
  try {
    const version = execSync('cmake --version', { encoding: 'utf-8', stdio: ['pipe', 'pipe', 'ignore'] })
    const match = /cmake version (\S+)/.exec(version)
    return {
      installed: true,
      version: match !== null ? match[1] : 'unknown',
      path: execSync('which cmake', { encoding: 'utf-8', stdio: ['pipe', 'pipe', 'ignore'] }).trim(),
    }
  } catch {
    return {
      installed: false,
      installCommand: 'brew install cmake',
    }
  }
}

/**
 * Check if Make is installed
 */
export function checkMake(): PrerequisiteCheck {
  try {
    const version = execSync('make --version', { encoding: 'utf-8', stdio: ['pipe', 'pipe', 'ignore'] })
    const match = /GNU Make (\S+)/.exec(version)
    return {
      installed: true,
      version: match !== null ? match[1] : 'unknown',
      path: execSync('which make', { encoding: 'utf-8', stdio: ['pipe', 'pipe', 'ignore'] }).trim(),
    }
  } catch {
    return {
      installed: false,
      installCommand: 'xcode-select --install',
    }
  }
}

/**
 * Check if Xcode Command Line Tools are installed
 */
export function checkXcodeTools(): PrerequisiteCheck {
  try {
    const path = execSync('xcode-select -p', { encoding: 'utf-8', stdio: ['pipe', 'pipe', 'ignore'] }).trim()
    return {
      installed: true,
      path,
    }
  } catch {
    return {
      installed: false,
      installCommand: 'xcode-select --install',
    }
  }
}

/**
 * Check Node.js version
 */
export function checkNode(): PrerequisiteCheck {
  const version = process.version
  const majorVersion = parseInt(version.slice(1).split('.')[0] ?? '0')

  return {
    installed: majorVersion >= 18,
    version,
  }
}

/**
 * Run all prerequisite checks
 */
export function checkAllPrerequisites(): {
  node: PrerequisiteCheck
  xcode: PrerequisiteCheck
  make: PrerequisiteCheck
  cmake: PrerequisiteCheck
  allPassed: boolean
} {
  const node = checkNode()
  const xcode = checkXcodeTools()
  const make = checkMake()
  const cmake = checkCMake()

  const allPassed = node.installed && xcode.installed && make.installed && cmake.installed

  return { node, xcode, make, cmake, allPassed }
}
