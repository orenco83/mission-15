"use strict";
// Phase 2 compatibility window. The legacy value is the synchronous commit
// record. Never resurrect a removed profile or replace newer legacy data.
var MissionDB;
(function (MissionDB) {
    const store = "profiles";
    let pending = Promise.resolve();
    function connect() {
        return new Promise((resolve, reject) => {
            const request = indexedDB.open("mission15-history", 1);
            request.onupgradeneeded = () => request.result.createObjectStore(store);
            request.onsuccess = () => resolve(request.result);
            request.onerror = () => reject(request.error);
        });
    }
    async function transaction(key, remove, validate) {
        const db = await connect();
        try {
            await new Promise((resolve, reject) => {
                const tx = db.transaction(store, "readwrite");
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
                        if (current.result?.version === 1 && current.result.history === raw)
                            return;
                        table.put({ version: 1, history: raw }, key);
                        const check = table.get(key);
                        check.onsuccess = () => {
                            if (check.result?.history !== raw || check.result.version !== 1)
                                tx.abort();
                        };
                    }
                    catch {
                        tx.abort();
                    }
                };
            });
        }
        finally {
            db.close();
        }
    }
    function enqueue(key, remove, validate) {
        const next = pending.then(() => transaction(key, remove, validate));
        pending = next.catch(() => { });
        return next;
    }
    function migrate(key, validate) {
        return enqueue(key, false, validate);
    }
    MissionDB.migrate = migrate;
    function rollback(key) {
        return enqueue(key, true, () => { });
    }
    MissionDB.rollback = rollback;
    async function read(key) {
        await pending;
        const db = await connect();
        try {
            return await new Promise((resolve, reject) => {
                const request = db.transaction(store).objectStore(store).get(key);
                request.onerror = () => reject(request.error);
                request.onsuccess = () => resolve(request.result?.version === 1 ? request.result.history : null);
            });
        }
        finally {
            db.close();
        }
    }
    MissionDB.read = read;
})(MissionDB || (MissionDB = {}));
