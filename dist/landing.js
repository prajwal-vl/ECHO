const menu = document.getElementById('menu');
const links = document.getElementById('main-links');
function closeMenu() {
  menu.setAttribute('aria-expanded', 'false');
  links.classList.remove('open');
}
menu.addEventListener('click', () => {
  const show = menu.getAttribute('aria-expanded') === 'false';
  menu.setAttribute('aria-expanded', String(show));
  links.classList.toggle('open', show);
});
links.addEventListener('click', closeMenu);
document.addEventListener('keydown', event => {
  if (event.key === 'Escape' && links.classList.contains('open')) {
    closeMenu();
    menu.focus();
  }
});
const installDialog = document.getElementById('download-info');
document.querySelectorAll('.download').forEach(link => {
  link.addEventListener('click', () => installDialog.showModal());
});
