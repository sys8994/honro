const storeName = 'draft';
const draftKey = legacy => legacy?'four-characters':'four-characters-sodan-v7';

export function openSessionStore() {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open('honro-hce', 1);
    request.onupgradeneeded = () => request.result.createObjectStore(storeName);
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
    request.onblocked = () => reject(new Error('다른 탭에서 임시 저장소를 사용 중입니다.'));
  });
}

export function readDraft(db,legacy=false) {
  return new Promise((resolve, reject) => {
    const request = db.transaction(storeName).objectStore(storeName).get(draftKey(legacy));
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
}

export function writeDraft(db, text, legacy=false) {
  return new Promise((resolve, reject) => {
    // A single durable write owns the four sessions together. A failed
    // transaction leaves the previous record readable.
    const transaction = db.transaction(storeName, 'readwrite', {durability: 'strict'});
    transaction.oncomplete = resolve;
    transaction.onabort = () => reject(transaction.error ?? new Error('임시 저장이 취소됐습니다.'));
    transaction.objectStore(storeName).put(text, draftKey(legacy));
  });
}
