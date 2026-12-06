// The learning state stores only small references. Picture bytes live in IndexedDB.
let photoConnection;
function openPhotoStore() {
    if (!photoConnection) photoConnection = new Promise((resolve,reject) => {
        const request = indexedDB.open(storeKey + ':photos', 1);
        request.onupgradeneeded = () => request.result.createObjectStore('pictures');
        request.onerror = () => reject(request.error);
        request.onsuccess = () => {
            const connection = request.result;
            connection.onversionchange = () => { connection.close(); photoConnection = null; };
            resolve(connection);
        };
    }).catch(err => { photoConnection = null; throw err; });
    return photoConnection;
}
async function photoTransaction(mode, work) {
    const connection = await openPhotoStore();
    return new Promise((resolve,reject) => {
        const tx = connection.transaction('pictures', mode);
        const result = work(tx.objectStore('pictures'));
        tx.oncomplete = () => resolve(result?.result);
        tx.onabort = () => reject(tx.error || new Error('Fotospeicher nicht verfügbar.'));
    });
}
const readPhoto = key => photoTransaction('readonly', s => s.get(key));
function newPhotoKey() {
    return Array.from(crypto.getRandomValues(new Uint8Array(16)), b => b.toString(16).padStart(2,'0')).join('');
}
function dropPhotos(keys) {
    if (!keys.length) return Promise.resolve();
    return photoTransaction('readwrite', store => { for (const key of keys) store.delete(key); });
}
function photoType(type) { return ['actor','set','prop'].includes(type); }
function photoField(type) {
    if (!photoType(type)) return '';
    return '<div class="photo-picker"><label>Foto (optional)<input type="file" data-image-file accept="image/*"></label>' +
        '<img class="photo-preview" alt="Fotovorschau" hidden><button class="quiet" data-image-remove type="button" hidden>Foto entfernen</button>' +
        '<small class="hint" data-image-state role="status"></small></div>';
}
async function shrinkPhoto(file) {
    const url = URL.createObjectURL(file);
    try {
        const img = new Image();
        await new Promise((resolve,reject) => { img.onload=resolve; img.onerror=reject; img.src=url; });
        const ratio = Math.min(1, 800 / Math.max(img.naturalWidth,img.naturalHeight));
        const canvas = document.createElement('canvas');
        canvas.width = Math.max(1,Math.round(img.naturalWidth*ratio));
        canvas.height = Math.max(1,Math.round(img.naturalHeight*ratio));
        const ctx = canvas.getContext('2d');
        ctx.fillStyle = '#fff'; ctx.fillRect(0,0,canvas.width,canvas.height);
        ctx.drawImage(img,0,0,canvas.width,canvas.height);
        const data = canvas.toDataURL('image/jpeg',0.8);
        if (!isPhotoData(data)) throw Error();
        return data;
    } finally { URL.revokeObjectURL(url); }
}
function isPhotoData(data) {
    return typeof data === 'string' && data.startsWith('data:image/jpeg;base64,/9j/') &&
        /^[A-Za-z0-9+/]+={0,2}$/.test(data.slice(23)) && data.slice(23).length % 4 === 0;
}
function bindPhotoField(form, existingKey) {
    const picker = form?.querySelector('.photo-picker');
    if (!picker) return;
    const file = picker.querySelector('[data-image-file]'), img = picker.querySelector('img');
    const remove = picker.querySelector('[data-image-remove]'), status = picker.querySelector('[data-image-state]');
    const state = form.photoField = {change:undefined, busy:false};
    let ticket = 0;
    function preview(data) {
        img.hidden = !data; remove.hidden = !data;
        if (data) img.src=data; else img.removeAttribute('src');
    }
    function reset() {
        const revision = ++ticket;
        state.change=undefined; state.busy=false; file.value=''; status.textContent=''; preview(null);
        const key = existingKey?.();
        if (key) readPhoto(key).then(data => {
            if (revision === ticket) preview(data);
        }).catch(() => { if (revision === ticket) status.textContent='Gespeichertes Foto konnte nicht geladen werden.'; });
    }
    state.reset=reset; reset();
    file.onchange = async () => {
        const picked=file.files?.[0]; if (!picked) return;
        const revision=++ticket; state.busy=true; status.textContent='Foto wird vorbereitet …';
        try {
            const data=await shrinkPhoto(picked);
            if (revision !== ticket) return;
            state.change=data; preview(data); status.textContent='Foto bereit zum Speichern.';
        } catch {
            if (revision !== ticket) return;
            file.value=''; status.textContent='Dieses Bild konnte nicht geöffnet werden. Versuche ein JPG, PNG oder WebP.';
        } finally { if (revision === ticket) state.busy=false; }
    };
    remove.onclick = () => {
        ++ticket; state.change=null; state.busy=false; file.value=''; preview(null);
        status.textContent='Das Foto wird beim Speichern entfernt.';
    };
}
function mappingPhoto(id, maps) {
    if (db.maps[id] !== maps[id] || !db.photoRefs?.[id]) return '';
    return '<img class="cast-photo" hidden data-still="' + attr(db.photoRefs[id]) + '" alt="Foto zu ' + attr(maps[id]) + '">';
}
function showCastPhotos() {
    const loads = new Map();
    for (const img of all('[data-still]')) {
        const key=img.dataset.still;
        if (!loads.has(key)) loads.set(key,readPhoto(key));
        loads.get(key).then(data => {
            if (data && img.isConnected) { img.src = data; img.hidden=false; }
        }).catch(() => {});
    }
}
// Commit the reference and mapping together after the new, immutable picture is durable.
function commitMapping(form, id, mutate, done) {
    const state = form.photoField;
    if (state?.busy) { announce('Das Foto wird noch vorbereitet.'); return; }
    const change=state?.change, previous=db.photoRefs?.[id];
    const commit = next => {
        const before=structuredClone(db);
        mutate();
        if (next) (db.photoRefs ||= {})[id]=next;
        else if (change===null && db.photoRefs) delete db.photoRefs[id];
        if (!save()) { db=before; return false; }
        if (previous && change!==undefined && !Object.values(db.photoRefs||{}).includes(previous))
            dropPhotos([previous]).catch(() => announce('Das alte Bild konnte nicht aus dem Fotospeicher entfernt werden.'));
        done(); return true;
    };
    if (typeof change !== 'string') { commit(null); return; }
    const next=newPhotoKey(), owner=db;
    state.busy=true; form.inert=true;
    photoTransaction('readwrite',s=>s.put(change,next)).then(() => {
        if (form.isConnected && db===owner && commit(next)) return;
        return dropPhotos([next]);
    }).catch(() => announce('Foto konnte nicht gespeichert werden. Prüfe den freien Browserspeicher.'))
      .finally(() => { state.busy=false; form.inert=false; });
}
async function backupWithPhotos() {
    const snapshot=structuredClone(db);
    delete snapshot.syncCursor;
    const keys=[...new Set(Object.values(snapshot.photoRefs || {}))];
    if (keys.length) {
        snapshot.photoData={};
        await Promise.all(keys.map(async key => {
            const data=await readPhoto(key);
            if (!isPhotoData(data)) throw Error('Foto fehlt');
            snapshot.photoData[key]=data;
        }));
    }
    return snapshot;
}
async function restoreWithPhotos(snapshot, stillCurrent) {
    const images=snapshot.photoData || {}, refs=snapshot.photoRefs || {};
    const entries=Object.entries(refs);
    const records=[], nextRefs={};
    for (const [id,oldKey] of entries) {
        const data=images[oldKey];
        if (!isPhotoData(data)) throw Error('Ungültige Fotodaten');
        const key=newPhotoKey(); nextRefs[id]=key; records.push([key,data]);
    }
    if (records.length) await photoTransaction('readwrite',store => {
        for (const [key,data] of records) store.put(data,key);
    });
    const old=db, oldKeys=Object.values(old.photoRefs || {});
    try {
        if (!stillCurrent()) throw Error('Ansicht gewechselt');
        delete snapshot.photoData;
        if (entries.length) snapshot.photoRefs=nextRefs;
        delete snapshot.syncCursor;
        if (old.syncCursor) snapshot.syncCursor=old.syncCursor;
        db=snapshot;
        if (!save()) { db=old; throw Error('Speicher voll'); }
    } catch(err) { await dropPhotos(records.map(([key])=>key)); throw err; }
    try { await dropPhotos(oldKeys); return true; } catch { return false; }
}
