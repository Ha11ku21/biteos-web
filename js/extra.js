// やること・自由メモ（この端末に保存。バックアップにも含まれる）
let memo = { tasks: [], free: '' };
try { memo = JSON.parse(localStorage.getItem('mondo-memo')) || memo; } catch (e) { console.error(e); }
function saveMemo() {
  try { localStorage.setItem('mondo-memo', JSON.stringify(memo)); }
  catch (e) { alert('メモを保存できませんでした。'); }
  showMemo();
}
function showMemo() {
  const left = memo.tasks.filter(t => !t.done);
  const lines = left.slice(0, 3).map(t => el('span', '・' + t.text));
  if (left.length > 3) lines.push(el('small', '他' + (left.length - 3) + '件'));
  $('memoBtn').replaceChildren(...(lines.length ? lines : [el('span', '✎ メモ')]));
  $('tasks').replaceChildren(...memo.tasks.map((t, i) => {
    const box = Object.assign(el('input', ''), { type: 'checkbox', checked: t.done });
    box.onchange = () => { t.done = box.checked; saveMemo(); };
    const label = el('label', '');
    label.append(box, el('span', t.text));
    const del = el('button', '削除');
    del.onclick = () => { memo.tasks.splice(i, 1); saveMemo(); };
    const li = el('li', '');
    li.append(label, del);
    return li;
  }));
}
function addTask() {
  const text = $('task').value.trim();
  if (!text) return;
  memo.tasks.push({ text, done: false });
  $('task').value = '';
  saveMemo();
}
// 読み込んだメモは、今の内容を消さずに足す
function mergeMemo(other) {
  (other.tasks || []).forEach(t => { if (!memo.tasks.some(m => m.text === t.text)) memo.tasks.push(t); });
  if (!memo.free) memo.free = other.free || '';
  $('free').value = memo.free;
  saveMemo();
}
$('memoBtn').onclick = () => $('memo').showModal();
$('memoClose').onclick = () => $('memo').close();
$('taskAdd').onclick = addTask;
$('task').onkeydown = e => { if (e.key === 'Enter' && !e.isComposing) addTask(); };
$('free').value = memo.free;
$('free').oninput = () => { memo.free = $('free').value; saveMemo(); };
showMemo();

// 画面を暗くしない（Wake Lock）
let lock = null, asking = false;
async function keepAwake() {
  const state = $('awakeState');
  if (!('wakeLock' in navigator)) { state.textContent = 'この端末では使えません。'; return; }
  if (!$('awake').checked) {
    await lock?.release().catch(() => {});
    lock = null;
    state.textContent = 'オフ';
    return;
  }
  if (document.hidden || asking || (lock && !lock.released)) return;
  asking = true;
  try {
    lock = await navigator.wakeLock.request('screen');
    state.textContent = '有効です';
  } catch (e) {
    state.textContent = '有効にできませんでした。画面をタップすると再試行します。';
  }
  asking = false;
}
try { $('awake').checked = localStorage.getItem('mondo-awake') !== 'off'; } catch (e) { $('awake').checked = true; }
$('awake').onchange = () => {
  try { localStorage.setItem('mondo-awake', $('awake').checked ? 'on' : 'off'); } catch (e) { console.error(e); }
  keepAwake();
};
document.addEventListener('visibilitychange', keepAwake);
document.addEventListener('click', e => { if (e.target.id !== 'awake') keepAwake(); });
keepAwake();
