// 端末内の保存（IndexedDB）
const dbReady = new Promise((resolve, reject) => {
  const req = indexedDB.open('biteos', 1);
  req.onupgradeneeded = () => req.result.createObjectStore('notes', { keyPath: 'id' });
  req.onsuccess = () => resolve(req.result);
  req.onerror = () => reject(req.error);
});
async function dbRun(mode, action) {
  const db = await dbReady;
  return new Promise((resolve, reject) => {
    const tx = db.transaction('notes', mode);
    const req = action(tx.objectStore('notes'));
    tx.oncomplete = () => resolve(req.result);
    tx.onabort = () => reject(tx.error);
  });
}
