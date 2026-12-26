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
      await dbRun('readwrite', s => s.put(o ? { ...n, rec: o.rec, nomi: o.nomi, image: o.image || n.image } : n));
    }
    notes = await dbRun('readonly', s => s.getAll());
    render();
    alert('読み込みました。');
  } catch (err) {
    alert('読み込めませんでした。ファイルを確認してください。');
  } finally {
    e.target.value = '';
  }
};
$('export').onclick = async () => {
  const name = 'mondo-backup-' + new Date().toISOString().slice(0, 10) + '.json';
  const file = new File([JSON.stringify({ notes })], name, { type: 'application/json' });
  if (navigator.canShare?.({ files: [file] })) return navigator.share({ files: [file] }).catch(() => {});
  const a = Object.assign(document.createElement('a'), { href: URL.createObjectURL(file), download: name });
  a.click();
};
