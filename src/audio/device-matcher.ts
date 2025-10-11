import type { AudioDevice } from './types'

/**
 * Find an audio device by name (exact or fuzzy match)
 * @param devices - List of available devices
 * @param preferredName - Device name to search for
 * @returns Device index or -1 if not found
 */
export function findDeviceByName(devices: AudioDevice[], preferredName: string): number {
  if (preferredName === '' || devices.length === 0) {
    return -1 // Use default device
  }

  const normalizedPreferred = preferredName.toLowerCase().trim()

  // Try exact match first
  const exactMatch = devices.find(d => d.name.toLowerCase() === normalizedPreferred)
  if (exactMatch !== undefined) {
    return exactMatch.index
  }

  // Try partial match (device name contains the preferred name)
  const partialMatch = devices.find(d => d.name.toLowerCase().includes(normalizedPreferred))
  if (partialMatch !== undefined) {
    return partialMatch.index
  }

  // Try reverse partial match (preferred name contains device name)
  const reverseMatch = devices.find(d => normalizedPreferred.includes(d.name.toLowerCase()))
  if (reverseMatch !== undefined) {
    return reverseMatch.index
  }

  // No match found
  return -1
}

/**
 * Get a user-friendly description of device selection
 * @param devices - List of available devices
 * @param deviceIndex - Selected device index
 * @param preferredName - Preferred device name from config
 * @returns Human-readable description
 */
export function getDeviceDescription(devices: AudioDevice[], deviceIndex: number, preferredName: string): string {
  if (deviceIndex === -1) {
    if (preferredName === '') {
      return 'System default microphone'
    } else {
      return `System default (preferred "${preferredName}" not found)`
    }
  }

  const device = devices.find(d => d.index === deviceIndex)
  if (device !== undefined) {
    return `[${device.index}] ${device.name}`
  }

  return `Device #${deviceIndex} (unknown)`
}
