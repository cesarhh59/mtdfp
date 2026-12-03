import { loadFragment } from '../fragment/fragment.js';

const normalize = (path) => path.replace(/\.html$/, '').replace(/\/$/, '') || '/';

/**
 * Turns nested list items into disclosure groups; groups holding the
 * current page start expanded.
 * @param {Element} list The list to decorate
 * @param {string} prefix Id prefix for the generated panels
 * @returns {boolean} Whether the list contains the current page
 */
function decorateList(list, prefix) {
  const here = normalize(window.location.pathname);
  let containsCurrent = false;
  [...list.children].forEach((item, i) => {
    // the pipeline wraps list item content in <p>
    item.querySelectorAll(':scope > p').forEach((p) => p.replaceWith(...p.childNodes));
    const link = item.querySelector(':scope > a');
    if (link && normalize(new URL(link.href).pathname) === here) {
      link.setAttribute('aria-current', 'page');
      containsCurrent = true;
    }
    const subList = item.querySelector(':scope > ul');
    if (!subList) return;
    subList.id = `${prefix}-${i}`;
    const expanded = decorateList(subList, subList.id);
    containsCurrent ||= expanded;

    const button = document.createElement('button');
    button.type = 'button';
    button.setAttribute('aria-controls', subList.id);
    button.setAttribute('aria-expanded', expanded);
    const label = document.createElement('span');
    label.textContent = [...item.childNodes]
      .filter((n) => n !== subList)
      .map((n) => n.textContent)
      .join(' ')
      .trim();
    [...item.childNodes].forEach((n) => { if (n !== subList) n.remove(); });
    button.append(label);
    button.addEventListener('click', () => {
      button.setAttribute('aria-expanded', button.getAttribute('aria-expanded') !== 'true');
    });
    item.prepend(button);
  });
  return containsCurrent;
}

export default async function decorate(block) {
  const link = block.querySelector('a');
  const path = link ? new URL(link.href).pathname : block.textContent.trim();
  const fragment = await loadFragment(path);
  const list = fragment?.querySelector('ul');
  if (!list) {
    block.closest('main')?.classList.remove('has-sidenav');
    block.closest('.section')?.remove();
    return;
  }

  const heading = fragment.querySelector('h1, h2, h3, h4, p');
  const nav = document.createElement('nav');
  nav.setAttribute('aria-label', heading?.textContent.trim() || 'Secciones');
  if (heading) {
    const title = document.createElement('p');
    title.className = 'side-nav-title';
    title.textContent = heading.textContent.trim();
    nav.append(title);
  }
  decorateList(list, 'side-nav');
  nav.append(list);
  block.replaceChildren(nav);
}
