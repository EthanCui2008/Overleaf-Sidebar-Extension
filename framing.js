// The AI sites send X-Frame-Options / CSP frame-ancestors to refuse being
// framed. One session rule strips those headers, but only for sub-frames in:
//   - the side panel (TAB_ID_NONE: it isn't a tab), and
//   - Overleaf tabs where the in-page pane has been opened.
// Everywhere else these sites stay unframeable, so their clickjacking
// protection still works. Session rules are cleared on browser restart.
// Matching by tab (not by initiator) also covers navigations the site makes
// inside its own frame.
import { PROVIDER_HOSTS } from './config.js';

const RULE_ID = 1;
const NO_TAB = chrome.tabs.TAB_ID_NONE;

const rule = (tabIds) => ({
  id: RULE_ID,
  priority: 1,
  action: {
    type: 'modifyHeaders',
    responseHeaders: [
      { header: 'x-frame-options', operation: 'remove' },
      { header: 'content-security-policy', operation: 'remove' },
    ],
  },
  condition: { requestDomains: PROVIDER_HOSTS, resourceTypes: ['sub_frame'], tabIds },
});

// Read-modify-write of the rule's tab list, one update at a time.
let queue = Promise.resolve();

function update(change) {
  queue = queue
    .then(async () => {
      const [current] = await chrome.declarativeNetRequest.getSessionRules({ ruleIds: [RULE_ID] });
      const tabIds = new Set(current?.condition.tabIds ?? [NO_TAB]);
      if (change(tabIds) === false) return; // nothing changed
      await chrome.declarativeNetRequest.updateSessionRules({
        removeRuleIds: [RULE_ID],
        addRules: [rule([...tabIds])],
      });
    })
    .catch(console.error);
  return queue;
}

// Each change edits the tab set in place; returning false means "no change".

export const resetFraming = () =>
  update((ids) => {
    ids.clear();
    ids.add(NO_TAB);
  });

export const allowFramingInTab = (tabId) =>
  update((ids) => {
    if (ids.has(tabId)) return false;
    ids.add(tabId);
  });

export const forgetTab = (tabId) => update((ids) => ids.delete(tabId));
