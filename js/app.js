if ('serviceWorker' in navigator) {
  navigator.serviceWorker.register('sw.js').catch(err => console.error('SW登録に失敗', err));
}
// 保存データを消されにくくする
navigator.storage?.persist?.();
