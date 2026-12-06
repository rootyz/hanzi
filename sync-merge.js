// Merge local changes since the last common snapshot onto the current remote state.
const progressMerge = (() => {
    function same(a,b) {
        if(a===b)return true;
        if(!a||!b||typeof a!=='object'||typeof b!=='object'||Array.isArray(a)!==Array.isArray(b))return false;
        const keys=Object.keys(a).filter(k=>a[k]!==undefined);
        return keys.length===Object.keys(b).filter(k=>b[k]!==undefined).length && keys.every(k=>Object.hasOwn(b,k)&&same(a[k],b[k]));
    }
    const dict = x => x && typeof x === 'object' && !Array.isArray(x);
    const keys = (...objects) => new Set(objects.flatMap(o => Object.keys(o || {})));
    function fields(base, local, remote, combine) {
        const out=Object.create(null);
        for(const k of keys(base,local,remote)){
            const get=o=>o && Object.hasOwn(o,k)?o[k]:undefined;
            const value=combine(get(base),get(local),get(remote),k);
            if(value!==undefined)out[k]=value;
        }
        return out;
    }
    function change(base,l,r,initial) {
        if(same(l,base))return r;
        if(same(r,base)||same(l,r))return l;
        if(base!==undefined && (l===undefined || r===undefined))return undefined;
        if(dict(l)&&dict(r))return fields(base,l,r,(b,x,y)=>change(b,x,y,initial));
        return initial ? r??l : l??r;
    }
    const by=(list,key)=>Object.fromEntries((list||[]).map(x=>[key(x),x]));
    function events(local,remote) {
        const found=new Map();
        for(const group of [remote,local]){
            const occurrences=new Map();
            for(const e of group||[]){
                const signature=JSON.stringify(e);
                const n=(occurrences.get(signature)||0)+1; occurrences.set(signature,n);
                found.set(e.id||signature+'/'+n,e);
            }
        }
        return [...found.values()].sort((a,b)=>a.day.localeCompare(b.day)||(a.at||0)-(b.at||0));
    }
    const expKey=e=>e.id||JSON.stringify([e.start,e.name,e.items.map(w=>[w.term,w.group]).sort()]);
    function experiment(b,l,r,initial){
        if(!l||!r||same(l,b)||same(r,b))return change(b,l,r,initial);
        const ahead=l.stage>r.stage?l:r, other=ahead===l?r:l;
        const items=ahead.items.map(w=>{
            const second=other.items.find(x=>x.term===w.term);
            const scores=[...w.scores];
            for(const [i,v] of (second?.scores||[]).entries())scores[i]??=v;
            return {...w,scores};
        });
        let stage=ahead.stage;const finished=[...ahead.finished];
        if(stage<5&&items.every(w=>w.scores[stage]!=null)){finished[stage]=localDay(Date.now());stage++;}
        return {...ahead,stage,finished,items};
    }
    function merge(base,local,remote) {
        const initial=!base, b=base||{}, pick=(o,l,r)=>change(o,l,r,initial);
        const out={version:1,draft:null};
        out.maps=fields(b.maps,local.maps,remote.maps,pick);
        for(const type of ['photoRefs','mappingCourses']){
            const entries=fields(b[type],local[type],remote[type],pick);
            for(const k of Object.keys(entries))if(!Object.hasOwn(out.maps,k))delete entries[k];
            if(Object.keys(entries).length)out[type]=entries;
        }
        const films=s=>by(s.films,f=>f.id);
        out.films=Object.values(fields(films(b),films(local),films(remote),pick))
            .sort((a,b)=>(b.created||0)-(a.created||0)||a.id.localeCompare(b.id));
        out.schedule=fields(b.schedule,local.schedule,remote.schedule,(o,l,r)=>{
            if(l&&r&&!same(l,o)&&!same(r,o)){
                const time=s=>s.reviewedAt??s.due-(s.days?86400000*s.days:300000);
                return time(l)>time(r)?l:r;
            }
            return pick(o,l,r);
        });
        const activity=fields(b.activity,local.activity,remote.activity,(o,l,r)=>{
            if(!l||!r)return pick(o,l,r);
            // Before pairing, devices may contain copies of the same historical totals.
            if(initial)return l.ratings>r.ratings?l:r;
            return Object.fromEntries(['ratings','first','hits'].map(k=>[k,r[k]+Math.max(0,l[k]-(o?.[k]||0))]));
        });
        if(Object.keys(activity).length)out.activity=activity;
        if(local.lab||remote.lab){
            const exps=s=>by(s.lab?.experiments,expKey);
            out.lab={events:events(local.lab?.events,remote.lab?.events),
                experiments:Object.values(fields(exps(b),exps(local),exps(remote),(o,l,r)=>experiment(o,l,r,initial)))
                    .sort((a,b)=>a.start.localeCompare(b.start))};
        }
        pruneReviewState(out);
        return out;
    }
    function snapshot(state) {
        const out={version:1,draft:null,films:state.films,maps:state.maps,schedule:state.schedule||{}};
        for(const k of ['photoRefs','mappingCourses','activity','lab'])if(state[k])out[k]=state[k];
        return structuredClone(out);
    }
    return {merge,snapshot,same,expKey};
})();
