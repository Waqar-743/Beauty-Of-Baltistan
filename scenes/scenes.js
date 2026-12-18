const scenes = [
  {
    id: 'trango', place: 'Baltoro Glacier · Karakoram', title: 'Trango Towers',
    alt: 'Dawn lights up a slender granite spire and its broad neighbour above glacial ice.',
    text: 'North of the Baltoro Glacier, two silhouettes catch the morning light. The slender spire is Nameless Tower. Beside it, Great Trango rises to 6,286 metres.',
    detail: 'The two towers share a ridge between the Trango and Dunge glaciers. Great Trango has three summits. Its narrow neighbour, also called Trango Tower, rises roughly a kilometre above the ridge.',
    sources: [['Trango Towers', 'https://en.wikipedia.org/wiki/Trango_Towers'], ['Baltoro Glacier', 'https://en.wikipedia.org/wiki/Baltoro_Glacier']],
    drawing: 'M0 40L20 30 27 33 41 12 45 5 50 25 56 30 68 11 73 13 78 2 94 7 102 17 108 15 120 31 139 40M32 39L45 5M67 35L78 2 85 20 94 7'
  },
  {
    id: 'khaplu', place: 'Khaplu · Ghanche', title: 'Carved in Khaplu',
    alt: 'A craftsman works a chisel around carved flowers in a timber courtyard.',
    text: 'A curl of wood falls away and a petal takes shape. At Khaplu Palace, the work of Balti and Kashmiri craftspeople greets visitors at the carved wooden gate.',
    detail: 'The palace dates to the 1840s. Between 2005 and 2011, the Aga Khan Cultural Service Pakistan restored the building. The Balti Folk Exhibition Centre inside the palace displays local handicrafts.',
    sources: [['Khaplu Palace', 'https://en.wikipedia.org/wiki/Khaplu_Palace'], ['Dawn · Palace restoration', 'https://www.dawn.com/news/770456/khaplu-palace-wins-international-award']],
    drawing: 'M0 22H140M25 22L43 6 61 22 43 38Z M79 22L97 6 115 22 97 38Z M70 22Q51 11 70 1Q89 11 70 22Q89 33 70 43Q51 33 70 22Q60 3 49 22Q60 41 70 22Q80 3 91 22Q80 41 70 22'
  },
  {
    id: 'balti', place: 'Shigar Valley · Baltistan', title: 'Speaking Balti',
    alt: 'A girl and her grandmother smile at one another over cups of milk in a Shigar orchard.',
    text: 'What would you call the milk in these cups? In Shigar and Skardu, you might say ona. In Khaplu, you might hear oma. Both words are Balti.',
    detail: 'Balti is a Tibetic language spoken across Baltistan and parts of Ladakh. The change from n to m in the word for milk is one small difference between its western and central varieties.',
    sources: [['Balti language · Dialects', 'https://en.wikipedia.org/wiki/Balti_language']],
    drawing: 'M0 37Q43 37 49 19Q51 5 34 6Q34 23 49 19Q65 26 70 37Q75 26 91 19Q106 23 106 6Q89 5 91 19Q97 37 140 37M70 37Q49 15 70 1Q91 15 70 37'
  }
];

const links = [...document.querySelectorAll('nav a')];
const dialog = document.querySelector('dialog');
let current;
function show() {
  current = Math.max(0, scenes.findIndex(scene => '#' + scene.id === location.hash));
  const scene = scenes[current];
  document.title = scene.title + ' — Beauty of Baltistan';
  links.forEach((link, i) => link.setAttribute('aria-current', i === current ? 'page' : 'false'));
  const words = scene.title.split(' ');
  const last = words.pop();
  document.querySelector('#story').innerHTML = `
    <img src="../images/${scene.id}.webp" alt="${scene.alt}">
    <article>
      <p class="eyebrow">${scene.place}</p>
      <h1>${words.join(' ')} <em>${last}</em></h1>
      <p>${scene.text}</p>
      <svg aria-hidden="true" viewBox="0 0 140 44"><path pathLength="1" d="${scene.drawing}"/></svg>
    </article>`;
  document.querySelector('#title').textContent = scene.title;
  document.querySelector('#detail').textContent = scene.detail;
  document.querySelector('#sources').innerHTML = scene.sources.map(([label, href]) =>
    `<a href="${href}" target="_blank" rel="noopener">${label}</a>`).join(' · ');
}

function move(step) {
  location.replace(links[(current + step + scenes.length) % scenes.length].hash);
}
document.querySelector('#notes').onclick = () => dialog.showModal();
document.querySelectorAll('.controls button').forEach((button, i) => {
  button.onclick = () => move(i ? 1 : -1);
});
window.addEventListener('hashchange', show);
window.addEventListener('keydown', event => {
  if (dialog.open || event.altKey || event.metaKey) return;
  if (event.key === 'ArrowRight') move(1);
  if (event.key === 'ArrowLeft') move(-1);
});
let start;
const main = document.querySelector('main');
main.addEventListener('touchstart', e => {
  start = e.touches.length === 1 ? e.touches[0] : null;
}, { passive: true });
main.addEventListener('touchend', e => {
  if (!start) return;
  const end = e.changedTouches[0];
  const dx = end.clientX - start.clientX;
  if (Math.abs(dx) > Math.max(55, Math.abs(end.clientY - start.clientY) * 2)) move(Math.sign(-dx));
  start = null;
});
show();
