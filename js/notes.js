const CATS = ['ワイン', 'ドリンク', '料理', '調理', '接客', '業務', '知識', 'その他'];
const $ = id => document.getElementById(id);
let notes = [], current = null, filter = '', timer;

const FLAGS = { '★おすすめ': 'rec', '飲み放題': 'nomi' };
const el = (tag, text) => Object.assign(document.createElement(tag), { textContent: text });
const norm = s => s.normalize('NFKC').toLowerCase();

function list(target, items, empty) {
  target.replaceChildren(...items.map(n => {
    const b = el('button', '');
    b.append(el('b', n.title || '無題'), el('span', n.category + '　' + n.body));
    if (n.image) b.prepend(Object.assign(el('img', ''), { src: n.image, alt: '', className: 'thumb' }));
    b.onclick = () => openViewer(n);
    const li = el('li', ''); li.append(b); return li;
  }));
  if (!items.length) target.append(Object.assign(el('li', empty), { className: 'muted' }));
}

function render() {
  window.renderFloors?.();
  splitWine();
  $('wine').hidden = !['', 'ワイン', ...Object.keys(FLAGS)].includes(filter);
  if ($('wine').hidden) Object.keys(picked).forEach(k => picked[k] = '');
  renderWine();
  refreshViewer();
  notes.sort((a, b) => b.updated - a.updated);
  list($('recList'), notes.filter(n => n.rec), 'ワインを開いて「おすすめ」にチェックすると出ます。');
  list($('nomiList'), notes.filter(n => n.nomi), 'ワインを開いて「飲み放題」にチェックすると出ます。');
  list($('recent'), notes.filter(n => n.category !== 'ワイン').slice(0, 5), '右下の＋から最初のメモを作れます。');
  list($('all'), sorted(notes.filter(n => (!filter || (FLAGS[filter] ? n[FLAGS[filter]] : n.category === filter)) && wineMatch(n))), 'この分類のメモはまだありません。');
  const q = norm($('q').value.trim());
  list($('results'), q ? sorted(notes.filter(n => norm(n.title + n.body + n.category).includes(q))) : [], q ? '見つかりませんでした。' : '言葉を入力してください。');
  $('cats').replaceChildren(...CATS.slice(1, 7).map(c => {
    const b = el('button', c);
    b.append(el('small', notes.filter(n => n.category === c).length + '件'));
    b.onclick = () => { filter = c; render(); location.hash = 'library'; };
    return b;
  }));
  $('filters').replaceChildren(...['', ...Object.keys(FLAGS), ...CATS].map(c => {
    const b = el('button', c || 'すべて');
    b.setAttribute('aria-pressed', filter === c);
    b.onclick = () => { filter = c; render(); };
    return b;
  }));
}

function openEditor(note) {
  current = note || { id: Date.now().toString(36) + Math.random().toString(36).slice(2), title: '', body: '', category: CATS.includes(filter) ? filter : 'その他' };
  $('title').value = current.title;
  $('body').value = current.body;
  $('cat').value = current.category;
  $('status').textContent = '';
  $('rec').checked = !!current.rec;
  $('nomi').checked = !!current.nomi;
  photos = photosOf(current);
  showPhoto();
  $('editor').showModal();
}

let photos = [];
const photosOf = n => n.images?.length ? n.images.slice() : n.image ? [n.image] : [];
const position = track => Math.round(track.scrollLeft / (track.clientWidth || 1));

