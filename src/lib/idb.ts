const DB_NAME = "halve";
const STORE = "audio";

let database: Promise<IDBDatabase> | null = null;

function openDb() {
  if (!database) {
    database = new Promise((resolve, reject) => {
      const request = indexedDB.open(DB_NAME, 1);
      request.onupgradeneeded = () => {
        if (!request.result.objectStoreNames.contains(STORE)) {
          request.result.createObjectStore(STORE);
        }
      };
      request.onsuccess = () => resolve(request.result);
      request.onerror = () => {
        database = null;
        reject(request.error ?? new Error("Storage unavailable on this device."));
      };
    });
  }
  return database;
}

function wait(tx: IDBTransaction) {
  return new Promise<void>((resolve, reject) => {
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error ?? new Error("Couldn't save audio on this device."));
    tx.onabort = () => reject(tx.error ?? new Error("Saving was interrupted."));
  });
}

export async function idbPut(key: string, value: Blob) {
  const db = await openDb();
  const tx = db.transaction(STORE, "readwrite");
  tx.objectStore(STORE).put(value, key);
  await wait(tx);
}

export async function idbGet(key: string) {
  const db = await openDb();
  const tx = db.transaction(STORE, "readonly");
  const request = tx.objectStore(STORE).get(key);
  const value = await new Promise<Blob | undefined>((resolve, reject) => {
    request.onsuccess = () => resolve(request.result as Blob | undefined);
    request.onerror = () => reject(request.error ?? new Error("Couldn't read saved audio."));
  });
  await wait(tx);
  return value ?? null;
}

export async function idbDel(key: string) {
  const db = await openDb();
  const tx = db.transaction(STORE, "readwrite");
  tx.objectStore(STORE).delete(key);
  await wait(tx);
}

export async function idbClear() {
  const db = await openDb();
  const tx = db.transaction(STORE, "readwrite");
  tx.objectStore(STORE).clear();
  await wait(tx);
}
