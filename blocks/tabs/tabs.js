/**
 * Tabs: panels are the sections that follow this block's section and carry
 * a `tab` section-metadata value, so each panel can hold any blocks.
 * @param {Element} block The tabs block element
 */
export default function decorate(block) {
  const section = block.closest('.section');
  const panels = [];
  let next = section?.nextElementSibling;
  while (next?.dataset.tab) {
    panels.push(next);
    next = next.nextElementSibling;
  }
  if (!panels.length) return;

  const uid = `tabs-${[...document.querySelectorAll('.tabs')].indexOf(block)}`;
  const tablist = document.createElement('div');
  tablist.className = 'tabs-list';
  tablist.setAttribute('role', 'tablist');

  const tabs = panels.map((panel, i) => {
    const tab = document.createElement('button');
    tab.type = 'button';
    tab.className = 'tabs-tab';
    tab.id = `${uid}-tab-${i}`;
    tab.textContent = panel.dataset.tab;
    tab.setAttribute('role', 'tab');
    tab.setAttribute('aria-controls', `${uid}-panel-${i}`);
    tablist.append(tab);

    panel.classList.add('tabs-panel');
    panel.id = `${uid}-panel-${i}`;
    panel.setAttribute('role', 'tabpanel');
    panel.setAttribute('aria-labelledby', tab.id);
    return tab;
  });

  const select = (index, focus = false) => {
    tabs.forEach((tab, i) => {
      const selected = i === index;
      tab.setAttribute('aria-selected', selected);
      tab.tabIndex = selected ? 0 : -1;
      panels[i].hidden = !selected;
    });
    if (focus) tabs[index].focus();
  };

  tablist.addEventListener('click', (e) => {
    const tab = e.target.closest('[role="tab"]');
    if (tab) select(tabs.indexOf(tab));
  });
  tablist.addEventListener('keydown', (e) => {
    const current = tabs.indexOf(document.activeElement);
    if (current < 0) return;
    const moves = {
      ArrowRight: current + 1, ArrowLeft: current - 1, Home: 0, End: tabs.length - 1,
    };
    if (!(e.key in moves)) return;
    e.preventDefault();
    select((moves[e.key] + tabs.length) % tabs.length, true);
  });

  block.replaceChildren(tablist);
  // panels keep their own section loading; they are moved under the tab list
  const container = document.createElement('div');
  container.className = 'tabs-panels';
  block.append(container);
  container.append(...panels);
  select(0);
}