// 横にスライドして見る
function slider(box, list, start = 0) {
  box.hidden = !list.length;
  const key = list.join();
  if (box.key === key) return;
  box.key = key;
  const track = el('div', '');
  track.className = 'track';
  track.append(...list.map((src, i) => Object.assign(el('img', ''), { src, alt: '写真' + (i + 1) })));
  const count = el('span', '');
  const update = () => count.textContent = (position(track) + 1) + ' / ' + list.length;
  const button = (label, step) => {
    const b = el('button', label);
    b.setAttribute('aria-label', step < 0 ? '前の写真' : '次の写真');
    b.onclick = () => track.scrollTo({ left: (position(track) + step) * track.clientWidth, behavior: 'smooth' });
    return b;
  };
  const bar = el('div', '');
  bar.className = 'pager';
  bar.hidden = list.length < 2;
  bar.append(button('‹', -1), count, button('›', 1));
  track.onscroll = update;
  box.replaceChildren(track, bar);
  requestAnimationFrame(() => { track.scrollLeft = start * track.clientWidth; update(); });
}
function showPhoto(start = 0) {
  $('nophoto').hidden = !photos.length;
  $('photo').key = null;
  slider($('photo'), photos, start);
}
async function shrink(file) {
  const bmp = await createImageBitmap(file);
  const k = Math.min(1, 1200 / Math.max(bmp.width, bmp.height));
  const c = Object.assign(document.createElement('canvas'), { width: bmp.width * k, height: bmp.height * k });
  c.getContext('2d').drawImage(bmp, 0, 0, c.width, c.height);
  return c.toDataURL('image/jpeg', 0.8);
}
$('file').onchange = async e => {
  const first = photos.length;
  let failed = 0;
  for (const f of e.target.files) {
    try { photos.push(await shrink(f)); } catch (err) { failed++; }
  }
  e.target.value = '';
  showPhoto(first);
  await save();
  if (failed) alert(failed + '枚の写真は読み込めませんでした。');
};
$('nophoto').onclick = () => {
  const track = $('photo').querySelector('.track');
  const i = track ? position(track) : 0;
  photos.splice(i, 1);
  showPhoto(Math.max(0, i - 1));
  save();
};

async function save() {
  clearTimeout(timer);
  const n = current;
  if (!n) return;
  const next = { title: $('title').value, body: $('body').value, category: $('cat').value, rec: $('rec').checked, nomi: $('nomi').checked, images: photos.slice(), image: photos[0] || '' };
  const changed = Object.keys(next).some(k => (k === 'images' ? next[k].join() !== photosOf(n).join() : (next[k] || '') !== (n[k] || '')));
  if (!changed || (!next.title && !next.body && !next.image && !notes.includes(n))) return;
  Object.assign(n, next, { updated: Date.now() });
  if (!notes.includes(n)) notes.push(n);
  try {
    await dbRun('readwrite', s => s.put(n));
    $('status').textContent = '保存しました';
  } catch (e) {
    alert('保存できませんでした。本文をコピーして控えてください。');
  }
  render();
}

$('cat').replaceChildren(...CATS.map(c => el('option', c)));
$('add').onclick = () => openEditor();
$('close').onclick = () => $('editor').close();
$('editor').addEventListener('close', async () => { await save(); current = null; });
$('editor').addEventListener('input', () => { clearTimeout(timer); timer = setTimeout(save, 500); });
document.addEventListener('visibilitychange', () => { if (document.hidden && $('editor').open) save(); });
$('q').oninput = render;
$('del').onclick = async () => {
  if (!confirm('このメモを削除しますか？元に戻せません。')) return;
  clearTimeout(timer);
  const id = current.id;
  current = null;
  await dbRun('readwrite', s => s.delete(id));
  notes = notes.filter(n => n.id !== id);
  $('editor').close();
  render();
};
dbRun('readonly', s => s.getAll())
  .then(r => { notes = r; render(); })
  .catch(() => alert('保存データを読み込めませんでした。'));

