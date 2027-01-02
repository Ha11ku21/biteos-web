// 階ごとの選択肢（この端末に保存。バックアップにも含まれる）
const FLOOR_NAMES = { 1: '1階', 2: '2階', 3: '3階' };
let floors = { 1: [], 2: [], 3: [], all: [] };
try { floors = { ...floors, ...JSON.parse(localStorage.getItem('mondo-floors')) }; } catch (e) { console.error(e); }
let draft = null, sorting = '', opened = null; // draft: 編集中の選択肢

function saveFloors() {
  try { localStorage.setItem('mondo-floors', JSON.stringify(floors)); }
  catch (e) { alert('保存できませんでした。'); }
  renderFloors();
}
const noteOf = id => notes.find(n => n.id === id);
const btn = (text, action, className = '') => Object.assign(el('button', text), { onclick: action, className });
function move(list, i, step) {
  const j = i + step;
  if (j < 0 || j >= list.length) return false;
  [list[i], list[j]] = [list[j], list[i]];
  return true;
}

// 写真があれば1枚目だけを小さく表示する
const thumb = n => Object.assign(el('img', ''), { src: n.image, alt: '', className: 'thumb' });

function renderFloors() {
  for (const [key, name] of Object.entries(FLOOR_NAMES)) {
    const box = $('f' + key), list = floors[key], editing = sorting === key;
    const rows = list.map((c, i) => {
      const row = el('div', '');
      row.className = 'choice';
      const count = c.items.filter(noteOf).length;
      const main = btn(c.name, () => editing ? editChoice(key, c) : openChoice(key, c), 'main');
      main.append(el('small', editing ? 'タップして編集' : c.type === 'one' ? 'すぐ開く' : count + '件'));
      const pictured = c.items.map(noteOf).find(n => n?.image);
      if (pictured) main.prepend(thumb(pictured));
      row.append(main);
      if (editing) row.append(btn('↑', () => { if (move(list, i, -1)) saveFloors(); }), btn('↓', () => { if (move(list, i, 1)) saveFloors(); }));
      return row;
    });
    const back = Object.assign(el('a', '‹ 階の選択'), { href: '#home', className: 'back' });
    const tools = el('div', '');
    tools.className = 'tools';
    tools.append(btn('＋ 選択肢を作る', () => editChoice(key), 'chipbtn'));
    if (list.length) tools.append(btn(editing ? '完了' : '並べ替え・編集', () => { sorting = editing ? '' : key; renderFloors(); }, 'chipbtn'));
    if (key === 'all') tools.append(Object.assign(el('a', 'すべてのメモを見る'), { href: '#library', className: 'chipbtn' }));
    box.replaceChildren(back, el('h1', name), ...(rows.length ? rows : [el('p', 'まだ選択肢がありません。「＋ 選択肢を作る」から追加してください。')]), tools);
  }
  if ($('group').open) showGroup();
}

function openChoice(key, c) {
  if (c.type === 'one') {
    const n = noteOf(c.items[0]);
    return n ? openViewer(n) : editChoice(key, c);
  }
  opened = { key, c };
  showGroup();
  $('group').showModal();
}
function showGroup() {
  const { c } = opened;
  $('groupName').textContent = c.name;
  list($('groupItems'), c.items.map(noteOf).filter(Boolean), 'ファイルがありません。「編集」から追加してください。');
}

function editChoice(key, c) {
  draft = { key, original: c, name: c?.name || '', type: c?.type || 'one', items: c ? c.items.filter(noteOf) : [] };
  $('choiceName').value = draft.name;
  $('choiceType').value = draft.type;
  $('pickQ').value = '';
  $('choiceDel').hidden = !c;
  showChosen();
  showPicker();
  $('choice').showModal();
}
function showChosen() {
  $('chosen').replaceChildren(...draft.items.map((id, i) => {
    const li = el('li', '');
    li.append(el('span', (i + 1) + '. ' + (noteOf(id).title || '無題')),
      btn('↑', () => { move(draft.items, i, -1); showChosen(); }),
      btn('↓', () => { move(draft.items, i, 1); showChosen(); }),
      btn('×', () => { draft.items.splice(i, 1); showChosen(); }));
    if (noteOf(id).image) li.prepend(thumb(noteOf(id)));
    return li;
  }));
  if (!draft.items.length) $('chosen').append(el('li', '下の一覧をタップして追加します。'));
}
function showPicker() {
  const q = norm($('pickQ').value.trim());
  const found = notes.filter(n => norm(n.title + n.category).includes(q))
    .sort((a, b) => a.category.localeCompare(b.category, 'ja') || a.title.localeCompare(b.title, 'ja', { numeric: true }));
  $('pickList').replaceChildren(...found.map(n => {
    const b = btn('', () => {
      if ($('choiceType').value === 'one') draft.items = [n.id];
      else draft.items.push(n.id); // 同じファイルを何度でも追加できる
      showChosen();
    });
    b.append(el('b', n.title || '無題'), el('span', n.category));
    if (n.image) b.prepend(thumb(n));
    const li = el('li', '');
    li.append(b);
    return li;
  }));
}

$('pickQ').oninput = showPicker;
$('choiceType').onchange = () => {
  if ($('choiceType').value === 'one' && draft.items.length > 1) {
    if (confirm('1つにすると、先頭のファイル以外は外れます。よいですか？')) draft.items.length = 1;
    else $('choiceType').value = 'many';
    showChosen();
  }
};
$('choiceSave').onclick = () => {
  const name = $('choiceName').value.trim() || noteOf(draft.items[0])?.title;
  if (!name) return alert('名前を入力してください。');
  const next = { name, type: $('choiceType').value, items: draft.items };
  if (draft.original) Object.assign(draft.original, next);
  else floors[draft.key].push(next);
  $('choice').close();
  saveFloors();
};
$('choiceCancel').onclick = () => $('choice').close();
$('choiceDel').onclick = () => {
  if (!confirm('この選択肢を削除しますか？（ファイル自体は消えません）')) return;
  floors[draft.key] = floors[draft.key].filter(c => c !== draft.original);
  $('choice').close();
  if ($('group').open) $('group').close();
  saveFloors();
};
$('groupClose').onclick = () => $('group').close();
$('groupEdit').onclick = () => editChoice(opened.key, opened.c);

// 別の端末のバックアップから読み込む
function loadFloors(other) {
  const has = Object.values(floors).some(list => list.length);
  if (has && !confirm('階の選択肢も、バックアップの内容に置き換えますか？')) return;
  floors = { 1: [], 2: [], 3: [], all: [], ...other };
  saveFloors();
}
renderFloors();
