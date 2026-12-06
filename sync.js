// Only the explicitly linked private data repository is contacted.
const deviceSync = (() => {
    const statePath='hanzi-sync/progress.json', photoPath=key=>'hanzi-sync/photos/'+key+'.jpg';
    const slot=()=>storeKey+':device-sync';
    let timer, busy=false, repeat=false, message='',netAbort, metaConnection, connected=false, lastSuccess='';
    const same=progressMerge.same, snap=progressMerge.snapshot;
    function config(){try{return JSON.parse(localStorage.getItem(slot()));}catch{return null;}}
    function status(text){message=text;const el=document.getElementById('sync-status');if(el)el.textContent=text;}
    function disconnect(){
        localStorage.removeItem(slot());connected=false;clearTimeout(timer);netAbort?.abort();
        lastSuccess='';status('Dieses Gerät ist getrennt.');
        const old=metaConnection;metaConnection=null;
        old?.then(c=>c.close()).catch(()=>{});
        if(typeof indexedDB!=='undefined')indexedDB.deleteDatabase(slot());
    }
    function metaDB(){
        if(!metaConnection)metaConnection=new Promise((resolve,reject)=>{
            const req=indexedDB.open(slot(),1);
            req.onupgradeneeded=()=>req.result.createObjectStore('checkpoints');
            req.onerror=()=>reject(Error('Der lokale Sync-Speicher ist nicht verfügbar.'));
            req.onsuccess=()=>{const c=req.result;c.onversionchange=()=>{c.close();metaConnection=null;};resolve(c);};
        }).catch(err=>{metaConnection=null;throw err;});
        return metaConnection;
    }
    async function meta(method,key,value){
        const c=await metaDB();
        return new Promise((resolve,reject)=>{
            const tx=c.transaction('checkpoints',method==='get'?'readonly':'readwrite'),object=tx.objectStore('checkpoints');
            const req=method==='put'?object.put(value,key):object[method](key);
            tx.oncomplete=()=>resolve(req.result);
            tx.onabort=()=>reject(Error('Der Sync-Zwischenstand konnte nicht gespeichert werden.'));
        });
    }
    const bytesTo64=bytes=>{
        let string='';for(let i=0;i<bytes.length;i+=16384)string+=String.fromCharCode(...bytes.subarray(i,i+16384));
        return btoa(string);
    };
    function client(cfg,signal){
        const base='https://api.github.com/repos/'+cfg.repo;
        async function api(path,settings={},allowMissing=false){
            const res=await fetch(base+path,{...settings,signal,cache:'no-store',redirect:'error',credentials:'omit',referrerPolicy:'no-referrer',
                headers:{Accept:'application/vnd.github+json',Authorization:'Bearer '+cfg.token,...(settings.body?{'Content-Type':'application/json'}:{})}});
            if(allowMissing&&res.status===404)return null;
            if(!res.ok){
                const errors={401:'GitHub-Token ungültig oder abgelaufen.',403:'GitHub verweigert den Zugriff. Prüfe Token-Berechtigungen und Anfragelimit.',404:'Repository nicht gefunden. Prüfe den Namen und die Freigabe für den Token.',
                    409:'Ein anderes Gerät synchronisiert gerade.',422:'GitHub konnte die Änderung nicht speichern. Prüfe Schreibrecht und Branch-Regeln.',429:'GitHub-Anfragelimit erreicht.'};
                const err=Error(errors[res.status]||'GitHub ist gerade nicht erreichbar ('+res.status+').');err.code=res.status;throw err;
            }
            return res.json();
        }
        return {
            async privateRepo(){
                const repo=await api('');
                if(!repo.private || repo.full_name.toLowerCase()!==cfg.repo.toLowerCase())throw Error('Wähle ein privates Daten-Repository. Es wurden keine Lerndaten gesendet.');
            },
            file:path=>api('/contents/'+path,{},true),
            async content(info){
                if(info.type!=='file'||!(/^[a-f0-9]{40}$/).test(info.sha))throw Error('Ungültige Sync-Datei.');
                const blob=info.encoding==='base64'?info:await api('/git/blobs/'+info.sha);
                if(blob.encoding!=='base64'||typeof blob.content!=='string')throw Error('Sync-Datei konnte nicht gelesen werden.');
                return blob.content.replace(/\s/g,'');
            },
            async put(path,content,sha){
                const response=await api('/contents/'+path,{method:'PUT',body:JSON.stringify({message:'Hanzi Studio synchronisieren',content,...(sha?{sha}:{})})});
                return response.content.sha;
            }
        };
    }
    function remoteDoc(raw){
        const doc=JSON.parse(new TextDecoder().decode(Uint8Array.from(atob(raw),c=>c.charCodeAt(0))));
        if(doc.format!==1||!doc.receipts||Array.isArray(doc.receipts)||typeof doc.receipts!=='object'||
            !validBackup(doc.state)||doc.state.draft!=null)throw Error('Unbekannter oder ungültiger Cloud-Lernstand. Dein Gerät behält seine Daten.');
        return doc;
    }
    function safeToRefresh(){
        const route=location.hash.slice(1);
        if(route==='lernen' || route==='entwurf' || route.startsWith('labor/') || document.querySelector('main details[open] form') && route!=='optionen')return false;
        if(document.activeElement?.matches('input,textarea,select,[contenteditable=true]'))return false;
        return !document.querySelector('main form[data-sync-editing]');
    }
    async function readImages(state,api){
        for(const key of new Set(Object.values(state.photoRefs||{}))){
            if(await readPhoto(key))continue;
            const info=await api.file(photoPath(key));
            if(!info)throw Error('Ein synchronisiertes Foto fehlt im Repository.');
            const data='data:image/jpeg;base64,'+await api.content(info);
            if(!isPhotoData(data))throw Error('Ungültiges Foto im Repository.');
            await photoTransaction('readwrite',s=>s.put(data,key));
        }
    }
    async function sendImages(local,remote,api){
        const known=new Set(Object.values(remote?.photoRefs||{}));
        for(const key of new Set(Object.values(local.photoRefs||{}))){
            if(known.has(key)||await api.file(photoPath(key)))continue;
            const data=await readPhoto(key);
            if(!isPhotoData(data))throw Error('Ein lokales Foto fehlt. Der Upload wurde angehalten.');
            await api.put(photoPath(key),data.slice(23));
        }
    }
    async function exchange(cfg,signal) {
        const api=client(cfg,signal), id=cfg.id;
        const current=()=>!signal.aborted&&config()?.id===id;
        await api.privateRepo();
        const info=await api.file(statePath);
        const marker=db.syncCursor?.id===id?db.syncCursor.sha:null;
        const saved=marker?await meta('get',id+':'+marker):null;
        if(marker&&!saved)throw Error('Der lokale Sync-Zwischenstand fehlt. Trenne das Gerät und verbinde es erneut.');
        if(marker&&!info)throw Error('Die bisherige Sync-Datei fehlt im Repository. Prüfe, ob sie verschoben wurde.');
        const doc=info?(info.sha===marker?saved:remoteDoc(await api.content(info))):{format:1,state:null,receipts:{}};
        const journalKey=id+':send', pending=await meta('get',journalKey);
        if(!current())return;
        const acknowledged=pending && pending.from===marker && doc.receipts[id]===pending.nonce;
        const base=acknowledged?pending.sent:saved?.state;
        const before=snap(db), remote=doc.state;
        const merged=!remote||same(base,remote)?before:same(before,base)?remote:progressMerge.merge(base,before,remote);
        if(!validBackup(merged))throw Error('Die beiden Lernstände lassen sich nicht automatisch zusammenführen. Deine Daten sind weiterhin lokal gespeichert.');
        let nextDoc=doc,sha=info?.sha;
        if(!same(merged,remote)){
            // Resolve an acknowledged write before replacing its retry journal.
            if(acknowledged && marker!==sha){
                if(!await install(cfg,signal,marker,info.sha,doc,before,merged,api))return;
                repeat=true;return;
            }
            await sendImages(merged,remote,api);
            if(!current())return;
            const nonce=crypto.randomUUID();
            await meta('put',journalKey,{from:marker,nonce,sent:before});
            nextDoc={format:1,receipts:{...doc.receipts,[id]:nonce},state:merged};
            sha=await api.put(statePath,bytesTo64(new TextEncoder().encode(JSON.stringify(nextDoc))),info?.sha);
        }
        if(!current())return;
        if(sha!==marker && !await install(cfg,signal,marker,sha,nextDoc,before,merged,api))return;
        if(current()){
            await meta('delete',journalKey);
            lastSuccess=new Date().toLocaleTimeString('de-DE',{hour:'2-digit',minute:'2-digit'});
            status('Synchronisiert um '+lastSuccess+' Uhr.');
        }
    }
    async function install(cfg,signal,oldSha,sha,doc,before,merged,api){
        const changed=!same(before,merged);
        if(changed && !safeToRefresh()){
            status('Cloud-Änderungen bereit. Sie erscheinen, sobald du die Übung oder Eingabe verlässt.');return false;
        }
        await readImages(merged,api);
        const key=cfg.id+':'+sha;
        await meta('put',key,doc);
        if(signal.aborted||config()?.id!==cfg.id)return false;
        if(!same(before,snap(db))||(changed&&!safeToRefresh())){repeat=true;return false;}
        const disk=localStorage.getItem(storeKey);
        if(disk && !same(JSON.parse(disk),db)){repeat=true;return false;}
        // A local draft may depend on a mapping removed elsewhere; reopen casting in that case.
        const next={...merged,draft:db.draft,syncCursor:{id:cfg.id,sha}};
        if(next.draft?.stage===2&&!required(next.draft).every(r=>next.maps[r.id]))next.draft={...next.draft,stage:1};
        localStorage.setItem(storeKey,JSON.stringify(next));
        if(changed){db=next;render();}else db.syncCursor=next.syncCursor;
        if(oldSha&&oldSha!==sha)await meta('delete',cfg.id+':'+oldSha);
        return true;
    }
    function schedule(delay=2400){
        if(!connected)return;
        clearTimeout(timer);timer=setTimeout(run,delay);
    }
    async function run(){
        const cfg=config();if(!cfg||!connected)return;
        if(navigator.onLine===false){status('Offline · Änderungen werden bei Verbindung abgeglichen.');return;}
        if(busy){repeat=true;return;}
        busy=true;repeat=false;
        netAbort=new AbortController();
        const abort=netAbort,deadline=setTimeout(()=>abort.abort(),45000);
        let delay=60000;
        try{
            if(!navigator.locks)throw Error('Für Sync öffne diese App über HTTPS in einem aktuellen Browser.');
            await navigator.locks.request(slot(),{ifAvailable:true},async lock=>{
                if(!lock)return;
                status('Lernstand wird abgeglichen …');await exchange(cfg,abort.signal);
            });
        }catch(err){
            if(config()?.id===cfg.id){
                const msg=err.name==='AbortError'||err instanceof TypeError?'Verbindung unterbrochen. Automatischer neuer Versuch folgt.':err.message;
                status(msg);if(err.code===409||err.code===422)delay=7000+Math.random()*5000;
            }
        }finally{
            clearTimeout(deadline);busy=false;
            if(connected&&!document.hidden)schedule(repeat?1200:delay);
        }
    }
    function panel(){
        const cfg=config();
        return '<details class="setting" id="device-sync" open><summary>Geräte synchronisieren</summary>'+
            (cfg?'<p>Privates GitHub-Repository <b>'+esc(cfg.repo)+'</b></p><div class="actions">'+button('sync-now','Jetzt abgleichen','quiet')+button('sync-off','Dieses Gerät trennen','quiet')+'</div><details><summary>Token erneuern</summary><form id="sync-renew" class="sheet"><label>Neuer GitHub-Token<input name="token" type="password" required autocomplete="off"></label><button class="quiet">Token speichern</button></form></details>':
            '<p>Verbinde auf jedem Gerät dasselbe private GitHub-Repository. Lernkarten, Termine, Lernlabor und Fotos werden beim Lernen und nach Offline-Sitzungen automatisch abgeglichen.</p>'+
            '<ol><li>Erstelle ein <a href="https://github.com/new" target="_blank" rel="noopener noreferrer">privates Repository</a> mit README, z. B. hanzi-fortschritt.</li>'+
            '<li>Erstelle einen <a href="https://github.com/settings/personal-access-tokens/new" target="_blank" rel="noopener noreferrer">Fine-grained Token</a>. Wähle dieses Repository und unter Contents die Berechtigung Read and write.</li></ol>'+
            '<form class="sheet" id="sync-form"><label>Privates Repository<input name="repo" required placeholder="GitHub-Name/hanzi-fortschritt" autocapitalize="none" spellcheck="false"></label>'+
            '<label>GitHub-Token für dieses Gerät<input name="token" type="password" required autocomplete="off" spellcheck="false"></label><small>Der Token wird auf diesem Gerät gespeichert. Entwürfe und Darstellung bleiben gerätespezifisch.</small><button class="primary">Gerät verbinden</button></form>')+
            '<p class="hint" role="status" id="sync-status">'+esc(message || (cfg?'Automatischer Abgleich aktiv.':''))+'</p></details>';
    }
    function bind(){
        on('#sync-now','click',run);
        on('#sync-off','click',()=>{disconnect();settings();});
        on('#sync-renew','submit',async e=>{
            e.preventDefault();
            const form=e.currentTarget,old=config();
            if(!old)return;
            const next={...old,token:form.elements.token.value.trim()};
            try {
                await client(next,AbortSignal.timeout(25000)).privateRepo();
                if(config()?.id!==old.id||!form.isConnected)return;
                localStorage.setItem(slot(),JSON.stringify(next));message='Token aktualisiert.';settings();schedule(0);
            }catch(err){status(err.message);}
        });
        on('#sync-form','submit',async e=>{
            e.preventDefault();
            const form=e.currentTarget,repo=form.elements.repo.value.trim(),token=form.elements.token.value.trim();
            if(!/^[\w-]+\/[\w.-]+$/.test(repo)||['.','..'].includes(repo.split('/')[1])||!token){status('Gib den Repository-Namen als Benutzer/Repository und deinen Token ein.');return;}
            const cfg={repo,token,id:crypto.randomUUID()};
            form.querySelector('button').disabled=true;
            status('Privates Repository wird geprüft …');
            try{
                await client(cfg,AbortSignal.timeout(25000)).privateRepo();
                if(!form.isConnected)return;
                localStorage.setItem(slot(),JSON.stringify(cfg));connected=true;
                message='Gerät verbunden.';settings();schedule(0);
            }catch(err){status(err.message);form.querySelector('button').disabled=false;}
        });
    }
    function start(){
        connected=!!config();
        const wake=()=>{if(!document.hidden)schedule(200);};
        window.addEventListener('online',wake);window.addEventListener('focus',wake);
        window.addEventListener('hashchange',wake);document.addEventListener('visibilitychange',wake);
        window.addEventListener('offline',()=>{if(connected)status('Offline · Änderungen werden später abgeglichen.');});
        window.addEventListener('storage',e=>{if(e.key===slot()){
            netAbort?.abort();connected=!!config();if(location.hash==='#optionen')settings();wake();
        }});
        document.addEventListener('input',e=>{const form=e.target.closest?.('main form');if(form)form.dataset.syncEditing='true';});
        wake();
    }
    return {panel,bind,start,schedule,disconnect};
})();
