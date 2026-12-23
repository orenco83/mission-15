// Phase 2 compatibility window. The legacy value is the synchronous commit
// record. Never resurrect a removed profile or replace newer legacy data.
namespace MissionDB {
  const store = "profiles";
  let pending: Promise<void> = Promise.resolve();
  function connect(): Promise<IDBDatabase> {
    return new Promise((resolve,reject)=>{
      const request = indexedDB.open("mission15-history",1);
      request.onupgradeneeded = () => request.result.createObjectStore(store);
      request.onsuccess = () => resolve(request.result);
      request.onerror = () => reject(request.error);
    });
  }

  async function transaction(key:string, remove:boolean, validate:(text:string)=>unknown) {
    const db = await connect();
    try {
      await new Promise<void>((resolve,reject)=>{
        const tx = db.transaction(store,"readwrite");
        const table = tx.objectStore(store);
        tx.oncomplete = () => resolve();
        tx.onabort = () => reject(tx.error);
        const current = table.get(key);
        current.onsuccess = () => {
          try {
            const raw = localStorage.getItem(key);
            if (remove || raw === null) {
              table.delete(key);
              return;
            }
            validate(raw);
            if (current.result?.version === 1 && current.result.history === raw) return;
            table.put({version:1, history:raw},key);
            const check = table.get(key);
            check.onsuccess = () => {
              if (check.result?.history !== raw || check.result.version !== 1) tx.abort();
            };
          } catch { tx.abort(); }
        };
      });
    } finally { db.close(); }
  }

  function enqueue(key:string,remove:boolean,validate:(text:string)=>unknown) {
    const next = pending.then(()=>transaction(key,remove,validate));
    pending = next.catch(()=>{});
    return next;
  }
  export function migrate(key:string,validate:(text:string)=>unknown) {
    return enqueue(key,false,validate);
  }
  export function rollback(key:string) {
    return enqueue(key,true,()=>{});
  }
  export async function read(key:string) {
    await pending;
    const db = await connect();
    try {
      return await new Promise<string|null>((resolve,reject)=>{
        const request = db.transaction(store).objectStore(store).get(key);
        request.onerror = () => reject(request.error);
        request.onsuccess = () => resolve(request.result?.version === 1 ? request.result.history : null);
      });
    } finally { db.close(); }
  }
}
