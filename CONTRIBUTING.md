# Contributing to Overleaf Focus

This is a zero-build Manifest V3 extension—no Node, bundler, or transpiler required.

## Local Development

1. Clone the repository.
2. Open `edge://extensions` (Edge) or `chrome://extensions` (Chrome).
3. Enable **Developer mode**.
4. Click **Load unpacked** and select the repository root.
5. After editing files, click **Reload** on the extension card and refresh your Overleaf tab.

## Common Changes

- **Overleaf DOM changed and PDF-only broke:** Update the selectors at the top of `pdf-only.js`. Everything else hooks onto the `data-olf-pdf` and `data-olf-header` attributes it sets.
- **Add an AI provider:** Add an entry to `PROVIDERS` in `config.js` and add its origin to `host_permissions` in `manifest.json`. Only set `cookieDomain` if the provider requires `SameSite=None` relaxation in in-page mode.
- **Self-hosted Overleaf:** Update `content_scripts.matches`, `web_accessible_resources.matches`, and `host_permissions` in `manifest.json`, plus `OVERLEAF_PROJECT_PATTERN` / `isOverleafProject` in `config.js`.

## Pull Requests

Keep changes small, dependency-free, and tested in both **Side panel** and **In page** modes on a live Overleaf project before opening a PR.
