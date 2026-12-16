const $ = (id) => document.getElementById(id);
const letter = $('letter'),
  library = $('library'),
  portrait = $('portrait');
const search = $('search'),
  results = $('results');
const tabs = Array.from(document.querySelectorAll('.tabs button'));
const byId = new Map(wishes.map((record) => [record.id, record]));
const rosterIndex = new Map(wishes.map((record, index) => [record.id, index]));
const read = new Set();
const storageKey = 'rhodes-paper-cranes';
let active = null,
  origin = null,
  filterIndex = 0,
  returning = null;

try {
  const stored = JSON.parse(localStorage.getItem(storageKey) || '[]');
  const previous = localStorage.getItem('winter-desk-letter');
  for (const id of stored) if (byId.has(id)) read.add(id);
  if (!read.size && byId.has(previous)) read.add(previous);
} catch {
  // Private browsing may only keep the sculpture for this visit.
}
function updateCount() {
  $('counter').textContent = read.size + ' / ' + wishes.length;
  if (read.size === wishes.length) {
    $('random').firstElementChild.textContent = '重读一封';
    $('dedication').textContent = '最后一只纸鹤，也到家了。';
  }
  $('history').setAttribute('aria-label', '已读 ' + read.size + ' 封，查看纸鹤');
}
updateCount();
const tree = createPaperTree(wishes, read, show, accent);
$('random').onclick = tree.surprise;

function loadArt() {
  $('retry').hidden = true;
  portrait.classList.remove('ready');
  portrait.alt = active.name + ' · 圣诞立绘';
  const revision = active.sceneRevision ? '?v=' + active.sceneRevision : '';
  portrait.src = 'assets/christmas-scenes/' + active.id + '.webp' + revision;
  if (portrait.complete && portrait.naturalWidth) portrait.classList.add('ready');
}
portrait.onload = () => portrait.classList.add('ready');
portrait.onerror = () => {
  $('retry').hidden = false;
};
$('retry').onclick = loadArt;
function zoom(value) {
  letter.classList.toggle('large', value);
  $('zoom').setAttribute('aria-pressed', String(value));
  $('zoom').setAttribute('aria-label', value ? '缩小立绘' : '放大立绘');
  letter.scrollTop = 0;
}
$('zoom').onclick = () => zoom(!letter.classList.contains('large'));
function show(record, button = null) {
  if (letter.open || tree.busy()) return;
  tree.pause();
  origin = button ? { button, offset: results.scrollTop } : null;
  active = record;
  if (library.open) library.close();
  $('sender').textContent = record.name;
  $('alias').textContent = record.name.toLowerCase() === record.alias.toLowerCase() ? '' : record.alias;
  $('message').textContent = record.wish;
  $('source').href = 'https://prts.wiki/w/' + encodeURIComponent(record.name);
  $('finish-reading').textContent = origin ? '回到来信簿' : read.has(record.id) ? '回到树下' : '折成纸鹤';
  loadArt();
  zoom(false);
  letter.showModal();
  letter.scrollTop = 0;
}
function putAway() {
  if (!letter.open || letter.classList.contains('folding')) return;
  if (origin || matchMedia('(prefers-reduced-motion:reduce)').matches) {
    letter.close();
    return;
  }
  letter.classList.add('folding');
  const fold = letter.animate(
    [
      { transform: 'scale(1)', clipPath: 'polygon(0 0,100% 0,100% 100%,0 100%)' },
      {
        transform: 'scale(.65) rotate(-8deg)',
        clipPath: 'polygon(50% 0,100% 55%,50% 100%,0 45%)',
        offset: 0.6,
      },
      {
        transform: 'scale(.27) rotate(5deg)',
        clipPath: 'polygon(40% 30%,100% 50%,50% 90%,0 40%)',
        opacity: 0,
      },
    ],
    { duration: 430, easing: 'ease-in-out', fill: 'forwards' },
  );
  fold.onfinish = () => {
    letter.close();
    letter.classList.remove('folding');
    fold.cancel();
  };
}
letter.oncancel = (event) => {
  event.preventDefault();
  if (letter.classList.contains('large')) {
    zoom(false);
  } else putAway();
};
letter.onclose = () => {
  read.delete(active.id);
  read.add(active.id);
  try {
    localStorage.setItem(storageKey, JSON.stringify([...read]));
    localStorage.setItem('winter-desk-letter', active.id);
  } catch {}
  updateCount();
  returning = active;
  active = null;
  if (origin) {
    const next = origin.button.nextElementSibling || origin.button.previousElementSibling;
    filter();
    library.showModal();
    const button = document.getElementById(returning.id) || document.getElementById(next?.id);
    (button || search).focus({ preventScroll: true });
    results.scrollTop = origin.offset;
    origin = null;
  } else resumeTree();
};
function resumeTree() {
  tree.resume(returning);
  returning = null;
}
library.onclose = () => {
  if (!letter.open && !library.open) resumeTree();
};
$('finish-reading').onclick = putAway;
for (const modal of [library, letter]) {
  const dismiss = modal === letter ? putAway : () => library.close();
  modal.querySelector('.close').onclick = dismiss;
  modal.onclick = (event) => {
    if (event.target !== modal) return;
    const rect = modal.getBoundingClientRect();
    if (
      event.clientX < rect.left ||
      event.clientX > rect.right ||
      event.clientY < rect.top ||
      event.clientY > rect.bottom
    )
      dismiss();
  };
}
function filter() {
  const query = search.value.trim().toLowerCase();
  const fragment = document.createDocumentFragment();
  const records = filterIndex === 2 ? [...read].reverse().map((id) => byId.get(id)) : wishes;
  for (const record of records) {
    if (filterIndex === 1 && read.has(record.id)) continue;
    if (!(record.name + ' ' + record.alias).toLowerCase().includes(query)) continue;
    const button = document.createElement('button');
    button.id = record.id;
    button.setAttribute('aria-label', record.name);
    const icon = document.createElement('i');
    const index = rosterIndex.get(record.id);
    icon.style.backgroundPosition = (index % 21) * 5 + '% ' + Math.floor(index / 21) * 5 + '%';
    const names = document.createElement('span');
    names.textContent = record.name;
    const alias = document.createElement('small');
    alias.textContent = record.alias;
    if (record.name.toLowerCase() !== record.alias.toLowerCase()) names.append(alias);
    button.append(icon, names);
    button.classList.toggle('read', read.has(record.id));
    button.onclick = () => show(record, button);
    fragment.append(button);
  }
  $('count').textContent = fragment.childElementCount + ' 封';
  results.replaceChildren(fragment);
  if (!results.childElementCount) {
    const empty = document.createElement('p');
    empty.textContent = query
      ? '没有找到这位干员'
      : filterIndex === 2
        ? '读完的信会化作纸鹤，在这里等你。'
        : '已经读完所有来信。';
    results.append(empty);
  }
  results.scrollTop = 0;
}
function changeTab(index) {
  filterIndex = index;
  tabs.forEach((tab, i) => tab.setAttribute('aria-pressed', String(index === i)));
  filter();
}
tabs.forEach((button, index) => (button.onclick = () => changeTab(index)));
function browse(index) {
  if (active || library.open) return;
  tree.pause();
  search.value = '';
  changeTab(index);
  library.showModal();
  if (index === 0 && matchMedia('(pointer:fine)').matches) search.focus();
}
$('find').onclick = () => browse(0);
$('history').onclick = () => browse(2);
search.oninput = filter;
function linkedLetter() {
  const record = byId.get(new URLSearchParams(location.hash.slice(1)).get('letter'));
  if (record) show(record);
}
window.addEventListener('hashchange', linkedLetter);
linkedLetter();

