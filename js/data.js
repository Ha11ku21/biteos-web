// データの読み込みとバックアップ（端末内だけで処理し、送信しない）
$('import').onchange = async e => {
  try {
    const data = JSON.parse(await e.target.files[0].text());
    if (!Array.isArray(data.notes)) throw new Error('形式が違います');
    if (!confirm(data.notes.length + '件を読み込みます。同じメモは上書きされます。')) return;
    for (const n of data.notes) await dbRun('readwrite', s => s.put(n));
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
