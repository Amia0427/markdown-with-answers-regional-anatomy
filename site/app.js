(() => {
  const cards = Array.from(document.querySelectorAll('.question-card'));
  const details = cards.map((card) => card.querySelector('.answer-details'));
  const paperFilter = document.querySelector('#paper-filter');
  const typeFilter = document.querySelector('#type-filter');
  const searchInput = document.querySelector('#search-input');
  const resultCount = document.querySelector('#result-count');
  const emptyState = document.querySelector('#empty-state');

  const normalize = (value) => value.toLocaleLowerCase('zh-CN').trim();

  function applyFilters() {
    const paper = paperFilter.value;
    const type = typeFilter.value;
    const query = normalize(searchInput.value);
    let visible = 0;

    cards.forEach((card) => {
      const matchesPaper = paper === 'all' || card.dataset.paper === paper;
      const matchesType = type === 'all' || card.dataset.type === type;
      const matchesQuery = !query || normalize(card.textContent).includes(query);
      const isVisible = matchesPaper && matchesType && matchesQuery;
      card.hidden = !isVisible;
      if (isVisible) visible += 1;
    });

    document.querySelectorAll('.paper-section').forEach((section) => {
      section.hidden = !Array.from(section.querySelectorAll('.question-card')).some((card) => !card.hidden);
    });
    resultCount.textContent = visible + ' / ' + cards.length + ' 题';
    emptyState.hidden = visible !== 0;
  }

  document.querySelector('#expand-all').addEventListener('click', () => {
    cards.forEach((card, index) => {
      if (!card.hidden) details[index].open = true;
    });
  });

  document.querySelector('#collapse-all').addEventListener('click', () => {
    cards.forEach((card, index) => {
      if (!card.hidden) details[index].open = false;
    });
  });

  [paperFilter, typeFilter].forEach((control) => control.addEventListener('change', applyFilters));
  searchInput.addEventListener('input', applyFilters);
  applyFilters();
})();