// ワインの絞り込み（本文の【色】【産地】【品種】【特徴】を読む）
const picked = {};
const FEATURES = { 'すっきり': /すっきり|爽|軽/, '果実味': /果実|ジューシー|フルーティ/, 'コク・重め': /コク|濃|どっしり|ボリュ|旨味|しっかり/, '魚に合う': /魚|和食/, '肉に合う': /お肉|肉料理/, 'オーガニック': /オーガニック|Organic|自然派/ };
const field = (n, key) => (n.body.match(new RegExp('【' + key + '】([^\\n【]*)')) || [])[1]?.trim() || '';
function traits(n) {
  if (!field(n, '品種')) return null; // ワイン以外
  const own = field(n, '特徴'); // 自分で書いた特徴があれば優先
  const text = field(n, '店の紹介') + field(n, '品種の一般的な傾向') + n.title;
  return {
    色: [field(n, '色')], 国: [field(n, '産地').split(/[ 　]/)[0]], 品種: [field(n, '品種').replace(/他$/, '')],
    特徴: own ? own.split(/[、,]/).map(s => s.trim()) : Object.keys(FEATURES).filter(k => FEATURES[k].test(text))
  };
}
function wineMatch(n) {
  const chosen = Object.entries(picked).filter(([, v]) => v);
  if (!chosen.length) return true;
  const t = traits(n);
  return !!t && chosen.every(([k, v]) => t[k].includes(v));
}
function renderWine() {
  const all = notes.map(traits).filter(Boolean);
  $('wine').replaceChildren(...['色', '国', '品種', '特徴'].map(k => {
    const values = [...new Set(all.flatMap(t => t[k]).filter(Boolean))].sort((a, b) => a.localeCompare(b, 'ja'));
    if (!values.includes(picked[k])) picked[k] = '';
    const s = el('select', '');
    s.setAttribute('aria-label', k);
    s.append(new Option(k + '：すべて', ''), ...values.map(v => new Option(v, v)));
    s.value = picked[k];
    s.onchange = () => { picked[k] = s.value; render(); };
    return s;
  }));
}

// 閲覧画面
let viewing = null;
function openViewer(n) {
  viewing = n;
  refreshViewer();
  if (!$('viewer').open) $('viewer').showModal();
  $('viewer').scrollTop = 0;
}
function refreshViewer() {
  const n = viewing;
  if (!n) return;
  if (!notes.includes(n)) { viewing = null; $('viewer').close(); return; }
  slider($('vphoto'), photosOf(n));
  $('vtitle').textContent = n.title || '無題';
  $('vcat').textContent = n.category;
  $('vbody').textContent = n.body;
  $('vflags').replaceChildren(...(['ワイン', 'ドリンク'].includes(n.category) ? Object.entries(FLAGS) : []).map(([label, key]) => {
    const b = el('button', label);
    b.setAttribute('aria-pressed', !!n[key]);
    b.onclick = async () => {
      n[key] = !n[key];
      try { await dbRun('readwrite', s => s.put(n)); }
      catch (e) { n[key] = !n[key]; alert('保存できませんでした。'); }
      render();
    };
    return b;
  }));
}
$('edit').onclick = () => openEditor(viewing);
$('back').onclick = () => $('viewer').close();
$('viewer').addEventListener('close', () => { viewing = null; });

// ドリンクのうち【品種】があるものはワインに分ける
function splitWine() {
  notes.filter(n => n.category === 'ドリンク' && n.body.includes('【品種】')).forEach(n => {
    n.category = 'ワイン';
    dbRun('readwrite', s => s.put(n)).catch(e => console.error(e));
  });
}

// 並び順（ホームの「最近のメモ」は常に更新順）
let order = 'new';
try { order = localStorage.getItem('mondo-order') || 'new'; } catch (e) { console.error(e); }
const bare = n => n.title.replace(/^\d+[.．、]\s*/, ''); // 名前順では先頭の番号を無視
function sorted(items) {
  if (order === 'name') return items.sort((a, b) => bare(a).localeCompare(bare(b), 'ja', { numeric: true }));
  if (order === 'num') return items.sort((a, b) => a.title.localeCompare(b.title, 'ja', { numeric: true }));
  return items;
}
document.querySelectorAll('.order').forEach(s => {
  s.value = order;
  s.onchange = () => {
    order = s.value;
    try { localStorage.setItem('mondo-order', order); } catch (e) { console.error(e); }
    document.querySelectorAll('.order').forEach(o => o.value = order);
    render();
  };
});
