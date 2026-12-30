# Overleaf Focus

![Manifest V3](https://img.shields.io/badge/Manifest-V3-47A141?style=flat-square)
![Edge & Chrome](https://img.shields.io/badge/Browser-Edge%20%7C%20Chrome-2563eb?style=flat-square)
![License: MIT](https://img.shields.io/badge/License-MIT-yellow?style=flat-square)

A zero-build Manifest V3 extension for Microsoft Edge and Google Chrome:

- **PDF-only mode** on `overleaf.com/project/*`: hides everything except Overleaf's header and the PDF pane while keeping its toolbar (recompile, zoom) and SyncTeX working.
- **Side-by-side AI assistant**: Gemini, Claude, or ChatGPT signed in with your existing browser accounts—shown either in the browser's Side Panel or as a resizable pane inside the Overleaf page. Both are scoped per Overleaf tab: switch tabs and it hides, come back and it returns.

---

## Install

### Microsoft Edge
1. Open `edge://extensions` and enable **Developer mode**.
2. Click **Load unpacked** and select this repository folder.
3. Sign in to `gemini.google.com`, `claude.ai`, and `chatgpt.com` in normal tabs once (sign-in flows don't work inside an embedded frame).

### Google Chrome
1. Open `chrome://extensions` and enable **Developer mode**.
2. Click **Load unpacked** and select this repository folder.
3. Sign in to `gemini.google.com`, `claude.ai`, and `chatgpt.com` in normal tabs once.

After editing any files, click **Reload** on the extension card and refresh your Overleaf tab.

---

## Usage

Click the **Overleaf Focus** toolbar icon to open the popup:

- **Assistant:** Switch between **Gemini**, **Claude**, and **ChatGPT** (open panes switch immediately). Use **Open in a tab ↗** as a fallback if a site won't load embedded.
- **Show in:**
  - **Side panel:** Uses the browser's built-in side panel (Edge/Chrome draws its title bar and controls which side it docks on).
  - **In page:** Renders a pane directly inside Overleaf with no extra browser chrome. Choose **Left** or **Right** and drag its inner edge to resize.
  - **Keep ChatGPT & Claude signed in** *(in-page mode only)*: See [security note below](#why-keep-signed-in-exists).

### Keyboard Shortcuts

| Action | Default Shortcut |
| --- | --- |
| Toggle Overleaf PDF-only mode | `Alt+P` (`Esc` also exits) |
| Toggle assistant (side panel or in-page pane) | `Alt+Shift+P` |

Rebind shortcuts at `edge://extensions/shortcuts` or `chrome://extensions/shortcuts`.

---

## Why "Keep signed in" exists

Inside `overleaf.com`, the embedded AI site is a third-party frame, so the browser withholds its `SameSite=Lax` cookies. ChatGPT's sign-in cookies (NextAuth) are all `Lax`, so it appears signed out in-page.

When **Keep ChatGPT & Claude signed in** is enabled, `cookies.js` re-saves `chatgpt.com` and `claude.ai` cookies as `SameSite=None`, re-applies that when the sites refresh them, and restores the original values when the setting (or in-page mode) is turned off.

- **Trade-off:** While enabled, other sites' requests to ChatGPT/Claude also carry your cookies (weaker CSRF protection). Framing remains blocked everywhere except the extension panel and your Overleaf tabs.
- **Gemini:** Not affected—Google's account-wide cookies are never touched.
- **Uninstalling:** Turn the setting off before removing the extension to restore cookies immediately; otherwise they reset naturally when the sites next refresh them. Edge/Chrome must allow third-party cookies (the default).

---

## Project Structure

| File | Role |
| --- | --- |
| `manifest.json` | MV3 permissions, icons, content scripts, and keyboard commands |
| `config.js` | AI providers, settings & defaults, Overleaf URL matcher, per-tab panel opener |
| `background.js` | Service worker: side panel enablement, cookie sync, hotkeys, tab cleanup |
| `framing.js` | Scoped `declarativeNetRequest` header rules allowing AI sites to be framed |
| `cookies.js` | "Keep signed in": relaxes and restores `SameSite` cookies |
| `popup.html` / `popup.js` / `popup.css` | Toolbar popup UI |
| `sidepanel.html` / `sidepanel.js` | Hosts the active AI site with one kept-alive frame per provider |
| `ai-pane.js` / `ai-pane.css` | Resizable in-page pane on Overleaf |
| `pdf-only.js` / `pdf-only.css` | PDF-only focus mode on Overleaf |
| `icons/` | 16px, 48px, and 128px extension icons |

---

## Maintenance & Customization

- **Overleaf changed its markup and PDF-only broke?** Update the selectors at the top of `pdf-only.js`. Everything else hooks onto the `data-olf-pdf` and `data-olf-header` attributes it adds.
- **In-page layout:** The pane is mounted under `<html>`, outside `<body>`. `<body>` is narrowed and transformed so Overleaf's fixed-position UI lays out cleanly beside the pane (see comments in `ai-pane.css`).
- **Adding an AI site:** Add it to `config.js` and add its origin to `host_permissions` in `manifest.json`. Give it a `cookieDomain` only if it needs "Keep signed in".
- **Self-hosted Overleaf:** Update `content_scripts.matches`, `web_accessible_resources.matches`, `host_permissions`, and `OVERLEAF_PROJECT_PATTERN` / `isOverleafProject` in `config.js`.

---

## License

[MIT](LICENSE)
