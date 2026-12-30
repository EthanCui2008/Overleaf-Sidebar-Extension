// The panel is nothing but the chosen site. It's used both as the browser
// side panel and, framed by ai-pane.js, as the in-page pane. The site is
// picked in the popup, and the panel follows that choice live.
import { getSettings, providerById } from './config.js';

// One iframe per provider, created on first use and then kept alive, so
// switching providers doesn't throw away a conversation in progress.
const frames = new Map();

function show(id) {
  const provider = providerById(id);
  let active = frames.get(provider.id);
  if (!active) {
    active = document.createElement('iframe');
    active.src = provider.url;
    active.title = provider.label;
    active.allow = 'clipboard-read; clipboard-write; microphone';
    document.body.append(active);
    frames.set(provider.id, active);
  }
  for (const frame of frames.values()) frame.hidden = frame !== active;
}

chrome.storage.onChanged.addListener((changes, area) => {
  if (area === 'local' && 'provider' in changes) show(changes.provider.newValue);
});

show((await getSettings()).provider);
