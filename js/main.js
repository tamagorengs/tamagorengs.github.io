document.querySelectorAll('figure.highlight').forEach((figure) => {
  const code = figure.querySelector('.code pre');
  if (!code) return;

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

  toolbar.append(label, button, status);
  figure.prepend(toolbar);
  figure.tabIndex = 0;
  figure.setAttribute('aria-label', `${language} code block, scroll horizontally if needed`);
});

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
  controls.append(original, close);
  dialog.append(controls, enlarged);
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
      close.focus();
    });
  });
}
