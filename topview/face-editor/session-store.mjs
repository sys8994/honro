const storeName = 'draft';
// Each Sodan basis retains its own draft. Boolean arguments remain compatible
// with the previous R3/V7 store API.
const oldDraftKey = mode => mode===true||mode==='legacy'?'four-characters':
  mode===false||mode==='v7'?'four-characters-sodan-v7':
  mode==='r6'?'four-characters-sodan-f03-r6':'four-characters-sodan-f03-user-r2';

const draftKey=(mode,scope)=>oldDraftKey(mode)+(scope?':'+scope:'');

export function openSessionStore() {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open('honro-hce', 1);
    request.onupgradeneeded = () => request.result.createObjectStore(storeName);
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
    request.onblocked = () => reject(new Error('다른 탭에서 임시 저장소를 사용 중입니다.'));
  });
}

export function readDraft(db,mode='f03',scope='') {
  return new Promise((resolve, reject) => {
    const request = db.transaction(storeName).objectStore(storeName).get(draftKey(mode,scope));
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
}

export function writeDraft(db, text, mode='f03',scope='') {
  return new Promise((resolve, reject) => {
    // A single durable write owns the four sessions together. A failed
    // transaction leaves the previous record readable.
    const transaction = db.transaction(storeName, 'readwrite', {durability: 'strict'});
    transaction.oncomplete = resolve;
    transaction.onabort = () => reject(transaction.error ?? new Error('임시 저장이 취소됐습니다.'));
    transaction.objectStore(storeName).put(text, draftKey(mode,scope));
  });
}
