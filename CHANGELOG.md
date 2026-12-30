# Changelog

All notable changes to **Overleaf Focus** are documented in this file.

## [0.1.0] - 2026-12-30

### Added
- **PDF-only mode** for `overleaf.com/project/*` (`Alt+P`, `Esc` to exit), preserving Overleaf's header, PDF toolbar (recompile, zoom), and SyncTeX.
- **Side-by-side AI assistant** supporting Gemini, Claude, and ChatGPT using existing browser sessions.
- **Two display modes**:
  - Browser Side Panel (`chrome.sidePanel`), scoped per Overleaf tab.
  - Resizable in-page pane (left or right) with no browser chrome.
- **Keep ChatGPT & Claude signed in** option for in-page mode via scoped `SameSite=None` cookie relaxation with automatic restore.
- Popup UI for switching providers, display mode, pane side, and quick-opening the provider in a regular tab.
- Extension icons and GitHub Actions packaging workflow.
