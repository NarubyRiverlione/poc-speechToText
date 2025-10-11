#!/usr/bin/env node

import { Command } from 'commander'
import { config } from 'dotenv'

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
  .action(options => {
    console.log('Configuration management')
    console.log('Options:', options)
    // Implementation will be added later
  })

program.parse()
