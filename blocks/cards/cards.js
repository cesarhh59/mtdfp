import { createOptimizedPicture } from '../../scripts/aem.js';

function isExternal(a) {
  try {
    return new URL(a.href).origin !== window.location.origin;
  } catch {
    return false;
  }
}

export default function decorate(block) {
  const ul = document.createElement('ul');
  [...block.children].forEach((row) => {
    const li = document.createElement('li');
    while (row.firstElementChild) li.append(row.firstElementChild);
    [...li.children].forEach((div) => {
      const onlyPicture = div.querySelector('picture') && !div.textContent.trim();
      div.className = onlyPicture ? 'cards-card-image' : 'cards-card-body';
      if (!div.children.length && !div.textContent.trim()) div.remove();
    });
    if (li.children.length) ul.append(li);
  });

  ul.querySelectorAll('picture > img').forEach((img) => {
    if (new URL(img.src, window.location).origin !== window.location.origin) return;
    img.closest('picture').replaceWith(createOptimizedPicture(img.src, img.alt, false, [{ width: '750' }]));
  });

  ul.querySelectorAll('a[href]').forEach((a) => {
    if (!isExternal(a)) return;
    a.target = '_blank';
    a.rel = 'noopener noreferrer';
    if (!a.querySelector('picture, img')) {
      const hint = document.createElement('span');
      hint.className = 'visually-hidden';
      hint.textContent = ' (se abre en ventana nueva)';
      a.append(hint);
    } else if (!a.getAttribute('aria-label')) {
      const img = a.querySelector('img');
      if (img?.alt) a.setAttribute('aria-label', `${img.alt} (se abre en ventana nueva)`);
    }
  });

  // card titles get an arrow (internal) or external-link glyph
  if (!block.classList.contains('news')) {
    ul.querySelectorAll('.cards-card-body').forEach((body) => {
      const title = body.querySelector('a[href]');
      if (title) title.classList.add('cards-link', isExternal(title) ? 'external' : 'internal');
    });
  }

  block.replaceChildren(ul);
}
