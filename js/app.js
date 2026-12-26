// オフライン起動用の Service Worker を登録
if ('serviceWorker' in navigator) {
  navigator.serviceWorker.register('sw.js').catch(err => console.error('SW登録に失敗', err));
}
