import { homedir } from 'os'
import { join } from 'path'
import { readFileSync, writeFileSync, existsSync, mkdirSync } from 'fs'
import type { AppConfig } from './types'
import { DEFAULT_CONFIG } from './types'

const CONFIG_DIR = join(homedir(), '.speechtotext')
const CONFIG_FILE = join(CONFIG_DIR, 'config.json')

/**
 * Configuration manager for persisting and loading app settings
 */
export class ConfigManager {
  private config: AppConfig

  constructor() {
    this.config = this.loadConfig()
  }

  /**
   * Load configuration from disk or return defaults
   */
  private loadConfig(): AppConfig {
    try {
      if (existsSync(CONFIG_FILE)) {
        const data = readFileSync(CONFIG_FILE, 'utf-8')
        const loaded = JSON.parse(data) as Partial<AppConfig>
        // Merge with defaults to handle new config fields
        return this.mergeWithDefaults(loaded)
      }
    } catch (error) {
      console.warn(`Warning: Could not load config from ${CONFIG_FILE}:`, (error as Error).message)
    }
    return { ...DEFAULT_CONFIG }
  }

  /**
   * Merge loaded config with defaults (handles missing fields)
   */
  private mergeWithDefaults(loaded: Partial<AppConfig>): AppConfig {
    return {
      audio: {
        ...DEFAULT_CONFIG.audio,
        ...(loaded.audio ?? {}),
      },
      transcription: {
        ...DEFAULT_CONFIG.transcription,
        ...(loaded.transcription ?? {}),
      },
      vad: {
        ...DEFAULT_CONFIG.vad,
        ...(loaded.vad ?? {}),
      },
    }
  }

  /**
   * Save current configuration to disk
   */
  save(): void {
    try {
      // Create config directory if it doesn't exist
      if (!existsSync(CONFIG_DIR)) {
        mkdirSync(CONFIG_DIR, { recursive: true })
      }

      // Write config file
      writeFileSync(CONFIG_FILE, JSON.stringify(this.config, null, 2), 'utf-8')
    } catch (error) {
      throw new Error(`Failed to save config to ${CONFIG_FILE}: ${(error as Error).message}`)
    }
  }

  /**
   * Get the entire configuration
   */
  getConfig(): AppConfig {
    return { ...this.config }
  }

  /**
   * Set a configuration value using dot notation
   * @example
   * config.set('audio.preferredDeviceName', 'Blue Yeti')
   * config.set('transcription.language', 'es')
   */
  set(key: string, value: string | number | boolean): void {
    const keys = key.split('.')
    if (keys.length !== 2) {
      throw new Error('Config key must be in format "section.field" (e.g., "audio.sampleRate")')
    }

    const [section, field] = keys as [keyof AppConfig, string]

    if (!(section in this.config)) {
      throw new Error(`Unknown config section: ${section}`)
    }

    const sectionConfig = this.config[section] as Record<string, unknown>
    if (!(field in sectionConfig)) {
      throw new Error(`Unknown config field: ${section}.${field}`)
    }

    // Type validation
    const expectedType = typeof sectionConfig[field]
    const actualType = typeof value

    if (actualType !== expectedType) {
      throw new Error(
        `Type mismatch for ${key}: expected ${expectedType}, got ${actualType}. Value: ${JSON.stringify(value)}`
      )
    }

    // Special validation for modelSize
    if (section === 'transcription' && field === 'modelSize') {
      const validSizes = ['tiny', 'base', 'small', 'medium', 'large']
      if (!validSizes.includes(value as string)) {
        throw new Error(`Invalid model size: ${value}. Must be one of: ${validSizes.join(', ')}`)
      }
    }

    sectionConfig[field] = value
  }

  /**
   * Get a configuration value using dot notation
   */
  get(key: string): string | number | boolean {
    const keys = key.split('.')
    if (keys.length !== 2) {
      throw new Error('Config key must be in format "section.field"')
    }

    const [section, field] = keys as [keyof AppConfig, string]

    if (!(section in this.config)) {
      throw new Error(`Unknown config section: ${section}`)
    }

    const sectionConfig = this.config[section] as Record<string, unknown>
    if (!(field in sectionConfig)) {
      throw new Error(`Unknown config field: ${section}.${field}`)
    }

    return sectionConfig[field] as string | number | boolean
  }

  /**
   * Reset configuration to defaults
   */
  reset(): void {
    this.config = { ...DEFAULT_CONFIG }
  }

  /**
   * Get the configuration file path
   */
  getConfigPath(): string {
    return CONFIG_FILE
  }
}
