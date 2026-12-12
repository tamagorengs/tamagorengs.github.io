const contents = document.querySelector('details.article-toc');
if (contents) {
  const desktop = window.matchMedia('(min-width: 761px)');
  const sidebar = window.matchMedia('(min-width: 78rem)');
  const sections = Array.from(contents.querySelectorAll('.toc-link'), link => ({
    link, heading: document.getElementById(decodeURIComponent(link.hash.slice(1)))
  })).filter(section => section.heading);
  let current;
  function highlightSection() {
    if (!sidebar.matches || !contents.open || !sections.length) return;
    let next = sections[0].link;
    for (const { link, heading } of sections) {
      if (heading.getBoundingClientRect().top > 64) break;
      next = link;
    }
    if (current === next) return;
    current?.removeAttribute('aria-current');
    current = next;
    current.setAttribute('aria-current', 'location');
    const panel = contents.getBoundingClientRect();
    const item = current.getBoundingClientRect();
    if (item.top < panel.top || item.bottom > panel.bottom) {
      contents.scrollTop += item.top - panel.top - panel.height / 3;
    }
  }
  function setLayout() {
    contents.open = desktop.matches;
    highlightSection();
  }
  setLayout();
  desktop.addEventListener('change', setLayout);
  sidebar.addEventListener('change', setLayout);
  contents.addEventListener('toggle', highlightSection);
  window.addEventListener('scroll', highlightSection, { passive: true });
  window.addEventListener('load', highlightSection);
}

document.querySelectorAll('figure.highlight').forEach((figure) => {
  const code = figure.querySelector('.code pre');
  if (!code) return;

  addCodeToolbar(figure, code);
  figure.tabIndex = 0;
  figure.setAttribute('aria-label', `Code block, scroll horizontally if needed`);
});

function addCodeToolbar(figure, code, viewer) {
  const language = Array.from(figure.classList).find((name) => name !== 'highlight') || 'text';
  const toolbar = document.createElement('div');
  toolbar.className = 'code-toolbar';

  const label = document.createElement('span');
  label.textContent = language;
  const button = document.createElement('button');
  button.type = 'button';
  button.className = 'copy-code';
  button.setAttribute('aria-label', `Copy ${language} code`);
  button.textContent = 'Copy';
  const status = document.createElement('span');
  status.className = 'visually-hidden';
  status.setAttribute('role', 'status');
  let resetTimer;

  button.addEventListener('click', async () => {
    try {
      const lines = Array.from(code.querySelectorAll('.line'), (line) => line.textContent);
      await navigator.clipboard.writeText(lines.length ? lines.join('\n') : code.textContent);
      button.textContent = 'Copied';
      status.textContent = 'Code copied';
    } catch {
      button.textContent = 'Copy failed';
      status.textContent = 'Could not copy code';
    }
    clearTimeout(resetTimer);
    resetTimer = setTimeout(() => {
      button.textContent = 'Copy';
      status.textContent = '';
    }, 2000);
  });

  const expand = document.createElement('button');
  expand.type = 'button';
  expand.className = 'expand-code';
  expand.textContent = viewer ? 'Close' : 'Expand';
  if (!viewer) expand.setAttribute('aria-haspopup', 'dialog');
  expand.addEventListener('click', () => {
    if (viewer) {
      viewer.close();
      return;
    }
    const dialog = document.createElement('dialog');
    dialog.className = 'code-viewer';
    dialog.setAttribute('aria-label', 'Expanded code');
    const large = document.createElement('figure');
    large.className = figure.className;
    const table = figure.querySelector('table').cloneNode(true);
    table.tabIndex = 0;
    large.append(table);
    addCodeToolbar(large, large.querySelector('.code pre'), dialog);
    dialog.append(large);
    document.body.append(dialog);
    dialog.addEventListener('close', () => dialog.remove(), { once: true });
    dialog.showModal();
  });
  toolbar.append(label, expand, button, status);
  figure.prepend(toolbar);
}

const imageLinks = [];
document.querySelectorAll('.article-content img, .post-cover img').forEach((image) => {
  let link = image.closest('a');
  if (link && link.href !== image.src) return;
  if (!link) {
    link = document.createElement('a');
    link.href = image.src;
    link.setAttribute('aria-label', `Open original image: ${image.alt || 'image'}`);
    image.before(link);
    link.append(image);
  }
  imageLinks.push({ image, link });
});

if (imageLinks.length && typeof HTMLDialogElement !== 'undefined' && HTMLDialogElement.prototype.showModal) {
  const dialog = document.createElement('dialog');
  dialog.className = 'image-viewer';
  dialog.setAttribute('aria-label', 'Image viewer');

  const controls = document.createElement('div');
  controls.className = 'image-viewer-controls';
  const original = document.createElement('a');
  original.textContent = 'Open original';
  const close = document.createElement('button');
  close.type = 'button';
  close.textContent = 'Close';
  const enlarged = document.createElement('img');
  const zoom = document.createElement('button');
  zoom.type = 'button';
  const viewport = document.createElement('div');
  viewport.className = 'image-viewport';
  viewport.tabIndex = 0;
  viewport.append(enlarged);
  function setZoom(active) {
    const width = Math.max(enlarged.naturalWidth, enlarged.clientWidth * 2);
    enlarged.style.width = active ? width + 'px' : '';
    viewport.classList.toggle('zoomed', active);
    zoom.textContent = active ? 'Fit' : 'Zoom in';
    viewport.scrollTo(0, 0);
  }
  zoom.addEventListener('click', () => setZoom(!viewport.classList.contains('zoomed')));
  enlarged.addEventListener('click', () => zoom.click());
  controls.append(original, zoom, close);
  dialog.append(controls, viewport);
  document.body.append(dialog);

  let previousFocus;
  close.addEventListener('click', () => dialog.close());
  dialog.addEventListener('close', () => {
    if (previousFocus) previousFocus.focus();
  });
  imageLinks.forEach(({ image, link }) => {
    link.addEventListener('click', (event) => {
      if (event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
      event.preventDefault();
      previousFocus = link;
      enlarged.src = link.href;
      enlarged.alt = image.alt;
      original.href = link.href;
      dialog.showModal();
      setZoom(false);
      close.focus();
    });
  });
}
