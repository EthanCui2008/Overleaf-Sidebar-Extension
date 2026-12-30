import { getSettings, isOverleafProject, OVERLEAF_PROJECT_PATTERN } from './config.js';
import { resetFraming, allowFramingInTab, forgetTab } from './framing.js';
import { isRelaxable, relaxAll, relaxCookie, restoreAll } from './cookies.js';

// --- Side panel: enabled per Overleaf tab, and only in panel mode ---------
// It's never enabled globally, so it never shows on other tabs. Keeping it
// pre-enabled lets the hotkey call open() synchronously (see below).

const syncPanel = (tabId, mode) =>
  chrome.sidePanel.setOptions({ tabId, path: 'sidepanel.html', enabled: mode === 'panel' });

async function syncAllPanels(mode) {
  const tabs = await chrome.tabs.query({ url: OVERLEAF_PROJECT_PATTERN });
  await Promise.all(tabs.map((t) => syncPanel(t.id, mode)));
}

// --- Cookies: relaxed only while page mode + "Keep signed in" are on -------

const wantsRelaxedCookies = (s) => s.mode === 'page' && s.keepSignedIn;
const syncCookies = (s) => (wantsRelaxedCookies(s) ? relaxAll() : restoreAll());

// --- Lifecycle -------------------------------------------------------------

chrome.runtime.onInstalled.addListener(async () => {
  await resetFraming();
  // Both persist across updates, so reset them explicitly.
  await chrome.sidePanel.setOptions({ enabled: false });
  await chrome.sidePanel.setPanelBehavior({ openPanelOnActionClick: false });
  const s = await getSettings();
  await syncAllPanels(s.mode);
  await syncCookies(s);
});

chrome.runtime.onStartup.addListener(async () => {
  await resetFraming();
  await syncCookies(await getSettings());
});

chrome.storage.onChanged.addListener(async (changes, area) => {
  if (area !== 'local' || !('mode' in changes || 'keepSignedIn' in changes)) return;
  const s = await getSettings();
  if ('mode' in changes) await syncAllPanels(s.mode);
  await syncCookies(s);
});

// The sites refresh their cookies as Lax again; re-relax them while on.
chrome.cookies.onChanged.addListener(async ({ removed, cookie }) => {
  if (removed || !isRelaxable(cookie)) return;
  if (wantsRelaxedCookies(await getSettings())) relaxCookie(cookie);
});

// --- Tabs ------------------------------------------------------------------

chrome.runtime.onMessage.addListener((msg, sender, sendResponse) => {
  const tabId = sender.tab?.id;
  if (tabId == null) return;
  if (msg?.type === 'overleaf-ready') {
    getSettings().then((s) => syncPanel(tabId, s.mode));
  } else if (msg?.type === 'allow-framing') {
    allowFramingInTab(tabId).then(() => sendResponse(true));
    return true; // respond asynchronously
  }
});

// A tab that leaves Overleaf (or closes) loses its panel and framing rights.
chrome.tabs.onUpdated.addListener((tabId, info, tab) => {
  if (info.status !== 'loading' || isOverleafProject(tab.url)) return;
  chrome.sidePanel.setOptions({ tabId, enabled: false }).catch(() => {});
  forgetTab(tabId);
});
chrome.tabs.onRemoved.addListener((tabId) => forgetTab(tabId));

// --- Hotkeys ---------------------------------------------------------------

chrome.commands.onCommand.addListener((command, tab) => {
  if (!tab?.id || !isOverleafProject(tab.url)) return;
  if (command === 'toggle-assistant') {
    // open() must run synchronously to count as a user gesture, so there's no
    // time to read the mode. It succeeds where the panel is enabled (panel
    // mode) and fails harmlessly in page mode, where the content script
    // toggles its pane instead (and ignores this message in panel mode).
    chrome.sidePanel.open({ tabId: tab.id }).catch(() => {});
    chrome.tabs.sendMessage(tab.id, { type: 'toggle-ai-pane' }).catch(() => {});
  } else if (command === 'toggle-pdf-only') {
    chrome.tabs.sendMessage(tab.id, { type: 'toggle-pdf-only' }).catch(() => {});
  }
});
