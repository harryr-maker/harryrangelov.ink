(() => {
  const messages = {
    en: { copied: 'Citation copied.', manual: 'Copy the selected citation.', citation: 'Citation' },
    bg: { copied: 'Цитатът е копиран.', manual: 'Копирайте маркирания цитат.', citation: 'Цитат' },
    fr: { copied: 'Référence copiée.', manual: 'Copiez la référence sélectionnée.', citation: 'Référence' },
  };
  const labels = messages[document.documentElement.lang] ?? messages.en;

  for (const button of document.querySelectorAll('button[data-citation]')) {
    const status = document.createElement('span');
    status.className = 'citation-status';
    status.setAttribute('role', 'status');
    button.after(status);
    button.hidden = false;
    let field;

    button.addEventListener('click', async () => {
      status.textContent = '';
      try {
        await navigator.clipboard.writeText(button.dataset.citation);
        field?.remove();
        field = undefined;
        status.textContent = labels.copied;
      } catch {
        if (!field) {
          field = document.createElement('textarea');
          field.className = 'citation-fallback';
          field.setAttribute('aria-label', labels.citation);
          field.lang = 'bg';
          field.readOnly = true;
          field.rows = 3;
          field.value = button.dataset.citation;
          status.after(field);
        }
        field.focus();
        field.select();
        status.textContent = labels.manual;
      }
    });
  }
})();
