// データの読み込みとバックアップ（端末内だけで処理し、送信しない）
$('import').onchange = async e => {
  try {
    const data = JSON.parse(await e.target.files[0].text());
    if (!Array.isArray(data.notes)) throw new Error('形式が違います');
    if (!confirm(data.notes.length + '件を読み込みます。同じメモは上書きされます。')) return;
    const old = new Map((await dbRun('readonly', s => s.getAll())).map(n => [n.id, n]));
    // 前回の中身が空のワインは削除する（書き込んだものは残す）
    for (const id of data.remove || []) {
      const o = old.get(id);
      if (o && !o.body.replace(/【[^】]+】/g, '').trim()) await dbRun('readwrite', s => s.delete(id));
    }
    // 自分で付けたチェックと写真は残す
    for (const n of data.notes) {
      const o = old.get(n.id);
      await dbRun('readwrite', s => s.put(o ? { ...n, rec: o.rec, nomi: o.nomi, image: o.image || n.image, images: o.image ? o.images : n.images } : n));
    }
    notes = await dbRun('readonly', s => s.getAll());
    render();
    if (data.memo) mergeMemo(data.memo);
    if (data.floors) loadFloors(data.floors);
    alert('読み込みました。');
  } catch (err) {
    alert('読み込めませんでした。ファイルを確認してください。');
  } finally {
    e.target.value = '';
  }
};
// バックアップ：ファイルを作ってから、保存方法を選ぶ
let backupUrl = '';
$('export').onclick = async () => {
  const box = $('backup');
  box.textContent = 'バックアップを作成中…';
  try {
    const all = await dbRun('readonly', s => s.getAll());
    const name = 'mondo-backup-' + new Date().toISOString().slice(0, 10) + '.json';
    const file = new File([JSON.stringify({ notes: all, memo, floors })], name, { type: 'application/json' });
    const status = el('p', all.length + '件（' + (file.size / 1048576).toFixed(1) + 'MB）を用意しました。下から保存してください。');
    URL.revokeObjectURL(backupUrl);
    backupUrl = URL.createObjectURL(file);
    const link = Object.assign(el('a', 'ダウンロードして保存'), { href: backupUrl, download: name, className: 'chipbtn' });
    box.replaceChildren(status, link);
    if (navigator.canShare?.({ files: [file] })) {
      const share = Object.assign(el('button', '共有して保存（iPhone向け）'), { className: 'chipbtn' });
      share.onclick = () => navigator.share({ files: [file] }).catch(e => {
        if (e.name !== 'AbortError') status.textContent = '共有できませんでした（' + e.name + '）。ダウンロードを使ってください。';
      });
      box.append(share);
    }
  } catch (e) {
    box.textContent = '作成できませんでした（' + e.name + '）。';
  }
};
