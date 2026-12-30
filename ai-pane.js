// In-page assistant pane ("Show in: In page"). The pane is an iframe of the
// extension's own sidepanel.html, so it shares the panel's site switching and
// isn't subject to Overleaf's CSP. It lives in this tab only.
(async () => {
  'use strict';

  const { SETTINGS_DEFAULTS, PANE_MIN_WIDTH, PAGE_MIN_WIDTH } = await import(
    chrome.runtime.getURL('config.js')
  );

  const OPEN_CLASS = 'olf-ai-open';
  const RESIZING_CLASS = 'olf-ai-resizing';
  const root = document.documentElement;

  const settings = await chrome.storage.local.get(SETTINGS_DEFAULTS);
  let pane = null; // built on first open; hidden, not removed, so chats survive
  let building = null;

  const isOpen = () => root.classList.contains(OPEN_CLASS);

  const clampWidth = (w) =>
    Math.round(Math.min(Math.max(w, PANE_MIN_WIDTH), Math.max(PANE_MIN_WIDTH, innerWidth - PAGE_MIN_WIDTH)));

  function applyLayout() {
    root.dataset.olfSide = settings.side;
    root.style.setProperty('--olf-ai-width', `${clampWidth(settings.paneWidth)}px`);
  }

  // Overleaf re-lays out its panels and PDF on window resize.
  const rerender = () => requestAnimationFrame(() => window.dispatchEvent(new Event('resize')));

  async function build() {
    // Header stripping is per tab (framing.js): add this tab before loading.
    await chrome.runtime.sendMessage({ type: 'allow-framing' });
    const grip = document.createElement('div');
    grip.className = 'olf-ai-grip';
    grip.addEventListener('pointerdown', startResize);
    const frame = document.createElement('iframe');
    frame.src = chrome.runtime.getURL('sidepanel.html');
    frame.allow = 'clipboard-read; clipboard-write; microphone';
    pane = document.createElement('div');
    pane.id = 'olf-ai';
    pane.append(grip, frame);
    // A child of <html>, not <body>: see ai-pane.css.
    root.append(pane);
  }

  async function open() {
    if (!pane) await (building ??= build());
    applyLayout();
    root.classList.add(OPEN_CLASS);
    rerender();
  }

  function close() {
    root.classList.remove(OPEN_CLASS);
    rerender();
  }

  const toggle = async () => (isOpen() ? close() : open());

  // --- Drag the inner edge to resize --------------------------------------

  function startResize(e) {
    e.preventDefault();
    const grip = e.currentTarget;
    grip.setPointerCapture(e.pointerId);
    root.classList.add(RESIZING_CLASS); // stops the iframe swallowing the drag

    const move = (ev) => {
      settings.paneWidth = clampWidth(settings.side === 'right' ? innerWidth - ev.clientX : ev.clientX);
      applyLayout();
    };
    grip.addEventListener('pointermove', move);
    grip.addEventListener(
      'lostpointercapture',
      () => {
        grip.removeEventListener('pointermove', move);
        root.classList.remove(RESIZING_CLASS);
        chrome.storage.local.set({ paneWidth: settings.paneWidth });
        rerender();
      },
      { once: true },
    );
  }

  window.addEventListener('resize', () => isOpen() && applyLayout());

  // --- Settings and messages ---------------------------------------------

  chrome.storage.onChanged.addListener((changes, area) => {
    if (area !== 'local') return;
    for (const [key, { newValue }] of Object.entries(changes)) {
      if (key in SETTINGS_DEFAULTS) settings[key] = newValue ?? SETTINGS_DEFAULTS[key];
    }
    if (!isOpen()) return;
    if (settings.mode !== 'page') close();
    else if ('side' in changes || 'paneWidth' in changes) (applyLayout(), rerender());
  });

  chrome.runtime.onMessage.addListener((msg, _sender, sendResponse) => {
    if (msg?.type === 'get-pane-state') {
      sendResponse({ open: isOpen() });
    } else if (msg?.type === 'toggle-ai-pane' && settings.mode === 'page') {
      toggle().then(() => sendResponse({ open: isOpen() }));
      return true; // respond asynchronously
    }
  });

  // Lets the background worker enable the side panel for this tab (panel mode).
  chrome.runtime.sendMessage({ type: 'overleaf-ready' }).catch(() => {});
})();
