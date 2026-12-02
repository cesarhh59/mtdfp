import { getMetadata } from '../../scripts/aem.js';
import { loadFragment } from '../fragment/fragment.js';

const isDesktop = window.matchMedia('(width >= 1200px)');

function closeDropdowns(scope, except) {
  scope.querySelectorAll('.nav-drop > button[aria-expanded="true"]').forEach((button) => {
    if (button !== except) button.setAttribute('aria-expanded', 'false');
  });
}

function toggleMenu(nav, forceExpanded = null) {
  const expanded = forceExpanded ?? nav.getAttribute('aria-expanded') !== 'true';
  const button = nav.querySelector('.nav-hamburger button');
  if (isDesktop.matches) {
    nav.removeAttribute('aria-expanded');
    document.body.style.overflowY = '';
  } else {
    nav.setAttribute('aria-expanded', expanded);
    document.body.style.overflowY = expanded ? 'hidden' : '';
  }
  button.setAttribute('aria-expanded', expanded && !isDesktop.matches);
  button.setAttribute('aria-label', expanded ? 'Cerrar menú' : 'Abrir menú');
  if (!expanded) closeDropdowns(nav);
}

/**
 * Turns every list item that holds a nested list into a disclosure button.
 * @param {Element} list The top-level list
 * @param {string} idPrefix Prefix used for generated panel ids
 */
function buildDropdowns(list, idPrefix) {
  [...list.children].forEach((item, i) => {
    const subList = item.querySelector(':scope > ul');
    if (!subList) return;
    item.classList.add('nav-drop');
    subList.id = `${idPrefix}-${i}`;
    const button = document.createElement('button');
    button.type = 'button';
    button.setAttribute('aria-expanded', 'false');
    button.setAttribute('aria-controls', subList.id);
    [...item.childNodes].forEach((node) => {
      if (node !== subList) button.append(node);
    });
    // authors may wrap the label in <p>
    button.querySelectorAll('p').forEach((p) => p.replaceWith(...p.childNodes));
    const label = document.createElement('span');
    label.append(...button.childNodes);
    label.textContent = label.textContent.trim();
    button.append(label);
    item.prepend(button);
    button.addEventListener('click', () => {
      const expanded = button.getAttribute('aria-expanded') === 'true';
      if (isDesktop.matches) closeDropdowns(button.closest('nav'), button);
      button.setAttribute('aria-expanded', !expanded);
    });
  });
}

function markCurrent(nav) {
  const here = window.location.pathname.replace(/\/index$/, '/');
  nav.querySelectorAll('.nav-sections a[href]').forEach((a) => {
    const path = new URL(a.href, window.location).pathname;
    if (path === here) {
      a.setAttribute('aria-current', 'page');
      a.closest('.nav-drop')?.classList.add('nav-current');
    }
  });
}

/**
 * loads and decorates the header, mainly the nav
 * @param {Element} block The header block element
 */
export default async function decorate(block) {
  const navMeta = getMetadata('nav');
  const navPath = navMeta ? new URL(navMeta, window.location).pathname : '/nav';
  const fragment = await loadFragment(navPath);
  if (!fragment) return;

  block.textContent = '';
  const nav = document.createElement('nav');
  nav.id = 'nav';
  nav.setAttribute('aria-label', 'Principal');
  while (fragment.firstElementChild) nav.append(fragment.firstElementChild);

  ['brand', 'sections', 'tools'].forEach((c, i) => {
    nav.children[i]?.classList.add(`nav-${c}`);
  });

  const navBrand = nav.querySelector('.nav-brand');
  navBrand?.querySelectorAll('.button').forEach((a) => {
    a.className = '';
    a.closest('.button-wrapper')?.removeAttribute('class');
  });
  // a linked logo is authored as picture + link text; fold the picture into the link
  const brandLink = navBrand?.querySelector('a');
  const brandPic = navBrand?.querySelector('picture, img');
  if (brandLink && brandPic && !brandLink.contains(brandPic)) {
    brandLink.setAttribute('aria-label', brandLink.textContent.trim() || brandPic.alt || 'Inicio');
    brandLink.replaceChildren(brandPic);
  }

  const sectionsList = nav.querySelector('.nav-sections ul');
  if (sectionsList) buildDropdowns(sectionsList, 'nav-drop');
  markCurrent(nav);

  const navTools = nav.querySelector('.nav-tools');
  navTools?.querySelectorAll(':scope .default-content-wrapper > ul').forEach((ul, i) => buildDropdowns(ul, `nav-tool-${i}`));
  navTools?.querySelectorAll('a').forEach((a) => {
    if (a.querySelector('.icon')) a.classList.add('nav-tool-icon-link');
  });

  const hamburger = document.createElement('div');
  hamburger.className = 'nav-hamburger';
  hamburger.innerHTML = `<button type="button" aria-controls="nav" aria-expanded="false" aria-label="Abrir menú">
      <span class="nav-hamburger-icon"></span><span class="nav-hamburger-label">Menú</span>
    </button>`;
  hamburger.querySelector('button').addEventListener('click', () => toggleMenu(nav));
  nav.append(hamburger);

  window.addEventListener('keydown', (e) => {
    if (e.code !== 'Escape') return;
    const open = nav.querySelector('.nav-drop > button[aria-expanded="true"]');
    if (open && isDesktop.matches) {
      closeDropdowns(nav);
      open.focus();
    } else if (!isDesktop.matches && nav.getAttribute('aria-expanded') === 'true') {
      toggleMenu(nav, false);
      hamburger.querySelector('button').focus();
    }
  });
  document.addEventListener('click', (e) => {
    if (isDesktop.matches && !nav.contains(e.target)) closeDropdowns(nav);
  });
  nav.addEventListener('focusout', (e) => {
    if (isDesktop.matches && !nav.contains(e.relatedTarget)) closeDropdowns(nav);
  });

  toggleMenu(nav, false);
  isDesktop.addEventListener('change', () => toggleMenu(nav, false));

  const navWrapper = document.createElement('div');
  navWrapper.className = 'nav-wrapper';
  navWrapper.append(nav);
  block.append(navWrapper);
}