// An opt-in clockwork waltz. The flight and return use opposite arpeggios.
let audio,
  timer,
  beat = 0;
const melody = [
  76,
  79,
  83,
  86,
  84,
  79,
  76,
  74,
  72,
  71,
  69,
  67,
  69,
  72,
  76,
  79,
  81,
  76,
  74,
  72,
  71,
  67,
  71,
  74,
  76,
  79,
  83,
  88,
  86,
  84,
  83,
  79,
  76,
  74,
  72,
  71,
  69,
  72,
  76,
  81,
  79,
  76,
  74,
  71,
  67,
  72,
  null,
  null,
];
const bass = [48, 52, 45, 43, 41, 45, 43, 43, 48, 52, 45, 40, 41, 43, 43, 48];
function chime(note, delay, level) {
  if (!timer || !note) return;
  const now = audio.currentTime + delay;
  for (const partial of [1, 2.006, 4.02]) {
    const tone = audio.createOscillator(),
      volume = audio.createGain();
    tone.frequency.value = 440 * 2 ** ((note - 69) / 12) * partial;
    volume.gain.setValueAtTime(0, now);
    volume.gain.linearRampToValueAtTime(level / partial ** 1.6, now + 0.016);
    volume.gain.exponentialRampToValueAtTime(0.0001, now + 3.1 / partial);
    tone.connect(volume).connect(audio.destination);
    tone.start(now);
    tone.stop(now + 3.2);
  }
}
function play() {
  if (beat % 3 === 0) chime(bass[beat / 3], 0, 0.033);
  chime(melody[beat], 0, 0.038);
  beat = (beat + 1) % melody.length;
}
function accent(action) {
  const notes =
    action === 'return' ? [88, 84, 79, 76] : action === 'turn' ? [72, 79, 84] : [76, 79, 83, 88];
  notes.forEach((note, index) => chime(note, index * 0.105, 0.027));
}
$('sound').onclick = () => {
  if (timer) {
    clearInterval(timer);
    timer = null;
    audio.suspend();
  } else {
    audio ??= new AudioContext();
    audio.resume();
    timer = setInterval(play, 470);
    play();
  }
  $('sound').setAttribute('aria-pressed', String(Boolean(timer)));
  $('sound').setAttribute('aria-label', timer ? '暂停八音盒' : '开启八音盒');
};
