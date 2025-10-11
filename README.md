# Speech-to-Text POC

A real-time speech-to-text console application built with Node.js and TypeScript.

Speech from the microphone will be shown as text in the terminal.

> **For detailed implementation plan and requirements**, see [ProdReq.md](ProdReq.md)

## Features

- Real-time microphone audio capture
- Offline transcription using nodejs-whisper
- Optional OpenAI Whisper API fallback
- Simple CLI interface
- Configurable language and model settings

## Requirements

- Node.js (LTS version recommended - see .nvmrc)
- pnpm 10.x
- macOS (initial target platform)
- Microphone access

## Installation

```bash
# Clone the repository
git clone <repository-url>
cd poc-speechToText

# Install dependencies
pnpm install

# Copy environment file (only needed for API mode)
cp .env.example .env
# Edit .env and add your OpenAI API key if using --api flag
```

## Usage

### Start transcription

```bash
# Start with default settings (offline mode, English, base model)
pnpm start start

# Specify language
pnpm start start --language es

# Use different model size
pnpm start start --model small

# Use OpenAI Whisper API instead of offline
pnpm start start --api
```

### Configuration

```bash
# Show current configuration
pnpm start config --show

# Set configuration values
pnpm start config --set language=es
```

## Development

```bash
# Run in development mode with watch
pnpm dev

# Run tests
pnpm test

# Run tests in watch mode
pnpm test:watch

# Run tests with coverage
pnpm test:coverage

# Run full lint (auto-fix, format, and type check)
pnpm lint

# Run ESLint with auto-fix only
pnpm lint:fix

# Format code with Prettier
pnpm format

# Check code formatting (no changes)
pnpm format:check

# Type check with TypeScript
pnpm typecheck

# Build for production
pnpm build
```

## Project Structure

```
src/
├── cli/           # CLI commands and entry point
├── audio/         # Audio capture and processing
├── transcription/ # Speech-to-text integration
├── config/        # Configuration management
├── types/         # TypeScript type definitions
└── utils/         # Utility functions

tests/             # Test files
```

## Development Status

### ✅ Phase 1: Project Setup & Foundation (Complete)
- TypeScript/Node.js console application
- Project structure with ESLint, Prettier, Vitest
- CLI argument parsing
- Development environment with build scripts

### 🔲 Phase 2: Microphone Audio Capture (Planned)
- Real-time microphone recording
- Audio stream processing
- Device selection and configuration

### 🔲 Phase 3: Speech-to-Text Integration (Planned)
- nodejs-whisper offline transcription
- OpenAI Whisper API fallback
- Real-time processing

### 🔲 Phase 4: CLI Interface & Features (Planned)
- Real-time text output
- Session management
- Output format options

### 🔲 Phase 5: Advanced Features (Planned)
- Speaker detection
- Confidence scoring
- Command recognition

## Technology Stack

- **Runtime**: Node.js with TypeScript
- **CLI Framework**: Commander.js
- **Audio Capture**: TBD (node-record-lpcm16 or @recordrtc/node)
- **Speech Services**: nodejs-whisper (offline), OpenAI Whisper API (fallback)
- **Testing**: Vitest
- **Build**: tsx for development, tsc for production

## License

MIT
