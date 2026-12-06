const lab = (() => {
    const labels = {sprechen:'Gespräch', hoeren:'Tontraining', schreiben:'Schreiben', experiment:'Lernexperiment'};
    const speakGrades = {free:'Frei gesagt', hint:'Mit Hinweis gesagt', missed:'Erst nach dem Aufdecken'};
    const today = () => localDay(Date.now());
    const state = () => db.lab || {events:[], experiments:[]};
    const link = (mode, caption) => '<a class="button quiet" href="#labor/' + mode + '">' + esc(caption) + '</a>';
    const option = (v, s) => '<option value="' + attr(v) + '">' + esc(s) + '</option>';
    const disabled = (id, yes) => { $(id).disabled = yes; };
    let cleanup = () => {};
    let selectedPool = 'all';
    function leave() { cleanup(); cleanup = () => {}; }
    function commit(change) {
        const previous = db.lab;
        const next = structuredClone(state());
        change(next);
        db.lab = next;
        if (save()) return true;
        if (previous) db.lab = previous; else delete db.lab;
        return false;
    }
    function record(kind,key,result,extra={}) {
        return commit(s => s.events.push({id:newPhotoKey(),at:Date.now(),kind,key,result,day:today(),...extra}));
    }
    function shuffled(items) {
        const a = [...items];
        for (let i=a.length-1;i>0;i--) {
            const j=Math.floor(Math.random()*(i+1));
            [a[i],a[j]]=[a[j],a[i]];
        }
        return a;
    }
    function page(mode,html) {
        leave();
        write('<section class="widesheet lab"><a class="back link" href="#labor">← Lernlabor</a>' +
            title('Lernlabor',labels[mode]) + html + '</section>');
    }
    function catalog() {
        const starter = labLessons.map(l => ({...l, key:l.term}));
        const mine = db.films.map(f => {
            const builtin = labLessons.find(l => l.term === f.term);
            const scenes = f.situations || builtin?.scenes;
            if (!scenes?.length) return null;
            return {term:f.term, meaning:f.meaning, py:f.chars.map(c=>pinyinLabel(c.py)).join(' '),
                scenes, key:f.term, hint:f.script, course:f.course, own:true};
        }).filter(Boolean);
        return {mine,starter};
    }
    function poolChoices() {
        const {mine}=catalog();
        const phases=[...new Set(mine.map(w=>w.course?.phase).filter(Boolean))].sort((a,b)=>a-b);
        return [['all','Archiv und Startwortschatz'],['mine','Nur mein Archiv'],['starter','Nur Startwortschatz'],...phases.map(n=>[String(n),'Archiv · Phase '+n])];
    }
    function pool(which) {
        const {mine,starter}=catalog();
        const words=which==='all' ? [...mine,...starter] : which==='starter' ? starter : mine.filter(w=>which==='mine' || String(w.course?.phase)===which);
        return [...new Map(words.slice().reverse().map(w=>[w.term,w])).values()].reverse();
    }
    function poolForm() {
        const choices=poolChoices();
        if (!choices.some(([key])=>key===selectedPool)) selectedPool='all';
        return '<label>Wortauswahl<select id="lab-pool">'+choices.map(([key,name])=>option(key,name)).join('')+'</select></label>';
    }
    function bindPool(refresh) {
        $('#lab-pool').value=selectedPool;
        on('#lab-pool','change',e=>{selectedPool=e.target.value;refresh();});
    }
    function available(kind, words, gap) {
        const events=state().events.filter(e=>e.kind===kind);
        const latest=new Map(events.map(e=>[e.key,e]));
        return shuffled(words).filter(w=>{
            const last=latest.get(w.key);
            return !last || today()>=dayOffset(last.day,gap(last));
        }).sort((a,b)=>{
            const priority=w=>{const e=latest.get(w.key);return !e?1:e.result==='missed'?0:2;};
            return priority(a)-priority(b);
        });
    }
    function sceneEditor(f) {
        const initial=f.situations || labLessons.find(w=>w.term===f.term)?.scenes || [];
        return '<details class="setting"><summary>Gesprächssituationen bearbeiten</summary><form id="lab-scenes" class="sheet"><p class="hint">Mit einer Situation kannst du dieses Wort laut üben. Zwei weitere Situationen an Position 3 und 4 sind für die späteren Tests reserviert.</p>'+
            ['Erste Übung','Zweite Übung','Test nach 7 Tagen','Test nach 21 Tagen'].map((label,i)=>'<fieldset><legend>'+label+'</legend>'+
                textInput('Situation auf Deutsch','name="prompt'+i+'"',initial[i]?.[0],'maxlength="500"')+
                textInput('Mögliche Antwort auf Mandarin','lang="zh" name="model'+i+'"',initial[i]?.[1],'maxlength="300"')+'</fieldset>').join('')+
            '<button class="quiet">Situationen speichern</button></form></details>';
    }
    function bindEditor(f) {
        on('#lab-scenes','submit',e=>{
            e.preventDefault();
            const fields=e.currentTarget.elements;
            const rows=Array.from({length:4},(_,i)=>[fields['prompt'+i].value.trim(),fields['model'+i].value.trim()]);
            while (rows.length && rows.at(-1).every(v=>!v)) rows.pop();
            if (rows.some(row=>row.some(v=>!v))) {announce('Fülle jede Situation mit einer Antwort aus und lasse freie Plätze am Ende.');return;}
            const prev=f.situations;
            if (rows.length) f.situations=rows; else delete f.situations;
            if (!save()) {if(prev)f.situations=prev;else delete f.situations;return;}
            filmPage(f);announce('Gesprächssituationen gespeichert.');
        });
    }
    function speakHome() {
        const form=poolForm();
        const active=state().experiments.find(e=>e.stage<5);
        const reserved=new Set(active?.items.map(w=>w.term));
        const words=available('speak',pool(selectedPool).filter(w=>!reserved.has(w.term)), e=>({free:7,hint:3,missed:1})[e.result]);
        page('sprechen','<div class="panel sheet">'+form+'<p>'+words.length+' Wörter für eine neue Situation bereit. Sprich laut und vergleiche dich mit der Beispielantwort.</p>'+
            (words.length?button('lab-begin','Gespräch beginnen','primary'):'<p class="hint">Wähle einen anderen Wortbestand oder ergänze Situationen im Archiv. Übungswörter aus einem laufenden Experiment sind hier pausiert.</p>')+'</div>');
        bindPool(speakHome);
        on('#lab-begin','click',()=>speakCard(words.slice(0,10),0));
    }
    function speakCard(words,i) {
        if(i>=words.length){page('sprechen','<div class="panel"><h2>Runde abgeschlossen</h2>'+link('sprechen','Zur Wortauswahl')+'</div>');return;}
        const w=words[i], seen=state().events.filter(e=>e.kind==='speak' && e.key===w.key).length;
        const scene=w.scenes[seen%Math.min(2,w.scenes.length)];
        page('sprechen','<div class="panel sheet"><small>Situation '+(i+1)+' von '+words.length+'</small><h2>'+esc(scene[0])+'</h2>'+
            '<div class="actions">'+button('lab-hint',w.hint?'Meine Eselsbrücke zeigen':'Wortanfang als Hinweis','quiet')+button('lab-reveal','Beispielantwort aufdecken','primary')+'</div><p id="lab-clue" aria-live="polite"></p><div id="lab-solution"></div></div>');
        let helped=false;
        on('#lab-hint','click',()=>{helped=true;$('#lab-clue').textContent=w.hint||'Erstes Zeichen: '+[...w.term][0];disabled('#lab-hint',true);});
        on('#lab-reveal','click',()=>{
            disabled('#lab-reveal',true);disabled('#lab-hint',true);
            $('#lab-solution').innerHTML=modelAnswer(scene[1],w)+
                '<p>Wie hast du das Wort benutzt? Andere passende Sätze zählen auch.</p><div class="actions">'+
                [helped?'hint':'free','missed'].map(g=>button('grade-'+g,speakGrades[g],'quiet')).join('')+'</div>';
            bindModel(scene[1]);
            for(const g of [helped?'hint':'free','missed']) on('#grade-'+g,'click',()=>{if(record('speak',w.key,g))speakCard(words,i+1);});
        });
    }
    function modelAnswer(sentence,w) {
        return '<div class="lab-answer"><small>Mögliche Antwort</small><p lang="zh">'+esc(sentence)+'</p><span>'+esc(w.term+' · '+w.py+' · '+w.meaning)+'</span></div>'+
            button('model-audio','Satz anhören','quiet')+' <small id="model-status" role="status"></small>';
    }
    function bindModel(sentence) {
        on('#model-audio','click',()=>{
            stopPronunciation();
            const synth=window.speechSynthesis,voice=synth && mandarinVoice(synth.getVoices());
            if(!voice){$('#model-status').textContent='Für das Vorlesen wird eine Mandarin-Gerätestimme benötigt.';return;}
            const u=new SpeechSynthesisUtterance(sentence);
            u.voice=voice;u.lang=voice.lang;
            currentPronunciation={utterance:u};
            const status=$('#model-status');
            u.onerror=()=>{if(status.isConnected) status.textContent='Wiedergabe beendet oder nicht verfügbar.';};
            status.textContent=voice.name;
            synth.speak(u);
        });
    }
    function toneHome() {
        page('hoeren','<div class="panel sheet"><h2>Was hast du gehört?</h2><p>Entscheide dich nach dem Anhören für eine Bedeutung. Bei den Wortaufnahmen hörst du eine zweite Stimme. Für ganze Sätze kannst du eine Mandarin-Stimme deines Geräts verwenden.</p><label>Übung<select id="tone-mode"><option value="single">Einzelne Silben</option><option value="word">In ganzen Wörtern</option><option value="sentence">Im Satz entscheiden (Gerätestimme)</option></select></label>'+button('lab-begin','Hörrunde beginnen','primary')+'</div>');
        on('#lab-begin','click',()=>toneCard($('#tone-mode').value,0,''));
    }
    function toneCard(mode,n,lastKey) {
        if(n===8){page('hoeren','<div class="panel"><h2>Hörrunde abgeschlossen</h2>'+link('hoeren','Neue Hörrunde')+'</div>');return;}
        const pairs=labTonePairs.filter(p=>p.key!==lastKey && (mode!=='word'||p.items.every(x=>x[4])));
        const history=state().events.filter(e=>e.kind==='tone'&&e.mode===mode).slice(-60);
        const ranked=pairs.map(p=>{
            const tried=history.filter(e=>e.key===p.key);
            const weight=(1+tried.filter(e=>e.result==='missed').length)/(1+tried.length);
            return {p,rank:-Math.log(1-Math.random())/weight};
        }).sort((a,b)=>a.rank-b.rank);
        const pair=ranked[0].p, choices=shuffled(pair.items),target=choices[Math.floor(Math.random()*2)], word=mode==='word';
        const sentence=mode==='sentence', scenes=labToneScenes[pair.key];
        const example=x=>scenes[pair.items.indexOf(x)+1];
        const choice=x=>sentence?example(x)[1]:x[word?5:2];
        page('hoeren','<div class="panel sheet"><small>Hörprobe '+(n+1)+' von 8</small><h2>'+esc(sentence?scenes[0]:'Welche Bedeutung hörst du?')+'</h2>'+
            button('lab-play','▶ Aufnahme anhören','primary')+'<span id="audio-state" role="status"></span><div class="actions">'+choices.map((x,j)=>'<button class="quiet" id="choice-'+j+'" disabled>'+esc(choice(x))+'</button>').join('')+'</div><div id="lab-solution" role="status"></div></div>');
        let done=false;
        const heard=()=>{if(!done)choices.forEach((_,i)=>disabled('#choice-'+i,false));};
        if(sentence) {
            const status=$('#audio-state');
            on('#lab-play','click',()=>{
                stopPronunciation();
                const synth=window.speechSynthesis,voice=synth&&mandarinVoice(synth.getVoices());
                if(!voice){status.textContent='Hier ist keine Mandarin-Stimme verfügbar. Die Silben- und Wortrunden enthalten Offline-Aufnahmen.';return;}
                const u=new SpeechSynthesisUtterance(example(target)[0]);
                u.voice=voice;u.lang=voice.lang;u.onstart=heard;u.onerror=()=>{status.textContent='Wiedergabe beendet oder nicht verfügbar.';};
                currentPronunciation={utterance:u};synth.speak(u);
            });
        }else{
            const audio=new Audio('./audio/cmn-'+encodeURIComponent(target[word?4:3])+'.mp3');
            const status=$('#audio-state');
            cleanup=()=>{audio.onplaying=audio.onerror=null;audio.pause();};
            audio.onplaying=heard;
            audio.onerror=()=>{status.textContent='Aufnahme nicht verfügbar. Prüfe das Offline-Paket.';};
            on('#lab-play','click',()=>{audio.currentTime=0;audio.play().catch(()=>{status.textContent='Bitte erneut abspielen.';});});
        }
        choices.forEach((x,j)=>on('#choice-'+j,'click',()=>{
            if(done)return;
            const ok=x===target;
            if(!record('tone',pair.key,ok?'hit':'missed',{mode}))return;
            done=true;choices.forEach((_,i)=>disabled('#choice-'+i,true));
            $('#lab-solution').innerHTML='<p><b>'+(ok?'Richtig.':'Gehört hast du')+'</b> '+esc((sentence?example(target)[0]+' · ':word?target[4]+' · ':'')+target[0]+' '+target[1]+' · '+target[word?5:2])+'</p>'+button('lab-next','Weiter','quiet');
            on('#lab-next','click',()=>toneCard(mode,n+1,pair.key));
        }));
    }
    function writingWords() {
        const mine=db.films.flatMap(f=>f.chars.filter(c=>c.gloss.trim()).map(c=>[c.ch,pinyinLabel(c.py),c.gloss]));
        return [...new Map([...labWritingSeeds,...mine].map(([key,py,meaning])=>[key,{key,py,meaning}])).values()];
    }
    function writingHome() {
        const words=available('write',writingWords(),e=>e.result==='missed'?2:7);
        page('schreiben','<div class="panel sheet"><h2>Ein Zeichen aus dem Kopf schreiben</h2><p>'+words.length+' Zeichen bereit. Du kannst direkt ins Feld zeichnen oder auf Papier schreiben und anschließend vergleichen.</p>'+
            (words.length?button('lab-begin','Schreiben beginnen','primary'):'<p>Deine Zeichen werden in den nächsten Tagen wieder fällig.</p>')+'</div>');
        on('#lab-begin','click',()=>writeCard(words.slice(0,8),0));
    }
    function pad(canvas) {
        const ctx=canvas.getContext('2d');let active=null;
        const coord=e=>{const r=canvas.getBoundingClientRect();return [(e.clientX-r.left)*canvas.width/r.width,(e.clientY-r.top)*canvas.height/r.height];};
        ctx.lineWidth=7;ctx.lineCap='round';ctx.lineJoin='round';
        canvas.onpointerdown=e=>{
            if(active!==null)return; active=e.pointerId;canvas.setPointerCapture(active);
            const [x,y]=coord(e);ctx.strokeStyle=ctx.fillStyle=getComputedStyle(canvas).color;
            ctx.beginPath();ctx.arc(x,y,3.5,0,Math.PI*2);ctx.fill();ctx.beginPath();ctx.moveTo(x,y);
        };
        canvas.onpointermove=e=>{if(active===e.pointerId){ctx.lineTo(...coord(e));ctx.stroke();}};
        canvas.onlostpointercapture=canvas.onpointerup=canvas.onpointercancel=()=>{active=null;};
        on('#pad-clear','click',()=>ctx.clearRect(0,0,canvas.width,canvas.height));
    }
    function writeCard(words,i) {
        if(i===words.length){page('schreiben','<div class="panel"><h2>Schreibrunde abgeschlossen</h2>'+link('schreiben','Zur Zeichenauswahl')+'</div>');return;}
        const w=words[i];
        page('schreiben','<div class="panel sheet"><small>Zeichen '+(i+1)+' von '+words.length+'</small><h2>'+esc(w.meaning)+' · '+esc(w.py)+'</h2><div class="lab-pads"><canvas width="360" height="360" aria-label="Schreibfeld für das gesuchte Zeichen"></canvas><div id="lab-glyph" hidden lang="zh"></div></div><div class="actions">'+button('pad-clear','Neu zeichnen','quiet')+button('lab-reveal','Zeichen vergleichen','primary')+'</div><div id="lab-solution"></div></div>');
        pad($('canvas'));
        on('#lab-reveal','click',()=>{
            disabled('#lab-reveal',true);$('#lab-glyph').hidden=false;$('#lab-glyph').textContent=w.key;
            $('#lab-solution').innerHTML='<label>Mit welchem Zeichen hast du es verwechselt? (optional)<input id="lab-other" lang="zh" autocomplete="off"></label><p id="lab-error" role="alert"></p><div class="actions">'+button('write-hit','Richtig geschrieben','quiet')+button('write-miss','Erneut üben','quiet')+'</div>';
            function finish(result) {
                const other=$('#lab-other').value.trim();
                if(other && (!/^\p{Script=Han}$/u.test(other)||other===w.key||result==='hit')) {$('#lab-error').textContent='Trage ein anderes einzelnes Hanzi ein und wähle „Erneut üben“, oder leere das Feld.';return;}
                if(record('write',w.key,result,{other}))writeCard(words,i+1);
            }
            on('#write-hit','click',()=>finish('hit'));on('#write-miss','click',()=>finish('missed'));
        });
    }
    const stages=['Übungsrunde','Sprechen · Tag 7','Bedeutung · Tag 8','Sprechen · Tag 21','Bedeutung · Tag 22'];
    function dueDay(exp) {
        if(!exp.stage || exp.stage===5)return '';
        const nominal=dayOffset(exp.finished[0],[0,7,8,21,22][exp.stage]);
        const gap=[0,7,1,13,1][exp.stage];
        return [nominal,dayOffset(exp.finished[exp.stage-1],gap)].sort().pop();
    }
    function experimentTable(exp) {
        const heading='<table><thead><tr><th>Test</th><th>Bedeutung geübt</th><th>Sprechen geübt</th></tr></thead><tbody>';
        return heading+stages.slice(1).map((s,i)=>'<tr><th>'+s+'</th>'+['A','B'].map(group=>{
            const scores=exp.items.filter(w=>w.group===group).map(w=>w.scores[i+1]).filter(x=>x!=null);
            return '<td>'+(scores.length?scores.filter(Boolean).length+' / '+scores.length:'–')+'</td>';
        }).join('')+'</tr>').join('')+'</tbody></table>';
    }
    function expHome() {
        const active=state().experiments.find(e=>e.stage<5);
        let body='';
        if(active) {
            const due=dueDay(active), ready=!due || today()>=due;
            body='<div class="panel sheet"><h2>'+stages[active.stage]+'</h2><p>'+active.items.filter(w=>w.scores[active.stage]!=null).length+' von '+active.items.length+' abgeschlossen · '+esc(active.name)+'</p>'+
                (ready?button('lab-begin','Runde fortsetzen','primary'):'<p>Nächster Test am '+dayLabel(due,{dateStyle:'long'})+'.</p>')+
                experimentTable(active)+button('exp-stop','Experiment beenden','quiet')+'</div>';
        } else {
            const form=poolForm(),eligible=pool(selectedPool).filter(w=>w.scenes.length===4),max=Math.min(24,eligible.length-eligible.length%2);
            body='<div class="panel sheet"><h2>Welche Übung hilft dir beim Sprechen?</h2><p>Die App lost Wortpaare auf zwei gleich große Gruppen. Pro Wort übst du 20 Sekunden. Nach 7 und 21 Tagen sprichst du in neuen Situationen. Am Folgetag prüfst du jeweils die Bedeutung. Beide Gruppen bekommen dieselben Testarten.</p>'+
                form+(max>=4?'<label>Wörter insgesamt<select id="exp-size">'+Array.from({length:max/2-1},(_,i)=>option(4+i*2,4+i*2)).join('')+'</select></label>'+button('lab-begin','Experiment starten','primary'):'<p>Mindestens vier Wörter mit je vier Situationen werden benötigt. Ergänze Situationen im Archiv oder wähle den Startwortschatz.</p>')+'</div>';
        }
        const history=state().experiments.filter(e=>e.stage===5).slice().reverse().map(e=>'<details class="setting"><summary>'+esc(e.name)+' · '+dayLabel(e.start)+' · '+e.items.length+' Wörter</summary>'+experimentTable(e)+'</details>').join('');
        page('experiment',body+history);
        if(active){
            on('#lab-begin','click',()=>expCard(active));
            on('#exp-stop','click',()=>{
                if(confirm('Dieses laufende Experiment mit seinen Teilergebnissen entfernen und die Wörter wieder fürs Gespräch freigeben?') &&
                    commit(s=>{s.experiments=s.experiments.filter(e=>progressMerge.expKey(e)!==progressMerge.expKey(active));}))expHome();
            });
            return;
        }
        bindPool(expHome);
        if(!$('#exp-size'))return;
        $('#exp-size').selectedIndex=$('#exp-size').options.length-1;
        on('#lab-begin','click',()=>{
            const n=Number($('#exp-size').value);
            const words=shuffled(pool(selectedPool).filter(w=>w.scenes.length===4)).slice(0,n);
            // Pair similarly familiar items before randomizing which method each receives.
            const familiarity=w=>state().events.filter(e=>e.kind==='speak' && e.key===w.term).length;
            words.sort((a,b)=>familiarity(a)-familiarity(b)||[...a.term].length-[...b.term].length);
            const items=[];
            for(let i=0;i<words.length;i+=2) {
                const pair=shuffled(words.slice(i,i+2));
                pair.forEach((w,j)=>items.push({term:w.term,py:w.py,meaning:w.meaning,scenes:w.scenes,group:j?'B':'A',scores:[]}));
            }
            const exp={id:newPhotoKey(),start:today(),name:poolChoices().find(([k])=>k===selectedPool)[1],stage:0,finished:[],items:shuffled(items)};
            if(commit(s=>s.experiments.push(exp)))expHome();
        });
    }
    function expCard(exp) {
        if(exp.stage===5 || dueDay(exp)>today()){expHome();return;}
        const stage=exp.stage, resting=exp.items.filter(w=>w.scores[stage]==null);
        const w=resting[0], speaking=stage===0?w.group==='B':stage===1||stage===3;
        const scene=w.scenes[stage===3?3:stage===1?2:0];
        page('experiment','<div class="panel sheet"><small>'+stages[stage]+' · Wort '+(exp.items.length-resting.length+1)+' von '+exp.items.length+'</small><h2'+(speaking?'':' lang="zh"')+'>'+esc(speaking?scene[0]:w.term)+'</h2><p>'+(speaking?'Antworte laut auf Mandarin.':'Rufe die Bedeutung ab.')+'</p>'+
            (stage===0?'<p id="exp-clock" class="hint">20 Sekunden Übungszeit</p>':'')+button('lab-reveal','Antwort vergleichen','primary')+'<div id="lab-solution"></div></div>');
        let revealed=false,completed=false,interval;
        function submit(value) {
            if(completed)return;
            if(!commit(s=>{
                const current=s.experiments.find(e=>e.stage<5);
                const item=current?.items.find(i=>i.term===w.term);
                if(current?.stage!==stage || !item || item.scores[stage]!=null)return;
                item.scores[stage]=value;
                if(current.items.every(i=>i.scores[stage]!=null)){
                    current.finished[stage]=today();current.stage++;
                    if(current.stage<5)current.items=shuffled(current.items);
                }
            }))return;
            completed=true;
            const current=state().experiments.find(e=>progressMerge.expKey(e)===progressMerge.expKey(exp));
            if(stage===0){
                leave();
                $('#exp-clock').textContent='Übungszeit abgeschlossen.';
                $('#lab-solution').innerHTML=button('exp-next','Weiter','primary');
                on('#exp-next','click',()=>current.stage===stage?expCard(current):expHome());
            }else if(current.stage===stage)expCard(current);else expHome();
        }
        function reveal() {
            if(revealed)return;
            revealed=true;disabled('#lab-reveal',true);
            $('#lab-solution').innerHTML=(speaking?modelAnswer(scene[1],w):'<div class="lab-answer"><small>Bedeutung</small><p>'+esc(w.meaning)+'</p>'+esc(w.py)+'</div>')+
                (stage?'<p>Konntest du '+(speaking?'das Zielwort passend sagen':'die Bedeutung nennen')+'?</p><div class="actions">'+button('exp-yes','Ja, frei erinnert','quiet')+button('exp-no','Noch unsicher','quiet')+'</div>':'');
            if(speaking)bindModel(scene[1]);
            if(stage){on('#exp-yes','click',()=>submit(1));on('#exp-no','click',()=>submit(0));}
        }
        on('#lab-reveal','click',reveal);
        if(stage===0){
            let remaining=20000, previous=performance.now();
            function tick(){
                const now=performance.now();
                if(!document.hidden)remaining-=Math.min(1000,now-previous);
                previous=now;
                $('#exp-clock').textContent=Math.max(0,Math.ceil(remaining/1000))+' Sekunden Übungszeit';
                if(remaining<=6000)reveal();
                if(remaining<=0){clearInterval(interval);submit(1);if(!completed){$('#lab-solution').insertAdjacentHTML('beforeend',button('exp-retry','Speichern erneut versuchen','quiet'));on('#exp-retry','click',()=>submit(1));}}
            }
            interval=setInterval(tick,200);cleanup=()=>clearInterval(interval);
        }
    }
    function summary() {
        const {events,experiments}=state();
        const spoken=events.filter(e=>e.kind==='speak');
        const latest=new Map(spoken.map(e=>[e.key,e]));
        const delayed=new Map(), first=new Map();
        for(const e of spoken){
            if(!first.has(e.key))first.set(e.key,e.day);
            else if(e.day>=dayOffset(first.get(e.key),7))delayed.set(e.key,e);
        }
        const weak=labTonePairs.map(p=>{
            const rows=events.filter(e=>e.kind==='tone'&&e.key===p.key);
            return {key:p.key,total:rows.length,miss:rows.filter(e=>e.result==='missed').length};
        }).filter(r=>r.total).sort((a,b)=>b.miss/b.total-a.miss/a.total);
        const mix=new Map();
        for(const e of events.filter(e=>e.kind==='write'&&e.other)){
            const key=e.key+' / '+e.other;mix.set(key,(mix.get(key)||0)+1);
        }
        const exp=experiments.at(-1);
        return '<section class="panel"><div class="sectionhead"><h2>Lernlabor</h2><a class="link" href="#labor">Öffnen →</a></div>'+
            (latest.size?'<p>Letzter Sprechversuch je Wort</p><dl class="dash-list">'+Object.entries(speakGrades).map(([k,v])=>'<dt>'+v+'</dt><dd>'+[...latest.values()].filter(e=>e.result===k).length+'</dd>').join('')+
            '</dl><p>Nach mindestens einer Woche frei gesprochen: '+[...delayed.values()].filter(e=>e.result==='free').length+' von '+delayed.size+' erneut geprüften Wörtern.</p>':'<p>Noch keine Gesprächssituationen bewertet.</p>')+
            (weak.length?'<p>Hörfehler nach Tonpaar</p><ul>'+weak.map(r=>'<li>Ton '+r.key.replace('/',' und ')+' · '+r.miss+' von '+r.total+'</li>').join('')+'</ul>':'')+
            (mix.size?'<p>Deine häufigsten Zeichenverwechslungen</p><ul>'+[...mix].sort((a,b)=>b[1]-a[1]).slice(0,5).map(([k,n])=>'<li>'+esc(k)+' · '+n+'×</li>').join('')+'</ul>':'')+
            (exp?'<h3>Lernexperiment</h3><p>'+(exp.stage===5?'Abgeschlossen':stages[exp.stage])+'</p>'+experimentTable(exp):'')+'</section>';
    }
    function home() {
        const descriptions=['In Alltagssituationen frei auf Mandarin antworten.','Töne in echten Aufnahmen unterscheiden.','Aus dem Gedächtnis schreiben und Verwechslungen festhalten.','Zwei Lernmethoden an deinen eigenen Ergebnissen vergleichen.'];
        write('<div class="lab">'+title('Hanzi Studio','Lernlabor')+'<div class="lab-menu">'+Object.entries(labels).map(([key,label],i)=>'<a class="panel" href="#labor/'+key+'"><h2>'+label+' ↗</h2><p>'+descriptions[i]+'</p></a>').join('')+'</div></div>');
    }
    function valid(data) {
        if(data===undefined)return true;
        const str=x=>typeof x==='string',date=x=>str(x)&&/^\d{4}-\d{2}-\d{2}$/.test(x)&&localDay(x+'T12:00:00')===x;
        return !!data && Array.isArray(data.events) && data.events.every(e=>e && str(e.key) && date(e.day) && (
            e.kind==='speak' && Object.hasOwn(speakGrades,e.result) ||
            e.kind==='write' && ['hit','missed'].includes(e.result) && str(e.other) ||
            e.kind==='tone' && ['single','word','sentence'].includes(e.mode) && ['hit','missed'].includes(e.result))) &&
            Array.isArray(data.experiments) && data.experiments.every(e=>e && str(e.name)&&date(e.start)&&Number.isInteger(e.stage)&&e.stage>=0&&e.stage<=5&&Array.isArray(e.finished)&&e.finished.length===e.stage&&e.finished.every(date)&&
            Array.isArray(e.items)&&e.items.length>=4&&e.items.length<=24&&e.items.length%2===0&&new Set(e.items.map(w=>w?.term)).size===e.items.length&&e.items.every(w=>w&&str(w.term)&&str(w.py)&&str(w.meaning)&&['A','B'].includes(w.group)&&scenesOK(w.scenes)&&w.scenes.length===4&&
                Array.isArray(w.scores)&&w.scores.length>=e.stage&&w.scores.length<=Math.min(5,e.stage+1)&&w.scores.every(n=>n===0||n===1))&&
            (e.stage===5||e.items.some(w=>w.scores.length===e.stage)));
    }
    function scenesOK(s) {
        return Array.isArray(s)&&s.length>=1&&s.length<=4&&s.every(row=>Array.isArray(row)&&row.length===2&&row.every(v=>typeof v==='string'&&v.trim()));
    }
    function renderLab(mode) {
        const modes={sprechen:speakHome,hoeren:toneHome,schreiben:writingHome,experiment:expHome};
        (Object.hasOwn(modes,mode)?modes[mode]:home)();
    }
    return {render:renderLab,summary,sceneEditor,bindEditor,leave,valid,scenesOK};
})();
