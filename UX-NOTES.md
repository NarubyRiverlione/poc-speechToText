# UX Notes & Future Improvements

## Setup/Installation Flow

**Current Workflow:**
```bash
1. pnpm install
2. brew install cmake
3. pnpm start setup          # Check prerequisites
4. pnpm start install-model  # Download & compile model
5. pnpm start start          # Actually use it
```

**Issue:**
While technically correct, this multi-step process is complicated for users. The commands are separated for good architectural reasons (separation of concerns), but the UX could be streamlined.

**Potential Improvements to Consider:**

### Option 1: Guided Setup Wizard
```bash
pnpm start setup
# → Detects missing cmake
# → Asks: "Would you like to install cmake now? (requires sudo)"
# → Asks: "Would you like to install the base model now?"
# → Runs everything automatically
```

### Option 2: Auto-Install on First Run
```bash
pnpm start start
# → Detects model not installed
# → Shows: "First time setup: downloading base model..."
# → Proceeds automatically
```

### Option 3: Single Setup Command
```bash
pnpm start init
# → Checks prerequisites
# → Installs model if cmake available
# → Verifies everything is ready
```

### Option 4: Better Error Messages with Shortcuts
```bash
pnpm start start
# → Error: Model not installed
# → Suggestion: "Run: pnpm start install-model"
# → OR: Add flag "--auto-setup" to handle this automatically
```

## Trade-offs

**Current (Explicit) Approach:**
- ✅ Clear separation of concerns
- ✅ User has full control
- ✅ No surprises (no automatic downloads)
- ✅ Each command does one thing well
- ❌ More steps required
- ❌ Easy to forget steps
- ❌ Requires reading documentation

**Automatic Approach:**
- ✅ Simpler for users
- ✅ Faster to get started
- ✅ Works "out of the box"
- ❌ Less control
- ❌ Unexpected long waits (downloads)
- ❌ May hide important details

## Recommendation for POC
Keep current explicit approach for now, but consider streamlining for production:
- Document the workflow clearly in README
- Consider adding interactive prompts in future phases
- Maybe add a single `pnpm start init` convenience command that chains the steps

## Date
2025-10-11
