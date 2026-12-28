const filters = document.querySelector('.browse-filters');
const count = document.querySelector('.browse-count');
const entries = [...document.querySelectorAll('.browse-entry')].map((entry) => ({
  entry,
  topics: JSON.parse(entry.dataset.topics),
  keywords: JSON.parse(entry.dataset.keywords),
  text: [...entry.querySelectorAll(':scope > :not(.publication-links)')]
    .map(element => element.textContent).join(' ').toLocaleLowerCase().replace(/\s+/g, ' '),
}));

function filterPublications() {
  const fields = new FormData(filters);
  const topic = fields.get('topic');
  const keyword = fields.get('keyword');
  const words = fields.get('query').trim().toLocaleLowerCase().split(/\s+/).filter(Boolean);
  let visible = 0;
  for (const { entry, topics, keywords, text } of entries) {
    const matches = (!topic || topics.includes(topic)) && (!keyword || keywords.includes(keyword)) &&
      words.every((word) => text.includes(word));
    entry.hidden = !matches;
    if (matches) visible++;
  }
  count.textContent = visible === 0 ? count.dataset.empty :
    (visible === 1 ? count.dataset.one : count.dataset.many).replace('{n}', visible);
}

filters.addEventListener('input', filterPublications);
filters.addEventListener('submit', (event) => event.preventDefault());
// The reset event fires before the browser restores the form values.
filters.addEventListener('reset', () => requestAnimationFrame(filterPublications));
const requestedFilters = new URLSearchParams(location.search);
for (const name of ['topic', 'keyword']) {
  const field = filters.elements.namedItem(name);
  const value = requestedFilters.get(name);
  if ([...field.options].some((option) => option.value === value)) field.value = value;
}
filters.hidden = false;
filterPublications();
