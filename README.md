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

### Test Audio Capture (Phase 2)

```bash
# List available microphone devices
pnpm start test-audio --list-devices

# Test with default settings (10 seconds)
pnpm start test-audio

# Test with specific device and gain
pnpm start test-audio --device 2 --gain 3.0 -d 5

# Save device and gain settings for future use
pnpm start test-audio --device "HD Pro Webcam C920" --save-device --gain 3.0 --save-gain

# Test with Voice Activity Detection enabled
pnpm start test-audio --vad -d 10
```

### Configuration

```bash
# Show current configuration
pnpm start config --show

# Show config file path
pnpm start config --path

# Set configuration values
pnpm start config --set audio.gain=2.5
pnpm start config --set vad.enabled=true
pnpm start config --set vad.energyThreshold=0.01

# Reset to defaults
pnpm start config --reset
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
- CLI argument parsing with Commander.js
- Development environment with build scripts
- Configuration management system

### ✅ Phase 2: Microphone Audio Capture (Complete)
- Real-time microphone recording with @picovoice/pvrecorder-node
- Audio stream processing with chunked buffering (3s chunks, 1s overlap)
- Device selection and configuration (with persistent save)
- Software gain control (0.1-10.0x multiplier)
- Voice Activity Detection (VAD)
- Visual audio level meters and diagnostics
- Comprehensive test command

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
- **Audio Capture**: @picovoice/pvrecorder-node (cross-platform, actively maintained)
- **Speech Services**: nodejs-whisper (offline), OpenAI Whisper API (fallback)
- **Testing**: Vitest with 90% coverage target
- **Build**: tsx for development, tsc for production

## Phase 2 Features

### Audio Capture
- **Library**: @picovoice/pvrecorder-node for real-time microphone access
- **Buffering**: 3-second chunks with 1-second overlap for seamless processing
- **Sample Rate**: 16kHz (optimal for speech recognition)

### Software Gain Control
- **Range**: 0.1x to 10.0x multiplier
- **Purpose**: Amplify quiet microphones without changing system volume
- **Clamping**: Prevents clipping by limiting to Int16 range
- **Persistence**: Save preferred gain with `--save-gain`

### Voice Activity Detection (VAD)
- **Method**: Energy-based detection
- **Threshold**: Configurable (default: 0.01)
- **Response**: Immediate detection (minSpeechFrames: 1)

### Device Management
- **Selection**: By name or index
- **Discovery**: List all available devices
- **Persistence**: Save preferred device to config

### Audio Diagnostics
- **Level Meters**: Visual bar graphs showing RMS and peak levels
- **Descriptions**: Qualitative feedback (Silent, Quiet, Low, Medium, Good, Loud)
- **VAD Status**: Real-time speech/silence indication
- **Warnings**: Automatic detection of common issues (low levels, wrong device)

## License

MIT
