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

document.querySelectorAll('.signal,.brandmark').forEach(mark => {
  [...mark.children].forEach((bar,index)=>bar.style.setProperty('--phase',(-index*.23)+'s'));
});
const windToggle = document.getElementById('wind-toggle');
const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
const grass = document.querySelector('.grass-breeze');
const brush = grass.getContext('2d');
let blades = [];
let frame = 0;
let elapsed = 0;
let last = 0;
let onScreen = true;
function plantGrass() {
  const {width:w,height:h} = grass.parentElement.getBoundingClientRect();
  const scale = Math.min(devicePixelRatio,2);
  grass.width = Math.round(w*scale);
  grass.height = Math.round(h*scale);
  brush.setTransform(scale,0,0,scale,0,0);
  let seed = 153;
  const random = () => ((seed = (Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
  blades = [];
  for (let i=0;i<w/3;i++) {
    const x=random()*w;
    const depth=random();
    const ground=h*(.94-.13*x/w);
    const y=ground+(h+22-ground)*depth;
    for(let j=0;j<5;j++){
      const length=(7+depth*28)*(0.55+random());
      blades.push({x:x+random()*6,y,length,lean:(random()*.78-.15)*length,
        tint:['#b8b777','#d6c999','#737d46','#9b9e60'][Math.floor(random()*4)],
        phase:random()*.5,thick:.55+depth*.75});
    }
  }
  drawGrass();
}
function drawGrass(){
  brush.clearRect(0,0,grass.clientWidth,grass.clientHeight);
  for(const b of blades){
    // Increasing phase with x makes the gust reach the rightmost clumps first.
    const phase=elapsed*1.7+b.x*.012+b.y*.017+b.phase;
    const gust=(1+Math.sin(phase))*.5;
    const bend=b.lean-b.length*(.12+.65*gust*gust+.07*Math.sin(phase*2.2));
    brush.fillStyle=b.tint;
    brush.beginPath();brush.moveTo(b.x-b.thick,b.y);
    brush.quadraticCurveTo(b.x+bend*.14,b.y-b.length*.65,b.x+bend,b.y-b.length);
    brush.quadraticCurveTo(b.x+bend*.24+b.thick,b.y-b.length*.6,b.x+b.thick,b.y);
    brush.fill();
  }
}
function syncGrass(){
  cancelAnimationFrame(frame);last=0;
  if(!onScreen || document.hidden || document.documentElement.classList.contains('motion-paused')) return;
  function tick(now){
    if(!last || now-last>=32){
      elapsed+=last?Math.min(now-last,100)/1000:0;last=now;drawGrass();
    }
    frame=requestAnimationFrame(tick);
  }
  frame=requestAnimationFrame(tick);
}
new ResizeObserver(plantGrass).observe(grass.parentElement);
new IntersectionObserver(([entry])=>{onScreen=entry.isIntersecting;syncGrass();}).observe(grass.parentElement);
document.addEventListener('visibilitychange',syncGrass);
function setWindPaused(paused) {
  document.documentElement.classList.toggle('motion-paused',paused);
  syncGrass();
  const label = paused ? 'Play landscape animation' : 'Pause landscape animation';
  windToggle.setAttribute('aria-label', label);
  windToggle.title = label;
  windToggle.firstElementChild.textContent = paused ? '▷' : 'Ⅱ';
}
windToggle.addEventListener('click', () => setWindPaused(!document.documentElement.classList.contains('motion-paused')));
reducedMotion.addEventListener('change', () => setWindPaused(reducedMotion.matches));
setWindPaused(reducedMotion.matches);
