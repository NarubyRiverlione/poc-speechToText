# Real-time Speech-to-Text Console Application Implementation Plan

## Phase 1: Project Setup & Foundation
**Estimated Time: 4-6 hours**

- Initialize TypeScript/Node.js console application
- Set up project structure with proper tooling (ESLint, Prettier, Vitest)
- Configure CLI argument parsing for start/stop commands
- Set up development environment with proper build scripts and watch mode
- Configure real-time logging system for console output

## Phase 2: Microphone Audio Capture ✅ COMPLETED
**Estimated Time: 8-12 hours**

- ✅ Implement real-time microphone recording using @picovoice/pvrecorder-node
- ✅ Set up audio stream processing with proper buffering (3s chunks, 1s overlap)
- ✅ Add microphone device selection and configuration (with save option)
- ✅ Implement audio quality detection and software gain control (0.1-10.0x)
- ✅ Add voice activity detection (VAD) to optimize transcription timing
- ✅ Create comprehensive test command with visual audio level meters
- ✅ Add persistent configuration management (~/.speechtotext-config.json)

## Phase 3: Real-time Speech-to-Text Integration ✅ COMPLETED
**Estimated Time: 12-16 hours | Actual: ~14 hours**

**Primary Approach: Offline nodejs-whisper**
- ✅ Implement nodejs-whisper for local transcription (privacy-first, no API costs)
- ✅ Set up chunked audio processing with 3-second chunks and 1-second overlap
- ✅ Prerequisite checking system (`setup` command)
- ✅ Model installation management (`install-model` command)
- ✅ Pre-flight checks in start command (verify cmake and model installed)
- ✅ Implement continuous transcript output (no chunk separators)
- ✅ Support multiple languages and model sizes (tiny/base/small/medium/large)
- ✅ Add configurable duration with Ctrl+C support
- ✅ Wait for pending transcriptions before exit
- ✅ Suppress whisper.cpp verbose output for clean UX
- ✅ Show processing summary (duration, chunks, transcriptions)

**Known Limitations:**
- VAD not integrated into `start` command (available in `test-audio` only)
- Transcription latency: each chunk takes 1-2 seconds to process
- First chunk may take longer due to model loading (~2-3 seconds)

**Fallback: OpenAI Whisper API**
- ⏳ API flag added (`--api`) but not yet implemented
- ⏳ Will add if offline quality isn't satisfactory

## Phase 4: CLI Interface & Real-time Features
**Estimated Time: 6-8 hours**

- Create simple start/stop/pause commands
- Add real-time text output with live updating
- Implement session management (save/load transcription sessions)
- Add output format options (live console, saved text, JSON timestamps)
- Support configuration for API keys, language preferences, and sensitivity

## Phase 5: Advanced Features & Production
**Estimated Time: 16-20 hours**

- Add speaker detection for multi-speaker scenarios
- Implement confidence scoring with visual indicators
- Add command recognition for voice-controlled operation
- Create detailed logging and debugging options
- Add comprehensive test coverage with Vitest
- Optimize for low-latency real-time performance

## Technology Stack

- **Runtime**: Node.js with TypeScript
- **CLI Framework**: Commander.js for simple command structure
- **Audio Capture**: @picovoice/pvrecorder-node (cross-platform, actively maintained)
- **Speech Services**: nodejs-whisper (primary offline), OpenAI Whisper API (fallback)
- **Real-time Processing**: Event-driven architecture with EventEmitter
- **Testing**: Vitest for unit and integration tests
- **Build**: tsx for development, tsc for production builds

## Architecture Overview

### Real-time Chunked Processing Flow

```
[Microphone] → [Buffer] → [3s Chunk] → [Whisper] → [Console Output]
                  ↓           ↓
            Continuous    Sequential
            Recording     Processing
```

**Key Principles:**
- **Continuous Recording**: Microphone captures audio non-stop (Phase 2)
- **In-Memory Buffering**: Audio buffered in memory, never saved to disk
- **Chunk Creation**: Every 3 seconds, create a chunk with 1-second overlap
- **Sequential Processing**: Each chunk sent to Whisper for transcription (Phase 3)
- **Immediate Display**: Transcribed text appears in console as soon as processed
- **Discard After Processing**: Chunks are discarded after transcription (memory-efficient)

**Why Not True Streaming:**
Whisper (both offline and API) requires complete audio segments to transcribe. It cannot process audio token-by-token like some real-time STT models. Chunked processing provides the best balance between latency and accuracy.

## Speech-to-Text Strategy

### Primary: Offline nodejs-whisper
- **Package**: nodejs-whisper (v0.2.9, updated 4 months ago)
- **Adoption**: 11 dependents, most actively maintained
- **Benefits**: Privacy-first, no API costs, no internet dependency
- **Implementation**: Chunked processing for real-time simulation

### Fallback: OpenAI Whisper API
- **Cost**: $0.006 per minute
- **Benefits**: Higher accuracy (7.60% WER), faster processing
- **Free Credits**: $5 signup credit (~833 minutes for testing)
- **Use Case**: When offline quality is insufficient

### Quality Assessment Criteria
- Word Error Rate (WER) threshold
- Processing latency requirements
- User satisfaction feedback
- Context-specific accuracy (technical terms, accents, etc.)

## Implementation Details

### 1. Configuration Management
- **Non-secret settings**: JSON config file at `~/.speechtotext-config.json`
- **API keys**: `.env` file for sensitive data
- **CLI overrides**: Command-line arguments override config file settings
- **Default config**:
  ```json
  {
    "language": "en",
    "modelSize": "base",
    "outputFormat": "text",
    "audioQuality": "16000",
    "qualityThreshold": 0.8,
    "microphoneDevice": "default"
  }
  ```

### 2. Error Handling Strategy
- **Microphone failures**: Show clear error message and exit
- **Model download failures**: Show error message and exit (no API fallback initially)
- **Chunk processing failures**: Continue transcribing, log error for that chunk
- **Error verbosity**: Simple user-friendly messages for POC

### 3. Performance Optimization (Single-User POC)
- **Memory target**: Under 200MB total usage
- **Buffer strategy**: Process and discard chunks (5-10 seconds max in memory)
- **Model management**: Load "base" model once at startup, keep in memory
- **Processing**: Sequential chunk processing (3 seconds with 1 second overlap)
- **Threading**: Single thread for audio processing

### 4. User Experience
- **Installation**: `pnpm install` in cloned repo
- **Execution**: `pnpm start` command
- **Interface**: Simple console output showing "Recording..." + live transcribed text
- **Feedback**: Show confidence score summary when recording stops (Ctrl+C)

### 5. Quality Metrics Implementation
- **Assessment trigger**: Summary displayed after each session ends
- **Metrics tracked**: Words per minute transcribed, processing delay
- **API comparison**: Add `--api` command-line flag later for API mode
- **Data storage**: No saving or logging for POC

### 6. Deployment & Distribution (POC)
- **Platform support**: macOS only
- **Dependencies**: Bundle where possible, document system requirements
- **Distribution**: Git clone + pnpm install (no npm publishing)
- **Node version**: Use `.nvmrc` file + document in README
- **System requirements**: Document RAM, ffmpeg, and other dependencies

## Total Project Timeline
- **Total Estimated Time**: 46-62 hours
- **Realistic Timeline**: 1-2 weeks of focused development
- **Note**: Estimates assume moderate Node.js experience; first-time audio work may add 20-30% more time
