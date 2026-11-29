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

const demoPlayer = document.getElementById('demo-player');
const demoVideo = demoPlayer.querySelector('video');
document.getElementById('see-demo').addEventListener('click', event => {
  if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
  event.preventDefault();
  demoPlayer.showModal();
  demoVideo.play().catch(() => {
    // Native video controls remain available if the browser requires another gesture.
  });
});
demoPlayer.addEventListener('close', () => {
  demoVideo.pause();
  demoVideo.currentTime = 0;
});

const wind = document.querySelector('.wind-filter');
const windToggle = document.getElementById('wind-toggle');
const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
function setWindPaused(paused) {
  if (paused) wind.pauseAnimations();
  else wind.unpauseAnimations();
  const label = paused ? 'Play landscape animation' : 'Pause landscape animation';
  windToggle.setAttribute('aria-label', label);
  windToggle.title = label;
  windToggle.firstElementChild.textContent = paused ? '▷' : 'Ⅱ';
}
windToggle.addEventListener('click', () => setWindPaused(!wind.animationsPaused()));
reducedMotion.addEventListener('change', () => setWindPaused(reducedMotion.matches));
setWindPaused(reducedMotion.matches);
