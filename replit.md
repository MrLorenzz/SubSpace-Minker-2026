# SubSpace Minker v1.5

## Overview

SubSpace Minker v1.5 is a browser extension designed for language learners who consume content with subtitles. It detects and highlights unknown words in subtitles rendered by ASB Player (on YouTube, Jellyfin, and other platforms), allowing users to build vocabulary by marking words as "known" or "ignored". The extension supports multiple languages (English and Italian) with separate word databases for each.

Key capabilities:
- Real-time detection of words in ASB Player subtitles
- Visual highlighting of unknown words (red underline)
- Context menu for marking words as known/ignored
- Multi-language support with language-specific word storage
- Web mode for full-page text scanning
- Offline functionality with localStorage persistence

## User Preferences

Preferred communication style: Simple, everyday language.

## System Architecture

### Extension Architecture (Manifest V3)

The extension follows Chrome's Manifest V3 architecture with clear separation of concerns:

| Component | File | Purpose |
|-----------|------|---------|
| Service Worker | `background.js` | Handles extension lifecycle events and message passing between components |
| Content Script | `content.js` | DOM manipulation, subtitle detection, word highlighting, context menu functionality |
| Popup UI | `popup.html`, `popup.js`, `popup.css` | Extension popup interface for settings and word management |
| Storage Layer | `storage.js` | Abstraction layer for word storage by language |

### Content Script Design

**Problem**: Need to detect dynamically loaded subtitles from ASB Player without affecting page performance.

**Solution**: Uses `MutationObserver` pattern to watch for DOM changes and process new subtitle elements as they appear.

**Key Features**:
- `SubSpaceMinker` class manages all content script functionality
- Dual mode operation: "Pop Corn Mode" for subtitles, "Inmersion Web" for full page text
- Shift+hover functionality for word interaction
- Custom context menu for word actions (Known/Ignored)
- `WeakSet` used to track processed elements and prevent reprocessing

### Storage Architecture

**Problem**: Need to store words separately by language while maintaining sync between popup and content script.

**Solution**: Dual storage approach using both Chrome Extension Storage API and localStorage.

**Design**:
- Chrome Storage (`chrome.storage.local`) for persistent cross-context storage
- localStorage for synchronous access in content scripts
- `syncToLocalStorage()` method keeps both storage mechanisms in sync

**Storage Keys Structure**:
```
subspace_known_words_english
subspace_known_words_italian
subspace_ignored_words_english
subspace_ignored_words_italian
subspace_current_language
subspace_extension_enabled
subspace_web_mode_enabled
```

### UI/UX Design

**Theme**: Dark space aesthetic with the following color palette:
- Background: `#030112` (primary), `#1a1625` (secondary)
- Accents: `#697499` (blue), `#f8c80e` (yellow), `#d1f5f0` (mint), `#ef7809` (orange)
- Danger: `#b22222` (unknown word highlighting)

**Popup Features**:
- Toggle switches for Pop Corn Mode and Web Mode
- Language selection with flag icons (color = active, B&W = inactive)
- Tabbed word lists by language
- Individual word deletion and "Delete All" functionality

### Message Passing

Extension components communicate via Chrome's message passing:
- Content script → Background → Popup for word updates
- Storage change listeners for cross-component synchronization

## External Dependencies

### Browser APIs
- **Chrome Extension APIs**: `chrome.storage.local`, `chrome.runtime`, `chrome.action`
- **Permissions Required**: `storage`, `contextMenus`, `activeTab`
- **Host Permissions**: All HTTP/HTTPS sites for subtitle detection

### Target Integration
- **ASB Player**: The extension specifically targets subtitles rendered by ASB Player extension, which converts SRT files to DOM elements on video platforms

### Assets Required
The extension expects these image assets in the `assets/` and `icons/` directories:
- Banner images: `banner-top.png`, `banner-bottom.png`
- Mode icons: `popcorn-icon.png`, `web-icon.png`
- Flag icons: `flag-en.png`, `flag-it.png` (color and B&W versions)
- Extension icons: `icon16.png`, `icon48.png`, `icon128.png`

### No External Services
- No internet connection required
- No external APIs or databases
- All data stored locally in browser storage