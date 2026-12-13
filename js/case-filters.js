(() => {
  const filters = document.querySelector('.case-filters');
  const buttons = filters.querySelectorAll('button');
  const headings = document.querySelectorAll('#case-laws h3');

  function select(category) {
    for (const button of buttons) {
      button.setAttribute('aria-pressed', button.dataset.filter === category);
    }
    for (const heading of headings) {
      const description = heading.nextElementSibling;
      const grid = description.nextElementSibling;
      for (const card of grid.children) {
        card.hidden = category !== 'All' && card.dataset.category !== category;
      }
      heading.hidden = description.hidden = grid.hidden = !grid.querySelector('[data-category]:not([hidden])');
    }
  }

  for (const button of buttons) {
    button.addEventListener('click', () => select(button.dataset.filter));
  }
  // Keep category links from case breadcrumbs reachable after filtering.
  window.addEventListener('hashchange', () => {
    if (location.hash.startsWith('#case-laws')) select('All');
  });
  filters.hidden = false;
})();
