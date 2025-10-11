#!/usr/bin/env node

import { Command } from 'commander'
import { config } from 'dotenv'
import { createStartCommand } from './commands/start'
import { createConfigCommand } from './commands/config'
import { createTestAudioCommand } from './commands/test-audio'

// Load environment variables
config()

const program = new Command()

program.name('speechtotext').description('Real-time speech-to-text console application').version('0.1.0')

// Register commands
program.addCommand(createStartCommand())
program.addCommand(createConfigCommand())
program.addCommand(createTestAudioCommand())

program.parse()
