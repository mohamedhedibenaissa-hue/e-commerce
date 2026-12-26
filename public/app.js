for (const form of document.querySelectorAll('form[data-auto]')) {
  form.querySelector('button').hidden = true;
  form.addEventListener('change', () => form.requestSubmit());
}
for (const form of document.querySelectorAll('form[data-confirm]')) {
  form.addEventListener('submit', e => { if (!confirm(form.dataset.confirm)) e.preventDefault(); });
}
for (const link of document.querySelectorAll('.thumbs a')) {
  link.addEventListener('click', e => { e.preventDefault(); document.querySelector('#main-pic img').src = link.href; });
}
