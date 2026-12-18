const hero = document.querySelector('.hero');
const photos = [...hero.querySelectorAll('.views img')];
const places = ['Skardu Valley', 'K2, Karakoram', 'Hunza Valley', 'Kachura Lake', 'Trango Towers', 'Khaplu', 'Shigar Valley'];
const [prev, next] = hero.querySelectorAll('.controls button');
let current = 0;

function move(step) {
  photos[current].classList.remove('active');
  current = (current + step + photos.length) % photos.length;
  photos[current].classList.add('active');
  hero.querySelector('.location span').textContent = places[current];
  hero.querySelector('#number').textContent = String(current + 1).padStart(2, '0');
  hero.style.setProperty('--slide', current * 100 + '%');
}
prev.onclick = () => move(-1);
next.onclick = () => move(1);
hero.addEventListener('keydown', event => {
  if (event.key === 'ArrowRight') move(1);
  if (event.key === 'ArrowLeft') move(-1);
});
let start;
hero.addEventListener('touchstart', e => {
  start = e.touches.length === 1 ? e.touches[0] : null;
}, { passive: true });
hero.addEventListener('touchend', e => {
  if (!start) return;
  const end = e.changedTouches[0];
  const dx = end.clientX - start.clientX;
  if (Math.abs(dx) > Math.max(60, Math.abs(end.clientY - start.clientY) * 2)) move(Math.sign(-dx));
  start = null;
});

const dialog = document.querySelector('dialog');
document.querySelector('#about').onclick = () => dialog.showModal();
dialog.onclick = event => {
  const box = dialog.getBoundingClientRect();
  if (event.clientX < box.left || event.clientX > box.right ||
      event.clientY < box.top || event.clientY > box.bottom) dialog.close();
};

// A gently shifting wind bed. Audio is created only on request.
const sound = document.querySelector('#sound');
let audio;
function wind() {
  const ctx = new AudioContext();
  const buffer = ctx.createBuffer(1, ctx.sampleRate * 9, ctx.sampleRate);
  const samples = buffer.getChannelData(0);
  for (let i = 0; i < samples.length; i++) samples[i] = Math.random() * 2 - 1;
  const noise = ctx.createBufferSource();
  noise.buffer = buffer;
  noise.loop = true;
  const filter = ctx.createBiquadFilter();
  filter.type = 'lowpass';
  filter.frequency.value = 420;
  const breeze = ctx.createOscillator();
  breeze.frequency.value = 0.09;
  const depth = ctx.createGain();
  depth.gain.value = 165;
  breeze.connect(depth).connect(filter.frequency);
  const volume = ctx.createGain();
  volume.gain.value = 0.24;
  noise.connect(filter).connect(volume).connect(ctx.destination);
  noise.start();
  breeze.start();
  return ctx;
}
if (!window.AudioContext) sound.remove();
sound.onclick = async () => {
  const enable = sound.getAttribute('aria-pressed') !== 'true';
  audio ??= wind();
  if (enable) await audio.resume();
  else await audio.suspend();
  sound.setAttribute('aria-pressed', String(enable));
  sound.querySelector('.sound-label').textContent = enable ? 'Sound on' : 'Sound off';
};
