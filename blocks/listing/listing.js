const toLabel = (cell) => cell?.textContent.trim() || '';

/**
 * Listing: one row per item with cells date | title link | summary | category.
 * A first row without links is a header; its fourth cell labels the category filter.
 * @param {Element} block The listing block element
 */
export default function decorate(block) {
  const rows = [...block.children];
  let filterLabel = 'Filtrar por categoría';
  if (rows[0] && !rows[0].querySelector('a')) {
    filterLabel = toLabel(rows[0].children[3]) || filterLabel;
    rows.shift().remove();
  }

  const list = document.createElement('ul');
  list.className = 'listing-items';
  rows.forEach((row) => {
    const [date, title, summary, category] = row.children;
    const li = document.createElement('li');
    li.dataset.category = toLabel(category);
    if (toLabel(date)) {
      const time = document.createElement('p');
      time.className = 'listing-date';
      time.textContent = toLabel(date);
      li.append(time);
    }
    if (title) {
      const heading = document.createElement('h3');
      heading.className = 'listing-title';
      const link = title.querySelector('a');
      heading.append(link || toLabel(title));
      li.append(heading);
    }
    if (toLabel(summary)) {
      summary.className = 'listing-summary';
      li.append(summary);
    }
    list.append(li);
  });

  const categories = [...new Set(
    [...list.children].map((li) => li.dataset.category).filter(Boolean),
  )];
  const children = [list];
  if (categories.length > 1) {
    const id = `listing-filter-${[...document.querySelectorAll('.listing')].indexOf(block)}`;
    const form = document.createElement('form');
    form.className = 'listing-filter';
    form.innerHTML = `
      <div class="listing-field">
        <label for="${id}"></label>
        <select id="${id}"><option value="">Todas</option></select>
      </div>
      <div class="listing-actions">
        <button type="reset" class="button secondary">Borrar filtro</button>
        <button type="submit" class="button primary">Filtrar</button>
      </div>
      <p class="listing-status visually-hidden" role="status"></p>`;
    form.querySelector('label').textContent = filterLabel;
    const select = form.querySelector('select');
    categories.forEach((c) => select.add(new Option(c, c)));
    const status = form.querySelector('.listing-status');
    const apply = (value) => {
      let shown = 0;
      [...list.children].forEach((li) => {
        li.hidden = Boolean(value) && li.dataset.category !== value;
        if (!li.hidden) shown += 1;
      });
      status.textContent = `${shown} resultados`;
    };
    form.addEventListener('submit', (e) => {
      e.preventDefault();
      apply(select.value);
    });
    form.addEventListener('reset', () => apply(''));
    children.unshift(form);
  }
  block.replaceChildren(...children);
}
