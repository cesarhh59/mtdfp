export default function decorate(block) {
  // each list item (or bare link) is a crumb; an item without a link is the current page
  const items = block.querySelector('li')
    ? [...block.querySelectorAll('li')]
    : [...block.querySelectorAll('a[href]')];
  if (!items.length) return;

  const nav = document.createElement('nav');
  nav.setAttribute('aria-label', 'Migas de pan');
  const list = document.createElement('ol');
  items.forEach((item) => {
    const li = document.createElement('li');
    const a = item.tagName === 'A' ? item : item.querySelector('a[href]');
    if (a) {
      a.removeAttribute('class');
      li.append(a);
    } else {
      const current = document.createElement('span');
      current.setAttribute('aria-current', 'page');
      current.textContent = item.textContent.trim();
      li.className = 'breadcrumb-current';
      li.append(current);
    }
    list.append(li);
  });
  nav.append(list);
  block.replaceChildren(nav);
}
