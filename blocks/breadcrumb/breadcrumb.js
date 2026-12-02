export default function decorate(block) {
  const links = [...block.querySelectorAll('a[href]')];
  if (!links.length) return;

  const nav = document.createElement('nav');
  nav.setAttribute('aria-label', 'Migas de pan');
  const list = document.createElement('ol');
  links.forEach((a) => {
    const li = document.createElement('li');
    a.removeAttribute('class');
    li.append(a);
    list.append(li);
  });
  nav.append(list);
  block.replaceChildren(nav);
}
