# OpenClaude

> A clean, Cyan-inverted (`青蓝反色`) open-source mobile companion app for **[cc-desk-tunnel](https://github.com/d0ngw/cc-desk-tunnel)** — bringing an editorial, native Claude mobile experience with power-user customization to your self-hosted Claude Code server.

<p align="center">
  <img src="./docs/screenshots/mobile-warm-chat.png" alt="OpenClaude Warm Paper + Amber Theme" width="280" />
  &nbsp;&nbsp;
  <img src="./docs/screenshots/mobile-dark-chat.png" alt="OpenClaude Abyssal Dark + Cyan Theme" width="280" />
</p>

<p align="center">
  <a href="https://github.com/uiwcvh-art/OpenClaude/releases/latest"><b>Download Android APK (GitHub Releases)</b></a>
</p>

## Why OpenClaude?

`cc-desk-tunnel` is a great self-hosted relay for Claude Code, and **OpenClaude** builds a dedicated, mobile-first native UI directly on top of its **Protocol v36** (`/api/login` + `WSS /api/ws`) with **zero server modification required**:

- **Familiar Editorial Mobile UX (Warm Paper & Cyan-Inverted)**:
  - Floating Material 3 Expressive layered canvas with **Warm Paper** (`暖纸柔光`) and **Glacial Cool** (`冰蓝清爽`) surface tones, Light/Dark modes, and 8 accent presets (5 Cool Cyan/Blue + 3 Warm Amber/Clay/Rose).
  - Silky micro-interactions: spring-press feedback, smooth slide-in history drawer, message fade-glide entrance, and ambient starburst breathing glow (toggleable in Settings).
  - Staggered top-left menu circle, grouped top-right action pill (with 1-tap Privacy Lock), editorial serif Markdown typography with syntax-styled code blocks & one-tap copy, and a 4-tab bottom navigation bar (`Chats`, `Projects`, `Code`, `Artifacts`).
  - Bottom-sheet **Model Selector** (Models + 5-step Effort `low → max` + 4 Permission Modes) and **Add-to-Chat** sheet (`Camera`, `Photos`, `Files`, `Engineering Mode`, `/compact`, Quick Prompts).
- **Privacy-First Protection**:
  - **Auto Privacy Curtain**: automatically hides conversation content when switching apps or browser tabs.
  - **Local 4-Digit PIN Lock**: optional on-device PIN lock (hashed locally, never uploaded) + 1-tap lock button in the top bar.
  - **Pre-Send PII & Secret Guard**: scans outgoing prompts 100% locally for API keys, private keys, JWTs, phone numbers, and ID numbers, offering one-tap redaction (`[REDACTED_*]`) before sending.
  - **Incognito Mode & Panic Wipe**: toggle ephemeral mode or wipe all local tokens, cookies, and preferences in one tap.
- **Zero-Invasive `cc-desk-tunnel` v0.3.30+ Integration**:
  - Speaks native **Protocol v36** (`web.auth`, chunked `session.history.part` reassembly, streaming `text.delta` / `thinking.delta`, `tool.requested` / `tool.result`, `web.activity` 60s keepalive, foreground auto-resubscribe).
  - Single-handed **Approval & `AskUserQuestion` Bottom Sheet** — approve/deny commands or answer interactive multi-choice prompts comfortably with one thumb.
  - Supports **Everyday Mode** (clean collapsed thinking/tool rows) and **Engineering Mode** (expanded tool inputs/outputs & project paths).
- **Power-User Customizations**:
  - Multi-server profiles stored securely (`expo-secure-store` on iOS/Android).
  - Serif vs. Sans-serif toggle, adjustable font scale (`0.9×–1.2×`), optional custom prompt prefix, editable quick prompts, and one-tap **Markdown Chat Export**.
  - Built-in **Offline Preview Mode** so you can explore the full UI immediately before connecting your server.

## Quick Start

### Prerequisites
- Node.js 20+ (tested on Node 24)
- A running `cc-desk-tunnel` v0.3.30+ server (optional — offline preview works out of the box)

### Run Locally (Web & Mobile via Expo)

```bash
cd app
npm install

# Web preview
npx expo start --web

# Mobile (Expo Go / Android Emulator / iOS Simulator)
npx expo start
```

### Build Android APK (EAS or Local Gradle)

```bash
cd app
# Option A: Expo EAS Cloud Build
npx eas-cli build --platform android --profile preview

# Option B: Local Android SDK prebuild
npx expo prebuild --platform android
cd android && ./gradlew assembleRelease
```

### Connect to Your `cc-desk-tunnel` Server

1. Open **Settings** (top-right `•••` or bottom-left of the sidebar drawer).
2. Enter your server HTTPS URL (e.g. `https://your-tunnel.example.com`), your access token, and optional 6-digit TOTP code.
3. Tap **连接并同步工作区 (Connect & Sync)** — your sessions, projects, online devices, and quota will sync immediately.

## Architecture

See [VISION_AND_ARCHITECTURE.md](./VISION_AND_ARCHITECTURE.md) for the full design specification and protocol mapping.

```text
OpenClaude/
├── VISION_AND_ARCHITECTURE.md   # Design & Protocol v36 architecture spec
├── docs/screenshots/            # Verified mobile-viewport screenshots
└── app/                         # Expo (React Native + TypeScript) client
    ├── App.tsx
    ├── src/
    │   ├── protocol/            # Contract-first cc-desk-tunnel v36 client & reducer
    │   ├── store/               # AppContext, secure storage, offline preview data
    │   ├── theme/               # Glacial Light / Abyssal Dark & 5 Cyan/Blue presets
    │   ├── components/          # TopBar, BottomNavBar, ComposerCard, Sheets, Drawer, Tabs
    │   └── screens/             # MainShell
    └── tests/
        └── protocol.test.mjs    # Unit & contract tests (node:test)
```

## Testing

```bash
cd app
npx tsc --noEmit
node --test tests/protocol.test.mjs
```

## Disclaimer

OpenClaude is an independent, non-commercial open-source client project for `cc-desk-tunnel`. It is not affiliated with, endorsed by, or sponsored by Anthropic. All visual assets and icons in this repository are original.

## License

[Apache-2.0](./LICENSE)
