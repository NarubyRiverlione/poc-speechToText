import { describe, it, expect, beforeEach, afterEach } from 'vitest'
import { ConfigManager } from '../../src/config/manager'
import { DEFAULT_CONFIG } from '../../src/config/types'
import { existsSync, unlinkSync } from 'fs'
import { join } from 'path'
import { homedir } from 'os'

const TEST_CONFIG_FILE = join(homedir(), '.speechtotext', 'config.json')

describe('ConfigManager', () => {
  let configManager: ConfigManager

  beforeEach(() => {
    // Clean up any existing config file
    if (existsSync(TEST_CONFIG_FILE)) {
      unlinkSync(TEST_CONFIG_FILE)
    }
    configManager = new ConfigManager()
  })

  afterEach(() => {
    // Clean up test config file
    if (existsSync(TEST_CONFIG_FILE)) {
      unlinkSync(TEST_CONFIG_FILE)
    }
  })

  describe('constructor', () => {
    it('should load default config when no file exists', () => {
      const config = configManager.getConfig()
      expect(config).toEqual(DEFAULT_CONFIG)
    })
  })

  describe('getConfig', () => {
    it('should return a copy of the configuration', () => {
      const config1 = configManager.getConfig()
      const config2 = configManager.getConfig()
      expect(config1).toEqual(config2)
      expect(config1).not.toBe(config2) // Different objects
    })
  })

  describe('set and get', () => {
    it('should set and get string values', () => {
      configManager.set('audio.preferredDeviceName', 'Test Microphone')
      expect(configManager.get('audio.preferredDeviceName')).toBe('Test Microphone')
    })

    it('should set and get number values', () => {
      configManager.set('audio.sampleRate', 48000)
      expect(configManager.get('audio.sampleRate')).toBe(48000)
    })

    it('should set and get boolean values', () => {
      configManager.set('vad.enabled', true)
      expect(configManager.get('vad.enabled')).toBe(true)
    })

    it('should throw error for invalid key format', () => {
      expect(() => configManager.set('invalidkey', 'value')).toThrow('must be in format')
      expect(() => configManager.get('invalidkey')).toThrow('must be in format')
    })

    it('should throw error for unknown section', () => {
      expect(() => configManager.set('unknown.field', 'value')).toThrow('Unknown config section')
    })

    it('should throw error for unknown field', () => {
      expect(() => configManager.set('audio.unknown', 'value')).toThrow('Unknown config field')
    })

    it('should throw error for type mismatch', () => {
      expect(() => configManager.set('audio.sampleRate', 'not a number')).toThrow('Type mismatch')
    })

    it('should validate model size', () => {
      expect(() => configManager.set('transcription.modelSize', 'invalid')).toThrow('Invalid model size')
      expect(() => configManager.set('transcription.modelSize', 'tiny')).not.toThrow()
      expect(() => configManager.set('transcription.modelSize', 'base')).not.toThrow()
      expect(() => configManager.set('transcription.modelSize', 'small')).not.toThrow()
      expect(() => configManager.set('transcription.modelSize', 'medium')).not.toThrow()
      expect(() => configManager.set('transcription.modelSize', 'large')).not.toThrow()
    })
  })

  describe('save and load', () => {
    it('should persist configuration to disk', () => {
      configManager.set('audio.preferredDeviceName', 'Saved Device')
      configManager.set('vad.enabled', true)
      configManager.save()

      // Create new instance to load from disk
      const newConfigManager = new ConfigManager()
      expect(newConfigManager.get('audio.preferredDeviceName')).toBe('Saved Device')
      expect(newConfigManager.get('vad.enabled')).toBe(true)
    })

    it('should merge loaded config with defaults', () => {
      configManager.set('audio.preferredDeviceName', 'Test')
      configManager.save()

      const newConfigManager = new ConfigManager()
      const config = newConfigManager.getConfig()

      // Should have the saved value
      expect(config.audio.preferredDeviceName).toBe('Test')
      // Should also have all default values
      expect(config.audio.sampleRate).toBe(DEFAULT_CONFIG.audio.sampleRate)
      expect(config.transcription.language).toBe(DEFAULT_CONFIG.transcription.language)
    })
  })

  describe('reset', () => {
    it('should reset configuration to defaults', () => {
      configManager.set('audio.preferredDeviceName', 'Test')
      configManager.set('vad.enabled', true)

      configManager.reset()

      const config = configManager.getConfig()
      expect(config).toEqual(DEFAULT_CONFIG)
    })
  })

  describe('getConfigPath', () => {
    it('should return the configuration file path', () => {
      const path = configManager.getConfigPath()
      expect(path).toContain('.speechtotext')
      expect(path).toContain('config.json')
    })
  })
})
