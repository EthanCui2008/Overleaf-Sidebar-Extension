import { PROVIDERS, getSettings, providerById, isOverleafProject, openPanelOnTab } from './config.js';

const $ = (id) => document.getElementById(id);

const settings = await getSettings();
const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
const onOverleaf = isOverleafProject(tab?.url);
let paneOpen = false;

function save(patch) {
  Object.assign(settings, patch);
  chrome.storage.local.set(patch);
  render();
}

// --- Segmented controls: <div class="seg" data-key="settingName"> ----------

const CHOICES = {
  provider: PROVIDERS.map((p) => [p.id, p.label]),
  mode: [['panel', 'Side panel'], ['page', 'In page']],
  side: [['left', 'Left'], ['right', 'Right']],
};

for (const seg of document.querySelectorAll('.seg')) {
  const key = seg.dataset.key;
  for (const [value, label] of CHOICES[key]) {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.role = 'radio';
    btn.dataset.value = value;
    btn.textContent = label;
    btn.addEventListener('click', () => save({ [key]: value }));
    seg.append(btn);
  }
}

$('keep-signed-in').addEventListener('change', (e) => save({ keepSignedIn: e.target.checked }));

function render() {
  for (const seg of document.querySelectorAll('.seg')) {
    for (const btn of seg.children) {
      btn.setAttribute('aria-checked', String(btn.dataset.value === settings[seg.dataset.key]));
    }
  }
  $('open-site').href = providerById(settings.provider).url;
  $('page-options').hidden = settings.mode !== 'page';
  $('keep-signed-in').checked = settings.keepSignedIn;
  const inPage = settings.mode === 'page';
  $('assistant').firstElementChild.textContent = inPage ? (paneOpen ? 'Hide assistant' : 'Show assistant') : 'Open side panel';
  $('assistant').setAttribute('aria-pressed', String(inPage && paneOpen));
}

// --- Controls for the current Overleaf tab -------------------------------

$('overleaf-controls').hidden = !onOverleaf;
$('not-overleaf').hidden = onOverleaf;

// The content scripts may not be loaded yet (e.g. right after installing).
const ask = (type) => chrome.tabs.sendMessage(tab.id, { type }).catch(() => null);

if (onOverleaf) {
  $('assistant').addEventListener('click', () => {
    if (settings.mode === 'panel') {
      // Synchronous: open() needs the click's user gesture.
      openPanelOnTab(tab.id).then(() => window.close(), console.error);
    } else {
      ask('toggle-ai-pane').then(() => window.close());
    }
  });

  const pdfBtn = $('pdf-only');
  const renderPdf = (state) => pdfBtn.setAttribute('aria-pressed', String(!!state?.active));
  pdfBtn.addEventListener('click', async () => renderPdf(await ask('toggle-pdf-only')));

  const [pdfState, paneState] = await Promise.all([ask('get-pdf-state'), ask('get-pane-state')]);
  renderPdf(pdfState);
  paneOpen = !!paneState?.open;
}

render();
