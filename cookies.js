// "Keep ChatGPT & Claude signed in" for the in-page pane.
//
// Inside overleaf.com, the AI site is a third-party frame, so the browser
// withholds its SameSite=Lax/Strict cookies. ChatGPT's sign-in cookies
// (NextAuth: __Secure-next-auth.session-token, csrf token...) are all Lax,
// so it shows as signed out. While the setting is on, this re-saves those
// cookies as SameSite=None, and does so again whenever the site refreshes
// them. Turning it off puts back each cookie's original SameSite value.
//
// Trade-off, shown in the popup: while on, these sites' cookies are also sent
// with cross-site requests from other pages (weaker CSRF protection).
// Framing stays blocked elsewhere (framing.js), so it isn't a clickjacking risk.
import { PROVIDERS } from './config.js';

const DOMAINS = PROVIDERS.map((p) => p.cookieDomain).filter(Boolean);
const RECORD_KEY = 'relaxedCookies'; // { cookieKey: original sameSite }

const keyOf = (c) => `${c.storeId}|${c.domain}|${c.path}|${c.name}`;
const isOurs = (c) => DOMAINS.some((d) => c.domain === d || c.domain === `.${d}`);

// SameSite=None requires Secure. Partitioned (CHIPS) cookies already work in
// frames, so they're left alone.
export const isRelaxable = (c) =>
  isOurs(c) && c.secure && !c.partitionKey && c.sameSite !== 'no_restriction';

function resave(c, sameSite) {
  const details = {
    url: `https://${c.domain.replace(/^\./, '')}${c.path}`,
    name: c.name,
    value: c.value,
    path: c.path,
    secure: c.secure,
    httpOnly: c.httpOnly,
    sameSite,
    storeId: c.storeId,
  };
  if (!c.hostOnly) details.domain = c.domain; // host-only (e.g. __Host-) stay host-only
  if (!c.session) details.expirationDate = c.expirationDate;
  return chrome.cookies.set(details);
}

async function allOurCookies() {
  const lists = await Promise.all(DOMAINS.map((domain) => chrome.cookies.getAll({ domain })));
  return lists.flat().filter(isOurs);
}

async function relax(cookies) {
  const todo = cookies.filter(isRelaxable);
  if (!todo.length) return;
  const { [RECORD_KEY]: records = {} } = await chrome.storage.local.get(RECORD_KEY);
  for (const c of todo) records[keyOf(c)] ??= c.sameSite;
  // Record originals before changing anything, so they can't be lost.
  await chrome.storage.local.set({ [RECORD_KEY]: records });
  await Promise.all(todo.map((c) => resave(c, 'no_restriction')));
}

async function restore() {
  const { [RECORD_KEY]: records } = await chrome.storage.local.get(RECORD_KEY);
  if (!records) return;
  const cookies = await allOurCookies();
  await Promise.all(
    cookies
      .filter((c) => c.sameSite === 'no_restriction' && records[keyOf(c)])
      .map((c) => resave(c, records[keyOf(c)])),
  );
  await chrome.storage.local.remove(RECORD_KEY);
}

// One operation at a time, so the record of originals stays consistent.
let queue = Promise.resolve();
const serial = (fn) => (queue = queue.then(fn).catch(console.error));

export const relaxAll = () => serial(async () => relax(await allOurCookies()));
export const relaxCookie = (cookie) => serial(() => relax([cookie]));
export const restoreAll = () => serial(restore);
