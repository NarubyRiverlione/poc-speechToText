import { describe, it, expect } from 'vitest'
import { findDeviceByName, getDeviceDescription } from '../../src/audio/device-matcher'
import type { AudioDevice } from '../../src/audio/types'

describe('device-matcher', () => {
  const mockDevices: AudioDevice[] = [
    { index: 0, name: 'MacBook Pro Microphone' },
    { index: 1, name: 'Blue Yeti USB Microphone' },
    { index: 2, name: 'AirPods Pro' },
    { index: 3, name: 'External USB Audio Device' },
  ]

  describe('findDeviceByName', () => {
    it('should return -1 for empty preferred name', () => {
      expect(findDeviceByName(mockDevices, '')).toBe(-1)
    })

    it('should return -1 for empty device list', () => {
      expect(findDeviceByName([], 'any device')).toBe(-1)
    })

    it('should find exact match (case insensitive)', () => {
      expect(findDeviceByName(mockDevices, 'Blue Yeti USB Microphone')).toBe(1)
      expect(findDeviceByName(mockDevices, 'blue yeti usb microphone')).toBe(1)
      expect(findDeviceByName(mockDevices, 'AIRPODS PRO')).toBe(2)
    })

    it('should find partial match (device name contains preferred)', () => {
      expect(findDeviceByName(mockDevices, 'Blue Yeti')).toBe(1)
      expect(findDeviceByName(mockDevices, 'yeti')).toBe(1)
      expect(findDeviceByName(mockDevices, 'airpods')).toBe(2)
      expect(findDeviceByName(mockDevices, 'MacBook')).toBe(0)
    })

    it('should find reverse partial match (preferred contains device name)', () => {
      expect(findDeviceByName(mockDevices, 'My Blue Yeti USB Microphone Setup')).toBe(1)
    })

    it('should return -1 when no match found', () => {
      expect(findDeviceByName(mockDevices, 'Nonexistent Device')).toBe(-1)
      expect(findDeviceByName(mockDevices, 'xyz123')).toBe(-1)
    })

    it('should handle whitespace in device names', () => {
      expect(findDeviceByName(mockDevices, '  Blue Yeti  ')).toBe(1)
    })

    it('should prefer exact match over partial match', () => {
      const devices: AudioDevice[] = [
        { index: 0, name: 'Microphone' },
        { index: 1, name: 'USB Microphone' },
      ]
      expect(findDeviceByName(devices, 'Microphone')).toBe(0) // Exact match
    })
  })

  describe('getDeviceDescription', () => {
    it('should return default description for -1 index with empty preferred name', () => {
      const desc = getDeviceDescription(mockDevices, -1, '')
      expect(desc).toBe('System default microphone')
    })

    it('should indicate when preferred device not found', () => {
      const desc = getDeviceDescription(mockDevices, -1, 'My Missing Device')
      expect(desc).toContain('default')
      expect(desc).toContain('My Missing Device')
      expect(desc).toContain('not found')
    })

    it('should return device name and index for valid device', () => {
      const desc = getDeviceDescription(mockDevices, 1, '')
      expect(desc).toBe('[1] Blue Yeti USB Microphone')
    })

    it('should handle unknown device index', () => {
      const desc = getDeviceDescription(mockDevices, 99, '')
      expect(desc).toContain('Device #99')
      expect(desc).toContain('unknown')
    })
  })
})
