import { getMetadata } from '../../scripts/aem.js';
import { loadFragment } from '../fragment/fragment.js';

/**
 * loads and decorates the footer
 * @param {Element} block The footer block element
 */
export default async function decorate(block) {
  // load footer as fragment
  const footerMeta = getMetadata('footer');
  const footerPath = footerMeta ? new URL(footerMeta, window.location).pathname : '/footer';
  const fragment = await loadFragment(footerPath);
  if (!fragment) return;

  // decorate footer DOM
  block.textContent = '';
  const footer = document.createElement('div');
  while (fragment.firstElementChild) footer.append(fragment.firstElementChild);

  ['logos', 'links', 'legal'].forEach((c, i) => {
    footer.children[i]?.classList.add(`footer-${c}`);
  });

  footer.querySelectorAll('.footer-links ul').forEach((ul) => {
    if (ul.querySelector('.icon')) ul.classList.add('footer-social');
  });
  footer.querySelectorAll('.footer-social a').forEach((a) => {
    const icon = a.querySelector('.icon');
    const name = [...(icon?.classList || [])].find((c) => c.startsWith('icon-'))?.slice(5);
    const label = a.textContent.trim() || name || a.hostname;
    const hidden = document.createElement('span');
    hidden.className = 'visually-hidden';
    hidden.textContent = label;
    a.replaceChildren(...(icon ? [icon] : []), hidden);
  });
  footer.querySelectorAll('a[href^="http"]').forEach((a) => {
    if (new URL(a.href).origin !== window.location.origin) {
      a.target = '_blank';
      a.rel = 'noopener noreferrer';
    }
  });

  block.append(footer);
}
