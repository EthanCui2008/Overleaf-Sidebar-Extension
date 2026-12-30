// Shared settings for the background worker, popup, side panel and (via a
// dynamic import) the in-page pane. pdf-only.js keeps its own selectors.

// The AI sites on offer. To add one, add an entry here AND its origin to
// "host_permissions" in manifest.json (header stripping and cookies need it).
//
// cookieDomain: whose cookies "Keep signed in" may re-save as SameSite=None
// (see cookies.js). Gemini has none on purpose: Google's sign-in cookies live
// on .google.com (your whole Google account), and the ones Google needs in
// embedded frames are already SameSite=None.
export const PROVIDERS = [
  { id: 'gemini', label: 'Gemini', url: 'https://gemini.google.com/app' },
  { id: 'claude', label: 'Claude', url: 'https://claude.ai/new', cookieDomain: 'claude.ai' },
  { id: 'chatgpt', label: 'ChatGPT', url: 'https://chatgpt.com/', cookieDomain: 'chatgpt.com' },
];

export const PROVIDER_HOSTS = PROVIDERS.map((p) => new URL(p.url).hostname);

export const providerById = (id) => PROVIDERS.find((p) => p.id === id) ?? PROVIDERS[0];

// Everything the user can set, with defaults. Stored as separate keys in
// chrome.storage.local, so listeners can react to just the keys they need.
export const SETTINGS_DEFAULTS = {
  provider: 'gemini',
  mode: 'panel', // 'panel' = browser side panel, 'page' = pane inside Overleaf
  side: 'right', // page mode only; the side panel's side is a browser setting
  paneWidth: 420, // page mode, px
  keepSignedIn: false, // page mode: relax ChatGPT/Claude cookies (cookies.js)
};

export const getSettings = () => chrome.storage.local.get(SETTINGS_DEFAULTS);

export const PANE_MIN_WIDTH = 280;
export const PAGE_MIN_WIDTH = 480; // room always left for Overleaf itself

// Must agree with content_scripts.matches in manifest.json.
export const OVERLEAF_PROJECT_PATTERN = 'https://www.overleaf.com/project/*';
export const isOverleafProject = (url) => /^https:\/\/www\.overleaf\.com\/project\//.test(url ?? '');

// Open the browser side panel on one tab only: it hides when you switch tabs
// and comes back when you return. Call this straight from a user gesture, and
// don't await setOptions first, or open() loses the gesture.
export function openPanelOnTab(tabId) {
  chrome.sidePanel.setOptions({ tabId, path: 'sidepanel.html', enabled: true });
  return chrome.sidePanel.open({ tabId });
}
