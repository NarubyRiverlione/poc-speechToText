/**
 * Calculate audio level metrics for visualization
 */

/**
 * Calculate RMS (Root Mean Square) level of audio data
 * Returns a value between 0 and 1
 */
export function calculateRMS(audioData: Int16Array): number {
  let sum = 0
  for (const value of audioData) {
    const normalized = value / 32768.0 // Normalize to [-1, 1]
    sum += normalized * normalized
  }
  const rms = Math.sqrt(sum / audioData.length)
  return Math.min(rms, 1.0)
}

/**
 * Calculate peak level of audio data
 * Returns a value between 0 and 1
 */
export function calculatePeak(audioData: Int16Array): number {
  let peak = 0
  for (const value of audioData) {
    const normalized = Math.abs(value) / 32768.0
    if (normalized > peak) {
      peak = normalized
    }
  }
  return Math.min(peak, 1.0)
}

/**
 * Create a visual meter bar for audio level
 * @param level - Audio level (0-1)
 * @param width - Width of the meter in characters (default: 40)
 * @returns Visual meter string
 */
export function createMeterBar(level: number, width = 40): string {
  const filledWidth = Math.round(level * width)
  const emptyWidth = width - filledWidth

  // Color based on level
  let color = '\x1b[32m' // Green
  if (level > 0.7) {
    color = '\x1b[31m' // Red (clipping)
  } else if (level > 0.5) {
    color = '\x1b[33m' // Yellow
  }

  const reset = '\x1b[0m'
  const filled = '█'.repeat(filledWidth)
  const empty = '░'.repeat(emptyWidth)

  return `${color}${filled}${reset}${empty}`
}

/**
 * Format audio level as percentage
 */
export function formatLevel(level: number): string {
  return `${Math.round(level * 100)}%`
}

/**
 * Get a description of the audio level
 */
export function getLevelDescription(level: number): string {
  if (level < 0.01) return 'Very quiet / Silent'
  if (level < 0.05) return 'Quiet'
  if (level < 0.2) return 'Low'
  if (level < 0.5) return 'Medium'
  if (level < 0.7) return 'Good'
  if (level < 0.9) return 'Loud'
  return 'Very loud / Clipping'
}
