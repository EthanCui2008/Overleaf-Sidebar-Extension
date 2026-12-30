(() => {
  'use strict';

  // --- Overleaf DOM hooks -------------------------------------------------
  // If Overleaf changes its markup, these selectors are what to update.
  // The pane is the container holding the PDF toolbar (recompile, zoom) and
  // the viewer, so those controls stay usable in PDF-only mode. The header is
  // Overleaf's top bar (menu, share, history...), kept visible above the PDF.
  const PDF_VIEWER_SELECTOR = '.pdf-viewer, .pdfjs-viewer';
  const PDF_PANE_SELECTOR = '.pdf';
  const HEADER_SELECTOR = '.ide-redesign-toolbar, .toolbar-header, header.toolbar';

  const ACTIVE_CLASS = 'olf-pdf-only';
  const PANE_ATTR = 'data-olf-pdf';
  const HEADER_ATTR = 'data-olf-header';
  const TOP_VAR = '--olf-top'; // where the pinned pane starts (header bottom)

  let pane = null;
  let header = null;
  let observer = null;

  const isActive = () => document.documentElement.classList.contains(ACTIVE_CLASS);

  function findPane() {
    const viewer = document.querySelector(PDF_VIEWER_SELECTOR);
    return viewer ? viewer.closest(PDF_PANE_SELECTOR) ?? viewer : null;
  }

  // Move a marker attribute from one element to another and return the new
  // one. The CSS keys off these attributes, not Overleaf's class names, and
  // nothing is removed from the DOM, so recompile, SyncTeX and zoom keep working.
  function retag(current, next, attr) {
    if (next !== current) {
      current?.removeAttribute(attr);
      next?.setAttribute(attr, '');
    }
    return next;
  }

  function tagAll() {
    pane = retag(pane, findPane(), PANE_ATTR);
    header = retag(header, document.querySelector(HEADER_SELECTOR), HEADER_ATTR);
    const top = header ? Math.max(0, header.getBoundingClientRect().bottom) : 0;
    document.documentElement.style.setProperty(TOP_VAR, `${top}px`);
  }

  // Overleaf's PDF.js viewer re-renders at the new size on window resize.
  function rerender() {
    requestAnimationFrame(() => window.dispatchEvent(new Event('resize')));
  }

  function enable() {
    tagAll();
    if (!pane) {
      toast('Open the PDF preview first');
      return;
    }
    document.documentElement.classList.add(ACTIVE_CLASS);
    // Overleaf re-mounts the PDF pane when you change layouts. Follow it, and
    // leave the mode if the PDF goes away, so you never get a blank page.
    observer = new MutationObserver(() => {
      if (pane?.isConnected && (!header || header.isConnected)) return;
      tagAll();
      if (!pane) disable();
    });
    observer.observe(document.body, { childList: true, subtree: true });
    rerender();
  }

  function disable() {
    observer?.disconnect();
    observer = null;
    document.documentElement.classList.remove(ACTIVE_CLASS);
    rerender();
  }

  const toggle = () => (isActive() ? disable() : enable());

  // --- The only UI on the page: a transient toast -------------------------
  const toastEl = document.createElement('div');
  toastEl.id = 'olf-toast';
  toastEl.setAttribute('role', 'status');
  document.body.append(toastEl);
  let toastTimer;

  function toast(text) {
    toastEl.textContent = text;
    toastEl.classList.add('olf-visible');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => toastEl.classList.remove('olf-visible'), 2000);
  }

  // --- Inputs --------------------------------------------------------------
  // Alt+P (rebindable at edge://extensions/shortcuts) arrives via the
  // background worker; the popup sends the same messages. Both get the
  // resulting state back.
  chrome.runtime.onMessage.addListener((msg, _sender, sendResponse) => {
    if (msg?.type === 'toggle-pdf-only') toggle();
    else if (msg?.type !== 'get-pdf-state') return;
    sendResponse({ active: isActive() });
  });

  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && isActive()) disable();
  });
})();
