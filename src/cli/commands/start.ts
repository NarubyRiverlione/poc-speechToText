import { Command } from 'commander'

export function createStartCommand(): Command {
  return new Command('start')
    .description('Start recording and transcribing audio')
    .option('-l, --language <language>', 'Language code (e.g., en, es, fr)', 'en')
    .option('-m, --model <size>', 'Model size (tiny, base, small, medium, large)', 'base')
    .option('--api', 'Use OpenAI Whisper API instead of offline model')
    .action(options => {
      console.log('Starting speech-to-text...')
      console.log('Options:', options)
      console.log('\nPress Ctrl+C to stop recording')
      // Implementation will be added in Phase 3
    })
}
