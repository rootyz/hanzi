const app = document.getElementById('app'), $ = sel => app.querySelector(sel), all = sel => [...app.querySelectorAll(sel)];
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const attr = esc, textInput = (label, field, val, more = '') => '<label>' + label + '<input ' + field + ' value="' + attr(val) + '" ' + more + '></label>';
const errBox = '<p id="error" class="error" role="alert"></p>';
const storeKey = 'hanzi-studio-v1:' + location.pathname.replace(/[^/]*$/, '');
const fresh = () => ({ version: 1, maps: {}, films: [], draft: null, schedule: {} });
let db = fresh(), loadIssue = '', quiz = null, filterType = 'actor', timer, connectedURL = '', pass = '', offlineStatus = 'preparing';
try {
    const saved = localStorage.getItem(storeKey);
    if (saved) {
        const parsed = upgradeActorKeys(JSON.parse(saved));
        if (!validBackup(parsed))
            throw Error('Ungültiger Lernstand');
        db = parsed;
    }
    connectedURL = localStorage.getItem(storeKey + ':endpoint') || '';
    pass = sessionStorage.getItem(storeKey + ':pass') || '';
}
catch {
    loadIssue = 'Der Browser konnte den lokalen Speicher nicht lesen. Sichere deine Arbeit über den Export.';
}
function announce(msg) {
    let n = document.getElementById('notice');
    n.textContent = msg;
    clearTimeout(timer);
    timer = setTimeout(() => n.textContent = '', 3900);
}
function save() {
    try {
        localStorage.setItem(storeKey, JSON.stringify(db));
        deviceSync.schedule();
    }
    catch {
        announce('Lokales Speichern fehlgeschlagen. Bitte sichere deinen Stand über den Export.');
        return false;
    }
    return true;
}
function error(msg) {
    const e = $('#error');
    if (e) {
        e.textContent = msg;
        e.scrollIntoView?.({ block: 'nearest' });
    }
    else
        announce(msg);
}
function go(route) {
    if (location.hash === '#' + route)
        render();
    else
        location.hash = route;
}
function on(id, type, fn) {
    const e = $(id);
    if (e)
        e.addEventListener(type, fn);
}
function button(id, label, cls = '') {
    return '<button type="button" id="' + id + '" class="' + cls + '">' + label + '</button>';
}
function write(html) {
    stopPronunciation();
    app.innerHTML = html;
    showCastPhotos();
}
function title(k, h, p = '') {
    return '<div class="title"><div class="kicker">' + k + '</div><h1>' + h + '</h1>' + (p ? '<p class="muted">' + p + '</p>' : '') + '</div>';
}
function movieCards(films) {
    return '<div class="cardgrid">' + films.map(f => '<a href="#film/' + encodeURIComponent(f.id) + '" class="filmcard button"><span class="tile" lang="zh">' + esc([...f.term][0]) + '</span><span><b>' + esc(f.term) + ' · ' + esc(f.meaning) + '</b><small>' + esc(f.chars.map(c => pinyinLabel(c.py)).join(' ')) + '</small></span><span class="arr" aria-hidden="true">↗</span></a>').join('') + '</div>';
}
function emptyState(heading, message) {
    return '<div class="empty"><span class="sym" aria-hidden="true">映</span><div><strong>' + heading + '</strong><p>' + message + '</p></div></div>';
}
function studio() {
    write('<section class="hero"><div><div class="kicker">Mit Astra im Filmstudio</div><h1>Dein nächster<br><em>Hanzi-Film.</em></h1><p class="lead muted">Welches Zeichen oder Wort möchtest du dir merken?</p><form id="start" class="entry"><input id="term" aria-label="Chinesisches Zeichen oder Wort" lang="zh" placeholder="z. B. 学校" required autocomplete="off"><button class="primary">Film starten&nbsp; →</button></form>' + errBox + '<div class="chips"><small>Ausprobieren</small>' + ['日', '明', '林', '好', '学校'].map(c => '<button data-term="' + c + '" class="chip" lang="zh">' + c + '</button>').join('') + '</div>' + (db.draft ? '<a class="button quiet resume" href="#entwurf">Entwurf für ' + esc(db.draft.term) + ' fortsetzen →</a>' : '') + '</div><button class="poster" data-term="明" aria-label="Film für 明, hell, starten"><img src="./poster.jpg" alt=""><span class="frame"></span><span class="tagline">ZEICHEN IM FOKUS</span><span class="corner">日 + 月</span><span class="glyph" lang="zh">明</span><span class="cap"><span><b>míng</b><small>hell · Sonne und Mond</small></span><span class="round">↗</span></span></button></section><section class="shelf"><div class="sectionhead"><h2>Wörter und Drehbücher</h2><a class="link" href="#archiv">Alle ansehen →</a></div>' + (db.films.length ? movieCards(db.films.slice(0, 3)) : emptyState('Dein Archiv ist noch leer.', 'Hier erscheinen deine gespeicherten Wörter und Filme.')) + '</section>');
    on('#start', 'submit', e => {
        e.preventDefault();
        startTerm($('#term').value);
    });
    all('[data-term]').forEach(b => b.onclick = () => startTerm(b.dataset.term));
}
function startTerm(raw) {
    const term = raw.trim().replace(/\s/g, '');
    if (!/^\p{Script=Han}+$/u.test(term)) {
        error('Gib ein chinesisches Schriftzeichen oder ein Wort in Hanzi ein.');
        return;
    }
    if (db.draft?.term === term) {
        go('entwurf');
        return;
    }
    if (db.draft && !confirm('Den offenen Entwurf für ' + db.draft.term + ' durch ' + term + ' ersetzen? Bereits bestätigte Zuordnungen bleiben im Fundus.'))
        return;
    db.draft = termDraft(term, lexCharacters, lexWords);
    for (const scene of db.draft.chars) scene.parts = previousParts(scene.ch) || scene.parts;
    if (db.draft.chars.length > 1) {
        db.draft.mode = 'link';
        db.draft.wordReview = true;
        for (const c of db.draft.chars) {
            const saved = singleCharacter(c);
            c.gloss = saved?.chars[0].gloss || db.maps['prop:' + c.ch] || c.gloss;
        }
    }
    save();
    go('entwurf');
}
function archive() {
    write(title('Archiv', 'Wörter und Drehbücher', db.films.length + (db.films.length === 1 ? ' Eintrag' : ' Einträge')) + (db.films.length ? '<input id="search" class="library-controls" aria-label="Wörter und Drehbücher durchsuchen" placeholder="Zeichen, Pinyin oder Bedeutung suchen"><div id="results"></div>' : emptyState('Dein Archiv ist noch leer.', 'Gib im Studio ein Zeichen oder Wort ein.') + '<div class="actions"><a href="#studio" class="button primary">Zum Studio</a></div>'));
    if (db.films.length) {
        function listing() {
            const q = $('#search').value.trim().toLowerCase(), norm = s => s.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase();
            const found = db.films.filter(f => norm([f.term, f.meaning, ...f.chars.map(c => pinyinLabel(c.py))].join(' ')).includes(norm(q)));
            $('#results').innerHTML = found.length ? movieCards(found) : '<p>Kein passender Eintrag gefunden.</p>';
        }
        on('#search', 'input', listing);
        listing();
    }
}
function aside(d) {
    return '<aside class="board"><div class="kicker">Aktueller Film</div><div class="big" lang="zh">' + esc(d.term) + '</div><p>' + esc(d.meaning || 'Neuer Entwurf') + '</p>' + listenControl() + '<ol class="steps">' + ['Lesart & Bestandteile', 'Deine Besetzung', 'Drehbuch'].map((s, i) => '<li class="' + (i === d.stage ? 'active' : '') + '">' + s + '</li>').join('') + '</ol></aside>';
}
function frame(d, body) {
    write('<a class="back link" href="#studio">← Studio</a><div class="studio-grid">' + aside(d) + '<section class="panel">' + body + '</section></div>');
    bindListen(d);
}
function previousParts(ch) {
    for (const film of db.films) {
        if (film.mode === 'link') continue;
        const scene = film.chars.find(c => c.ch === ch);
        if (scene) return scene.parts;
    }
    return '';
}
function savedPropMenu() {
    const entries = Object.entries(db.maps).filter(([id]) => id.startsWith('prop:'))
        .sort((a, b) => a[1].localeCompare(b[1], 'de'));
    const buttons = entries.map(([id, name]) => {
        const part = id.slice(5);
        return '<button type="button" class="prop-option" data-append="' + attr(part) + '">' +
            '<span lang="zh">' + esc(part) + '</span><span>' + esc(name) + '</span></button>';
    }).join('');
    const content = entries.length ? '<label>Nach Zeichen oder Requisit suchen<input type="search" autocomplete="off" data-prop-search></label>' +
        '<div class="prop-options">' + buttons + '</div><p class="hint" data-no-props hidden>Kein passendes Requisit gefunden.</p>' :
        '<p class="hint">Dein Fundus enthält noch keine Requisiten. <a href="#fundus">Zum Fundus</a></p>';
    return '<details class="prop-menu"><summary>Requisiten aus dem Fundus wählen (' + entries.length + ')</summary>' + content + '</details>';
}
function componentPicker(scene, index) {
    const {ch, parts} = scene;
    const choices = componentOptions(ch, lexCharacters, previousParts(ch));
    const current = partsOf(parts).join(' ');
    const buttons = choices.map(({value, label}) => {
        const active = value === current;
        return '<button type="button" class="split-choice" data-split="' + attr(value) + '" aria-pressed="' + active + '"><span lang="zh">' + esc(partsOf(value).join(' + ')) + '</span><small>' + esc(label) + '</small></button>';
    }).join('');
    const ids = lexCharacters[ch]?.[1] || '';
    const partial = Array.from(ids).filter(c => !/[？?⿰-⿿]/u.test(c));
    const pool = [...new Set([...choices.flatMap(choice => partsOf(choice.value)), ...partial, ...partsOf(parts)])];
    const pieces = pool.map(part => '<button type="button" class="chip" data-append="' + attr(part) + '" aria-label="' + attr(part + ' hinzufügen') + '">' + esc(part) + ' ＋</button>').join('');
    return '<fieldset class="component-picker" data-picker="' + index + '"><legend>Komponenten für ' + esc(ch) + ' wählen</legend><div class="split-options">' + buttons + '</div>' +
        '<label class="chosen-parts">Deine Auswahl<input required data-parts="' + index + '" value="' + attr(parts) + '" aria-describedby="parts-help-' + index + '"></label>' +
        savedPropMenu() + '<details class="custom-parts"><summary>Einzelne Komponenten kombinieren</summary><p id="parts-help-' + index + '" class="hint">Leere die Auswahl und tippe die Teile in der gewünschten Reihenfolge an. Mehrfaches Antippen wiederholt ein Teil. Du kannst auch direkt ins Feld schreiben, etwa 口 + 一.</p><div class="actions">' + pieces + '</div></details><div class="actions"><button type="button" class="quiet" data-undo>Letztes Teil entfernen</button><button type="button" class="quiet" data-clear>Auswahl leeren</button></div></fieldset>';
}
function inkFeedback(button) {
    if (!button.animate || !window.matchMedia?.('(prefers-reduced-motion: no-preference)').matches) return;
    button.querySelector('.ink-bloom')?.remove();
    const bloom = document.createElement('span');
    bloom.className = 'ink-bloom';
    bloom.setAttribute('aria-hidden', 'true');
    button.append(bloom);
    const impression = bloom.animate([
        {transform: 'translate(-50%, -50%) scale(.25)', opacity: .32},
        {transform: 'translate(-50%, -50%) scale(1.6)', opacity: 0}
    ], {duration: 360, easing: 'cubic-bezier(.16,.7,.3,1)'});
    const remove = () => bloom.remove();
    impression.finished.then(remove, remove);
}
function bindComponentPickers(sync) {
    all('[data-picker]').forEach(panel => {
        const input = panel.querySelector('[data-parts]');
        const choices = [...panel.querySelectorAll('[data-split]')];
        function highlight() {
            const selected = parseComponentInput(input.value).join(' ');
            choices.forEach(b => b.setAttribute('aria-pressed', String(b.dataset.split === selected)));
        }
        function set(parts) {
            input.value = parts.join(' ');
            highlight();
            sync();
        }
        const search = panel.querySelector('[data-prop-search]');
        if (search) {
            const options = [...panel.querySelectorAll('.prop-option')];
            search.addEventListener('input', e => {
                e.stopPropagation();
                const term = search.value.trim().toLocaleLowerCase('de');
                for (const option of options)
                    option.hidden = !option.textContent.toLocaleLowerCase('de').includes(term);
                panel.querySelector('[data-no-props]').hidden = options.some(option => !option.hidden);
            });
            search.addEventListener('keydown', e => {
                if (e.key === 'Enter' && !e.isComposing) e.preventDefault();
            });
        }
        input.addEventListener('input', highlight);
        choices.forEach(b => b.onclick = () => set(partsOf(b.dataset.split)));
        panel.querySelectorAll('[data-append]').forEach(b => b.onclick = () => {
            set([...parseComponentInput(input.value), b.dataset.append]);
            inkFeedback(b);
        });
        panel.querySelector('[data-undo]').onclick = () => set(parseComponentInput(input.value).slice(0, -1));
        panel.querySelector('[data-clear]').onclick = () => set([]);
    });
}
function roomField(c, index) {
    const tone = sound(c.py)?.tone;
    if (!tone) return '';
    const saved = db.maps['room:' + tone];
    const choices = [...new Set([...(toneRooms[tone] || []), c.room].filter(Boolean))];
    return '<label>Ton-Ort für ' + esc(c.ch) + ' · ' + keyLabel({type: 'room', key: String(tone)}) +
        '<select data-room="' + index + '"><option value="">' +
        (saved ? 'Fundus · ' + esc(saved) : 'Bei der Besetzung festlegen') + '</option>' +
        choices.map(name => '<option value="' + attr(name) + '"' + (c.room === name ? ' selected' : '') + '>' + esc(name) + '</option>').join('') + '</select></label>';
}
function singleCharacter(c) {
    const reading = sound(c.py)?.numeric;
    return db.films.find(f => f.term === c.ch && reading && sound(f.chars[0].py)?.numeric === reading);
}
function courseFields(course = {}) {
    return '<div class="fields course-fields">' + ['level','phase'].map(field =>
        textInput(field === 'level' ? 'Level' : 'Phase', 'data-course="' + field + '"', course[field],
            'type="number" min="1" max="9007199254740991" step="1" placeholder="Ohne Angabe"')).join('') + '</div>';
}
function readCourse(form) {
    const course = {};
    for (const input of form.querySelectorAll('[data-course]')) {
        const value = Number(input.value);
        if (Number.isSafeInteger(value) && value > 0) course[input.dataset.course] = value;
    }
    return course;
}
function fillCourse(form, course = {}) {
    for (const input of form.querySelectorAll('[data-course]')) input.value = course[input.dataset.course] ?? '';
}
function setMappingCourse(id, course) {
    if (!id.startsWith('room:')) (db.mappingCourses ||= {})[id] = course;
}
function methodButton(d) {
    if (d.chars.length < 2) return '';
    return button('switch-method', d.mode === 'link' ? 'Als Hanzi-Film mit Besetzung anlegen' : 'Als Living Link aus ganzen Zeichen anlegen', 'quiet');
}
function bindMethodSwitch(d) {
    on('#switch-method', 'click', () => {
        if (d.mode === 'link') delete d.mode;
        else { d.mode = 'link'; d.wordReview ??= true; }
        save();
        render();
    });
}
function linkEditor(d) {
    const tiles = d.chars.map((c, i) => '<div class="link-piece"><span lang="zh">' + esc(c.ch) + '</span>' +
        textInput('Pinyin im Wort', 'data-reading="' + i + '"', c.py, 'required') +
        textInput('Mein Schlüsselwort', 'data-keyword="' + i + '"', c.gloss) + '</div>').join('');
    write('<section class="widesheet">' + title('Living Link', esc(d.term), 'Verbinde die ganzen Zeichen in ihrer Wortreihenfolge.') +
        '<form id="link-form" class="sheet">' + textInput('Bedeutung des ganzen Wortes', 'id="link-meaning"', d.meaning, 'required') +
        courseFields(d.course) + '<div class="link-pieces">' + tiles + '</div><label>Meine Eselsbrücke (optional)<textarea id="link-note" rows="3"></textarea></label>' +
        '<label class="link-check"><input id="link-review" type="checkbox"' + (d.wordReview !== false ? ' checked' : '') +
        '> Wortbedeutung mit Spaced Repetition üben</label>' + errBox +
        '<div class="actions"><button class="primary">Wort speichern</button>' + methodButton(d) + '</div></form></section>');
    $('#link-note').value = d.linkNote || '';
    const sync = () => {
        d.meaning = $('#link-meaning').value.trim();
        d.linkNote = $('#link-note').value;
        d.course = readCourse($('#link-form'));
        d.wordReview = $('#link-review').checked === true;
        d.chars.forEach((c, i) => {
            c.py = $('[data-reading="' + i + '"]').value.trim();
            c.gloss = $('[data-keyword="' + i + '"]').value.trim();
        });
    };
    on('#link-form', 'input', () => { sync(); save(); });
    on('#link-form', 'submit', e => {
        e.preventDefault();
        sync();
        if (!d.meaning || !d.chars.every(c => sound(c.py))) {
            error('Ergänze die Wortbedeutung und eine gültige Pinyin-Silbe für jedes Zeichen.');
            return;
        }
        const chars = d.chars.map(c => ({ch: c.ch, py: sound(c.py).marked, gloss: c.gloss}));
        storeWord(d, {mode:'link', chars, script:d.linkNote.trim(), wordReview:d.wordReview});
    });
    bindMethodSwitch(d);
}
function linkPieces(f) {
    return '<div class="link-pieces">' + f.chars.map(c => {
        const saved = singleCharacter(c);
        const body = '<span lang="zh">' + esc(c.ch) + '</span><small>' + esc(pinyinLabel(c.py)) + '</small><b>' + esc(c.gloss) + '</b>';
        return saved ? '<a class="link-piece" href="#film/' + attr(saved.id) + '">' + body + '</a>' : '<div class="link-piece">' + body + '</div>';
    }).join('') + '</div>';
}
function editor(d) {
    const choices = options(d.term, lexWords);
    const select = choices.length > 1 ? '<label>Wörterbuch-Lesart<select id="variant">' + choices.map(([p, g], i) => '<option value="' + i + '" ' + (i === d.variant ? 'selected' : '') + '>' + esc(pinyinLabel(p) + ' · ' + g) + '</option>').join('') + '</select></label>' : '';
    const sub = d.knownWord ? 'Prüfe die Aussprache im Wort und wähle ein kurzes Schlüsselwort für deinen Film.' : 'Prüfe die Lesart im Zusammenhang. Ergänze fehlende Angaben für deinen Film.';
    const rows = d.chars.map((c, i) => '<div class="entryrow sheet"><div class="hgroup"><span class="han" lang="zh">' + esc(c.ch) + '</span><span class="hint">Zeichen ' + (i + 1) + ' von ' + d.chars.length + '</span></div><div class="fields">' + textInput('Pinyin', 'data-py="' + i + '"', c.py, 'required placeholder="z. B. míng oder ming2"') + textInput('Schlüsselwort des Zeichens', 'data-gloss="' + i + '"', c.gloss, 'required') + '</div><div data-room-field="' + i + '">' + roomField(c, i) + '</div>' + componentPicker(c, i) + '</div>').join('');
    frame(d, '<div class="step">Schritt 1 von 3</div><h2>Zeichen vorbereiten</h2><p class="muted">' + sub + '</p>' + methodButton(d) + '<form id="prepare" class="sheet">' + select + (d.chars.length > 1 ? textInput('Bedeutung des ganzen Wortes', 'id="meaning"', d.meaning, 'required') : '') + courseFields(d.course) + rows + '<small id="props-help">Pinyin ohne Tonzeichen oder Ziffer steht für den neutralen Ton. Einige Lexikonhinweise sind auf Englisch.</small>' + errBox + '<div class="actions"><button class="primary">Weiter zur Besetzung →</button></div></form>');
    const sync = () => {
        d.chars.forEach((c, i) => {
            const oldTone = sound(c.py)?.tone;
            c.py = $('[data-py="' + i + '"]').value.trim();
            if (oldTone !== sound(c.py)?.tone) {
                delete c.room;
                $('[data-room-field="' + i + '"]').innerHTML = roomField(c, i);
            } else {
                const room = $('[data-room="' + i + '"]')?.value;
                if (room) c.room = room;
                else delete c.room;
            }
            c.gloss = $('[data-gloss="' + i + '"]').value.trim();
            c.parts = parseComponentInput($('[data-parts="' + i + '"]').value).join(' ');
        });
        d.course = readCourse($('#prepare'));
        d.meaning = d.chars.length === 1 ? d.chars[0].gloss : $('#meaning').value.trim();
        save();
    };
    bindMethodSwitch(d);
    bindComponentPickers(sync);
    on('#prepare', 'input', e => {
        if (e.target.id !== 'variant')
            sync();
    });
    on('#variant', 'change', e => {
        db.draft = termDraft(d.term, lexCharacters, lexWords, Number(e.target.value));
        db.draft.course = d.course;
        db.draft.chars.forEach((scene, i) => scene.parts = d.chars[i].parts);
        save();
        render();
    });
    if (connectedURL && pass) {
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'quiet';
        btn.textContent = 'Lesart mit Astra prüfen ✦';
        $('#prepare').prepend(btn);
        btn.onclick = async () => {
            btn.disabled = true;
            btn.textContent = 'Astra prüft …';
            try {
                const res = await fetch(connectedURL, { method: 'POST', headers: { 'Content-Type': 'application/json', 'Authorization': 'Bearer ' + pass }, body: JSON.stringify({ mode: 'analyze', term: d.term }), signal: AbortSignal.timeout(60000) });
                if (!res.ok)
                    throw Error('HTTP ' + res.status);
                const a = (await res.json()).analysis;
                if (!a || !Array.isArray(a.chars) || typeof a.meaning !== 'string' || !a.meaning.trim() || a.chars.length !== d.chars.length || !a.chars.every((c, i) => c.ch === d.chars[i].ch && sound(c.py) && typeof c.gloss === 'string' && c.gloss.trim() && typeof c.parts === 'string' && partsOf(c.parts).length))
                    throw Error('Antwort passt nicht zum Wort.');
                if (!btn.isConnected || db.draft !== d)
                    return;
                if (!confirm('Vorschlag übernehmen? ' + a.chars.map(c => c.ch + ' ' + pinyinLabel(c.py) + ' (' + c.gloss + ')').join(' · ') + ' → ' + a.meaning))
                    return;
                d.chars = a.chars.map(c => ({ ch: c.ch, py: sound(c.py).marked, gloss: c.gloss, parts: c.parts }));
                d.meaning = a.meaning;
                save();
                render();
            }
            catch (ex) {
                if (btn.isConnected)
                    error('Analyse fehlgeschlagen. ' + ex.message + ' Du kannst die Felder selbst bearbeiten.');
            }
            finally {
                btn.disabled = false;
                btn.textContent = 'Lesart mit Astra prüfen ✦';
            }
        };
    }
    on('#prepare', 'submit', e => {
        e.preventDefault();
        sync();
        const invalid = d.chars.findIndex(c => !sound(c.py) || !c.gloss || !partsOf(c.parts).length);
        if (invalid >= 0 || !d.meaning) {
            error('Prüfe bei ' + (d.chars[invalid]?.ch || d.term) + ' die Pinyin-Silbe, Bedeutung und Komponenten. Nutze z. B. xue2 oder xué.');
            return;
        }
        for (const c of d.chars) {
            const reading = sound(c.py);
            c.py = reading.marked;
            const roomId = 'room:' + reading.tone;
            if (c.room && !db.maps[roomId]) db.maps[roomId] = c.room;
        }
        d.stage = 1;
        d.script = '';
        save();
        render();
    });
}
function mapGrid(list, maps, room) {
    return '<div class="castlist">' + list.map(r => '<div>' + mappingPhoto(r.id, maps) + '<small>' + names[r.type] + ' · ' + esc(keyLabel(r)) + '</small><b>' + esc((r.type === 'room' && room) || maps[r.id] || 'offen') + '</b></div>').join('') + '</div>';
}
function castByScene(d, maps) {
    return d.chars.map(c => '<div class="group"><strong>' + esc(c.ch) + ' · ' + esc(pinyinLabel(c.py)) + ' · ' + esc(c.gloss) + '</strong>' + mapGrid(slotList(c), maps, c.room) + '</div>').join('');
}
function casting(d) {
    const slots = required(d), known = slots.filter(x => db.maps[x.id]), r = slots.find(x => !db.maps[x.id]);
    if (!r) {
        d.stage = 2;
        if (!d.script)
            d.script = scriptFor(d, db.maps);
        save();
        scriptEditor(d);
        return;
    }
    const index = known.length + 1;
    frame(d, '<div class="step">Besetzung · ' + index + ' von ' + slots.length + '</div><div class="hgroup"><span class="han" lang="zh">' + esc(r.ch) + '</span><span class="muted">' + esc(r.py) + ' · ' + names[r.type] + '</span></div><h2 class="challenge">' + esc(promptFor(r)) + '</h2><p class="muted">' + esc(hintFor(r)) + '</p><form class="sheet" id="casting">' + textInput('Deine Wahl', 'id="choice"', d.pending?.[r.id] || '', 'required autocomplete="off" maxlength="180"') + (r.type === 'room' ? '' : courseFields(d.course)) + photoField(r.type) + errBox + '<div class="actions"><button class="primary">Zuordnung merken →</button>' + button('prev', '← Zur Lesart', 'quiet') + '</div></form>' + (known.length ? '<details class="setting"><summary>Schon besetzt (' + known.length + ')</summary>' + mapGrid(known, db.maps) + '</details>' : ''));
    bindPhotoField($('#casting'));
    on('#prev', 'click', () => {
        d.stage = 0;
        save();
        render();
    });
    on('#choice', 'input', () => {
        d.pending[r.id] = $('#choice').value;
        save();
    });
    on('#casting', 'submit', e => {
        e.preventDefault();
        let val = $('#choice').value.trim();
        if (!val) {
            error('Trage deine persönliche Wahl ein.');
            return;
        }
        const course = readCourse(e.currentTarget);
        commitMapping(e.currentTarget, r.id, () => {
            setMappingCourse(r.id, course);
            db.maps[r.id] = val;
            delete d.pending[r.id];
        }, () => { render(); $('#choice')?.focus(); });
    });
}
function promptBlock() {
    return '<details class="setting"><summary>Mit ChatGPT weiterschreiben</summary><p class="hint">Kopiere die Regieanweisung in deinen Chat mit Astra. Setze die Antwort anschließend oben als Drehbuch ein.</p><textarea id="chatprompt" class="cliptext" aria-label="Regieanweisung für ChatGPT" readonly></textarea><div class="actions">' + button('copy', 'Regieanweisung kopieren', 'quiet') + '<a href="https://chatgpt.com/" target="_blank" rel="noopener noreferrer" class="button quiet">ChatGPT öffnen ↗</a></div></details>';
}
function scriptEditor(d) {
    const linked = Boolean(connectedURL && pass);
    frame(d, '<div class="step">Schritt 3 von 3</div><h2>Dein Drehbuch</h2><p class="muted">Alle Rollen sind besetzt. Du kannst den Film als Merkhilfe behalten, umschreiben oder das Textfeld leer lassen.</p><details class="setting"><summary>Besetzung ansehen</summary>' + castByScene(d, db.maps) + '</details><form class="sheet" id="finish"><label>Optionales Drehbuch für ' + esc(d.term) + '<textarea id="script" rows="' + Math.min(16, 5 + d.chars.length * 3) + '"></textarea></label>' + errBox + '<div class="actions"><button class="primary">Wort speichern</button>' + button('editdata', 'Lesart bearbeiten', 'quiet') + '</div></form><div class="actions">' + (linked ? button('generate', 'Mit Astra neu schreiben ✦', 'quiet') : '<a class="button quiet" href="#optionen">Live-Astra verbinden</a>') + '</div>' + promptBlock());
    $('#script').value = d.script;
    const payload = aiPayload(d, db.maps);
    $('#chatprompt').value = director + '\n\n' + JSON.stringify(payload, null, 2);
    on('#copy', 'click', async () => {
        try {
            await navigator.clipboard.writeText($('#chatprompt').value);
            announce('Regieanweisung kopiert.');
        }
        catch {
            $('#chatprompt').focus();
            $('#chatprompt').select();
            announce('Regieanweisung markiert. Kopiere sie mit dem Systemmenü.');
        }
    });
    on('#editdata', 'click', () => {
        d.stage = 0;
        save();
        render();
    });
    on('#script', 'input', e => {
        d.script = e.target.value;
        save();
    });
    on('#generate', 'click', async (e) => {
        const b = e.currentTarget, old = d.script;
        b.disabled = true;
        b.textContent = 'Astra schreibt …';
        try {
            const resp = await fetch(connectedURL, { method: 'POST', headers: { 'Content-Type': 'application/json', 'Authorization': 'Bearer ' + pass }, body: JSON.stringify(payload), signal: AbortSignal.timeout(60000) });
            if (!resp.ok)
                throw Error(resp.status === 401 ? 'Zugangscode prüfen.' : 'Dienst meldet HTTP ' + resp.status + '.');
            const data = await resp.json();
            if (typeof data.script !== 'string' || !data.script.trim())
                throw Error('Der Dienst hat kein Drehbuch geliefert.');
            if (db.draft !== d || !b.isConnected)
                return;
            if (d.script !== old && !confirm('Deine zwischenzeitliche Änderung durch die neue Fassung ersetzen?'))
                return;
            d.script = data.script.trim();
            $('#script').value = d.script;
            save();
            announce('Astra hat den Entwurf überarbeitet.');
        }
        catch (ex) {
            if (b.isConnected)
                error('Live-Astra ist nicht erreichbar. ' + ex.message + ' Der bisherige Entwurf ist verfügbar.');
        }
        finally {
            b.textContent = 'Mit Astra neu schreiben ✦';
            b.disabled = false;
        }
    });
    on('#finish', 'submit', e => {
        e.preventDefault();
        const script = $('#script').value.trim();
        storeWord(d, {chars: d.chars.map(c => ({ ...c })), script, castMap: Object.fromEntries(required(d).map(r => [r.id, db.maps[r.id]]))});
    });
}
function storeWord(d, details) {
    const id = globalThis.crypto?.randomUUID?.() || Date.now().toString(36) + '-' + Math.random().toString(36).slice(2);
    db.films.unshift({id, term:d.term, meaning:d.meaning, course:d.course, ...details, created:Date.now(), reviews:0});
    db.draft = null;
    if (!save()) {
        db.films.shift();
        db.draft = d;
        return;
    }
    go('film/' + id);
    announce('Wort gespeichert.');
}
function deleteFilm(film) {
    const reading = film.chars.map(c => pinyinLabel(c.py)).join(' ');
    if (!confirm('„' + film.term + '“ (' + reading + ' · ' + film.meaning + ') mit diesem Drehbuch und seinem Abfragestand löschen?')) return;
    try {
        const stored = localStorage.getItem(storeKey);
        const current = upgradeActorKeys(stored ? JSON.parse(stored) : fresh());
        if (!validBackup(current)) throw Error();
        current.films = current.films.filter(item => item.id !== film.id);
        pruneReviewState(current);
        localStorage.setItem(storeKey, JSON.stringify(current));
        db = current;
        deviceSync.schedule();
    } catch {
        announce('Das Wort konnte nicht aus dem Browserspeicher gelöscht werden.');
        return;
    }
    quiz = null;
    go('archiv');
    announce('„' + film.term + '“ gelöscht.');
}
function filmPage(f) {
    if (!f) {
        go('archiv');
        return;
    }
    const link = f.mode === 'link';
    const assembly = link ? linkPieces(f) : '<details class="setting"><summary>Persönliche Besetzung</summary>' + castByScene(f, f.castMap || db.maps) + '</details>';
    const toggle = link ? '<label class="link-check"><input type="checkbox" id="word-review"' + (f.wordReview ? ' checked' : '') + '> Wortbedeutung mit Spaced Repetition üben</label>' : '';
    write('<a class="back link" href="#archiv">← Zum Archiv</a><section class="widesheet film-sheet">' + title(link ? 'Living Link' : 'Dein Drehbuch', esc(f.term), '') + '<p>' + esc(f.chars.map(c => pinyinLabel(c.py)).join(' ')) + ' · ' + esc(f.meaning) + '</p>' + listenControl() + '<div class="actions">' + button('quizfilm', link ? 'Wortbedeutung abfragen →' : 'Jetzt abfragen →', 'primary') + button('edit', link ? 'Eselsbrücke bearbeiten' : f.script ? 'Text bearbeiten' : 'Drehbuch ergänzen', 'quiet') + button('delete-film', 'Wort löschen', 'quiet danger') + '</div>' + '<details class="setting"><summary>Level und Phase · ' + (f.course?.level ? 'Level ' + f.course.level : 'Level offen') + ' · ' + (f.course?.phase ? 'Phase ' + f.course.phase : 'Phase offen') + '</summary><form id="film-course" class="sheet">' + courseFields(f.course) + '<div><button class="quiet">Zuordnung speichern</button></div></form></details>' + (link ? assembly + toggle : '') + '<div class="shelf"><p class="filmtext" id="story">' + esc(f.script) + '</p><div id="editarea"></div></div>' + (link ? '' : assembly) + '<form id="next-word" class="panel sheet next-word"><label>Nächstes Wort hinzufügen<input id="next-term" required lang="zh" autocomplete="off" placeholder="Zeichen oder Wort"></label><div><button class="primary">Wort starten →</button></div>' + errBox + '</form></section>');
    bindListen(f);
    $('#next-word').insertAdjacentHTML('beforebegin',lab.sceneEditor(f));
    lab.bindEditor(f);
    on('#film-course', 'submit', e => {
        e.preventDefault();
        const previous = f.course;
        f.course = readCourse(e.currentTarget);
        if (!save()) { f.course = previous; return; }
        filmPage(f);
        announce('Level und Phase gespeichert.');
    });
    on('#word-review', 'change', e => {
        f.wordReview = e.target.checked;
        save();
        render();
    });
    on('#next-word', 'submit', e => {
        e.preventDefault();
        startTerm($('#next-term').value);
    });
    on('#quizfilm', 'click', () => beginQuiz(reviewCards(db, f, true)));
    on('#delete-film', 'click', () => deleteFilm(f));
    on('#edit', 'click', () => {
        $('#story').hidden = true;
        $('#edit').disabled = true;
        $('#editarea').innerHTML = '<label>' + (link ? 'Eselsbrücke' : 'Drehbuch bearbeiten') + '<textarea id="revise" rows="10"></textarea></label><div class="actions">' + button('commit', 'Änderung speichern', 'primary') + button('cancel', 'Abbrechen', 'quiet') + '</div>';
        $('#revise').value = f.script;
        on('#cancel', 'click', render);
        on('#commit', 'click', () => {
            const s = $('#revise').value.trim();
            f.script = s;
            save();
            render();
        });
    });
}
const fundusFields = {
    actor: ['Anlaut', 'Person oder Figur', 'z. B. Mira'],
    set: ['Finale', 'Dein Set', 'z. B. mein Elternhaus'],
    room: ['Ton', 'Dein Ton-Ort', 'z. B. die Küche'],
    prop: ['Zeichen oder Komponente', 'Dein Requisit', 'z. B. ein Zauberstab']
};
function fundusTiles(type, keys) {
    return '<div class="fundus-grid">' + keys.map(key => {
        const id = type + ':' + key, value = db.maps[id];
        const label = type === 'actor' ? key : keyLabel({type, key});
        return '<button type="button" class="fundus-tile' + (value ? '' : ' available') + '" data-slot="' + attr(key) + '">' +
            '<span class="slot-key"' + (type === 'prop' ? ' lang="zh"' : '') + '>' + esc(label) + '</span>' +
            mappingPhoto(id, db.maps) + '<span class="slot-name">' + esc(value || 'Besetzen +') + '</span></button>';
    }).join('') + '</div>';
}
function fundusCatalog(type, entries) {
    const keys = entries.map(([id]) => id.slice(id.indexOf(':') + 1));
    if (type !== 'actor') return fundusTiles(type, keys);
    const extra = keys.filter(key => !actorGroups.some(group => group.keys.includes(key)));
    const groups = extra.length ? [...actorGroups, {label:'Weitere Actors', keys:extra}] : actorGroups;
    return groups.map(({label, keys}) => '<section class="actor-group"><h3>' + label + '</h3>' +
        fundusTiles(type, keys) + '</section>').join('');
}
function fundusForm(type) {
    const [keyLabelText, valueLabel, example] = fundusFields[type];
    let keyField;
    if (type === 'prop') {
        keyField = '<input id="addkey" placeholder="z. B. 一" aria-describedby="prop-match" required autocomplete="off">';
    } else {
        const field = type === 'set' ? 'final' : 'actor';
        const keys = type === 'actor' ? actorGroups.flatMap(g => g.keys) : type === 'room' ? ['1','2','3','4','5'] :
            [...new Set(Array.from(syllables, py => sound(py)[field]))].sort((a,b) => a.localeCompare(b,'de'));
        const free = keys.filter(key => !Object.hasOwn(db.maps,type + ':' + key));
        if (!free.length) return '<p class="hint">Alle Elemente dieser Kategorie sind zugeordnet.</p>';
        const option = key => '<option value="' + attr(key) + '">' + esc(keyLabel({type,key})) + '</option>';
        const items = type === 'actor' ? actorGroups.map(g => {
            const open = g.keys.filter(key => free.includes(key));
            return open.length ? '<optgroup label="' + g.label + '">' + open.map(option).join('') + '</optgroup>' : '';
        }).join('') : free.map(option).join('');
        keyField = '<select id="addkey" required><option value="">Bitte wählen</option>' + items + '</select>';
    }
    return '<form id="add-mapping" class="sheet widesheet"><div class="fields"><label>' +
        keyLabelText + keyField + '</label>' + textInput(valueLabel,'id="addval"','','required maxlength="180" placeholder="' + example + '"') +
        '</div>' + (type === 'prop' ? '<p id="prop-match" role="status" aria-live="polite" aria-atomic="true"></p>' : '') +
        courseFields() + photoField(type) + '<p class="error" id="add-error" role="alert"></p><div><button class="primary">' + names[type] + ' speichern</button>' +
        (type === 'prop' ? '<button type="button" class="quiet danger" id="delete-matched" hidden>Requisit löschen</button>' : '') + '</div></form>';
}
function addMapping(event) {
    event.preventDefault();
    const key = $('#addkey').value.trim(), value = $('#addval').value.trim();
    if (!key || !value || (filterType === 'prop' && parseComponentInput(key).join(' ') !== key) ||
        (filterType === 'prop' && parseComponentInput(key).length !== 1)) {
        $('#add-error').textContent = 'Bitte ein einzelnes Element und deine persönliche Zuordnung eingeben.';
        return;
    }
    const id = filterType + ':' + key;
    const form = event.currentTarget;
    const done = () => {
        fundus();
        announce(keyLabel({type:filterType,key}) + ' → ' + value + ' gespeichert.');
        $('#fundus-add summary')?.focus();
    };
    if (Object.hasOwn(db.maps,id)) {
        if (filterType === 'prop' && form.dataset.editId === id)
            changeMapping(form, id, value, done);
        else
            $('#add-error').textContent = 'Bereits zugeordnet: ' + db.maps[id] + '. Unter „Zuordnung ändern“ kannst du sie bearbeiten.';
        return;
    }
    const course = readCourse(form);
    commitMapping(form, id, () => { db.maps[id]=value; setMappingCourse(id, course); }, done);
}
function changeMapping(form, id, value, done) {
    const course = readCourse(form);
    const draft = db.draft;
    const affectsDraft = draft?.stage === 2 && value !== db.maps[id] && draft.chars.some(c =>
        slotList(c).some(slot => slot.id === id && !(slot.type === 'room' && c.room)));
    if (affectsDraft && !confirm('Den offenen Szenenentwurf mit der geänderten Besetzung neu erstellen?')) return;
    commitMapping(form, id, () => {
        for (const film of db.films)
            if (film.mode !== 'link' && !film.castMap)
                film.castMap = Object.fromEntries(required(film).map(slot => [slot.id, db.maps[slot.id]]));
        db.maps[id] = value;
        setMappingCourse(id, course);
        pruneReviewState(db);
        if (affectsDraft) draft.script = scriptFor(draft, db.maps);
    }, done);
}
function deleteProp(id) {
    if (!id?.startsWith('prop:') || !db.maps[id]) return;
    const name = db.maps[id];
    if (!confirm('Requisit „' + name + '“ für ' + id.slice(5) + ' aus dem Fundus löschen? Die zugehörigen Requisitenkarten werden entfernt. Gespeicherte Filme behalten ihre Besetzung.')) return;
    let photo;
    try {
        const saved = localStorage.getItem(storeKey);
        const state = upgradeActorKeys(JSON.parse(saved));
        if (!validBackup(state) || state.maps[id] !== name) throw Error();
        for (const film of state.films) {
            if (film.mode === 'link' || !required(film).some(slot => slot.id === id)) continue;
            film.castMap ||= Object.fromEntries(required(film).map(slot => [slot.id,state.maps[slot.id]]));
            if (!film.removedPropCards?.includes(id)) (film.removedPropCards ||= []).push(id);
        }
        const draft = state.draft;
        if (draft?.stage === 2 && required(draft).some(slot => slot.id === id)) {
            if (draft.script === scriptFor(draft,state.maps)) draft.script = '';
            draft.stage = 1;
        }
        if (draft?.pending) delete draft.pending[id];
        photo = state.photoRefs?.[id];
        if (state.photoRefs) delete state.photoRefs[id];
        if (state.mappingCourses) delete state.mappingCourses[id];
        delete state.maps[id];
        pruneReviewState(state);
        localStorage.setItem(storeKey, JSON.stringify(state));
        db = state;
        deviceSync.schedule();
    } catch {
        announce('Das Requisit konnte nicht gelöscht werden. Öffne den Fundus erneut.');
        return;
    }
    quiz = null;
    fundus();
    announce('Requisit gelöscht.');
    if (photo && !Object.values(db.photoRefs || {}).includes(photo))
        dropPhotos([photo]).catch(() => announce('Requisit gelöscht. Das Foto konnte nicht aus dem Gerätespeicher entfernt werden.'));
}
function toneTiles() {
    const tiles = toneRooms.slice(1).map((rooms, index) => {
        const tone = String(index + 1), current = db.maps['room:' + tone];
        const choices = [...new Set([...rooms, current].filter(Boolean))];
        const options = choices.map(room => '<option value="' + attr(room) + '"' +
            (room === current ? ' selected' : '') + '>' + esc(room) + '</option>').join('');
        return '<form class="fundus-tile tone-tile" data-tone="' + tone + '"><label><span class="slot-key">' +
            keyLabel({type:'room', key:tone}) + '</span><select>' + (current ? '' : '<option disabled selected>Ort wählen</option>') +
            options + '<option value="">Eigenen Ort eingeben …</option></select></label>' +
            '<div class="tone-custom" hidden><label>Eigener Ort<input maxlength="180" autocomplete="off"></label>' +
            '<button class="quiet">Ort speichern</button></div></form>';
    }).join('');
    return '<p class="hint">Wähle den Standardort für neue Filme. Die Auswahl wird sofort gespeichert.</p><div class="fundus-grid">' + tiles + '</div>';
}
function bindToneTiles() {
    all('[data-tone]').forEach(form => {
        const tone = form.dataset.tone, id = 'room:' + tone, select = form.querySelector('select');
        const custom = form.querySelector('.tone-custom'), input = form.querySelector('input');
        function commit(value) {
            changeMapping(form, id, value, () => {
                fundus();
                $('[data-tone="' + tone + '"] select').focus();
                announce(keyLabel({type:'room', key:tone}) + ' · ' + value + ' gespeichert.');
            });
            if (form.isConnected) {
                if (db.maps[id]) select.value = db.maps[id];
                else select.selectedIndex = 0;
                custom.hidden = true;
            }
        }
        select.onchange = () => {
            custom.hidden = Boolean(select.value);
            if (select.value) commit(select.value);
            else { input.value = ''; input.focus(); }
        };
        form.onsubmit = e => {
            e.preventDefault();
            if (custom.hidden) return;
            const value = input.value.trim();
            if (value) commit(value);
            else { input.focus(); announce('Gib deinen Ton-Ort ein.'); }
        };
    });
}
function fundus() {
    const entries = Object.entries(db.maps).filter(([k]) => k.startsWith(filterType + ':')).sort(([a], [b]) => a.localeCompare(b, 'de'));
    const roomTab = filterType === 'room';
    const form = roomTab ? '' : fundusForm(filterType);
    const addPanel = form.startsWith('<form') ? '<details id="fundus-add" class="setting"' +
        (!entries.length && filterType !== 'actor' ? ' open' : '') + '><summary>' + names[filterType] +
        ' hinzufügen</summary>' + form + '</details>' : '';
    write(title('Besetzung', 'Dein Fundus', 'Lege Actors, Sets, Ton-Orte und Requisiten einzeln an. Astra übernimmt sie in deine Filme.') + '<div class="pills chipline">' + Object.entries({ actor: 'Actors', set: 'Sets', room: 'Ton-Orte', prop: 'Requisiten' }).map(([k, v]) => '<button class="chip" data-filter="' + k + '" aria-pressed="' + (k === filterType) + '">' + v + '</button>').join('') + '</div>' + addPanel + (roomTab ? toneTiles() : fundusCatalog(filterType, entries)));
    const addForm = $('#add-mapping');
    bindPhotoField(addForm, () => db.photoRefs?.[addForm.dataset.editId]);
    on('#add-mapping','submit',addMapping);
    if (filterType === 'prop') {
        const keyField = $('#addkey'), status = $('#prop-match'), submit = $('#add-mapping button.primary');
        const nameField = $('#addval');
        const remove = $('#delete-matched');
        remove.onclick = () => deleteProp(addForm.dataset.editId);
        let newName = '', newCourse = {};
        const showMatch = () => {
            const key = keyField.value.trim();
            const existing = db.maps['prop:' + key];
            remove.hidden = !existing;
            status.textContent = existing ? 'Bereits im Fundus: ' + key + ' → ' + existing : '';
            const editId = existing ? 'prop:' + key : '';
            if (editId !== (addForm.dataset.editId || '')) {
                if (!addForm.dataset.editId) { newName = nameField.value; newCourse = readCourse(addForm); }
                fillCourse(addForm, editId ? db.mappingCourses?.[editId] : newCourse);
                addForm.dataset.editId = editId;
                nameField.value = existing || newName;
                addForm.photoField?.reset();
            }
            submit.textContent = existing ? 'Änderung speichern' : 'Requisit speichern';
            $('#add-error').textContent = '';
        };
        keyField.addEventListener('input', showMatch);
        keyField.addEventListener('compositionend', showMatch);
        showMatch();
    }
    if (roomTab) bindToneTiles();
    if (!roomTab && entries.length) {
        const edit = document.createElement('form');
        edit.className = 'panel sheet widesheet';
        edit.innerHTML = '<h3>Zuordnung ändern</h3><label>Element<select id="editkey">' + entries.map(([id]) => '<option value="' + attr(id) + '">' + esc(keyLabel({ type: filterType, key: id.slice(id.indexOf(':') + 1) })) + '</option>').join('') + '</select></label><label>Deine Wahl<input id="newval" maxlength="180" required></label>' + courseFields() + photoField(filterType) + '<small>Die Änderung gilt für neue Drehbücher. Gespeicherte Filme behalten ihre Besetzung.</small><div><button class="quiet">Änderung speichern</button>' + (filterType === 'prop' ? button('delete-prop','Requisit löschen','quiet danger') : '') + '</div>';
        app.append(edit);
        on('#delete-prop', 'click', () => deleteProp($('#editkey').value));
        bindPhotoField(edit, () => db.photoRefs?.[$('#editkey').value]);
        const change = () => { $('#newval').value = db.maps[$('#editkey').value]; fillCourse(edit, db.mappingCourses?.[$('#editkey').value]); edit.photoField?.reset(); };
        change();
        on('#editkey', 'change', change);
        edit.onsubmit = e => {
            e.preventDefault();
            const id = $('#editkey').value, v = $('#newval').value.trim();
            if (!v)
                return;
            changeMapping(edit, id, v, () => { fundus(); announce('Zuordnung geändert.'); });
        };
    }
    all('[data-slot]').forEach(tile => tile.onclick = () => {
        const key = tile.dataset.slot, id = filterType + ':' + key;
        if (Object.hasOwn(db.maps, id)) {
            $('#editkey').value = id;
            $('#editkey').dispatchEvent(new Event('change'));
            $('#newval').focus();
        } else {
            $('#fundus-add').open = true;
            $('#addkey').value = key;
            $('#addval').focus();
        }
    });
    all('[data-filter]').forEach(b => b.onclick = () => {
        filterType = b.dataset.filter;
        fundus();
    });
}
const practiceFilter = {level:'all', phase:'all', type:'core'};
const practiceTypes = {core:'Wörter, Einzelzeichen und Requisiten', word:'Wortbedeutungen (inkl. Living Links)', character:'Nur Einzelzeichen',
    prop:'Requisit → Komponente', forward:'Komponente → Requisit', actor:'Nur Actors', set:'Nur Sets', room:'Nur Ton-Orte', all:'Alle Kartenarten'};
const gradeNames = {again:'Falsch', hard:'Schwer', good:'Gut', easy:'Leicht'};
function matchesPractice(card) {
    const {type, level, phase} = practiceFilter;
    if (card.type === 'room') return type === 'room' || (type === 'all' && level === 'all' && phase === 'all');
    const matchesField = (field, value) => value === 'all' || String(field ?? '') === value;
    const matchesType = type === 'all' || (type === 'core' ? ['word','character'].includes(card.type) || card.reverse :
        type === 'prop' ? card.reverse : type === 'forward' ? card.type === 'prop' && !card.reverse : card.type === type);
    return matchesType && card.courses.some(c => matchesField(c.level, level) && matchesField(c.phase, phase));
}
function beginQuiz(cards) {
    if (!cards.length) return;
    // In einer gemischten Runde kommt die erste Bedeutungsfrage vor den Funduskarten.
    const groups = new Map([['word',[]], ['character',[]]]);
    for (const card of cards) {
        if (!groups.has(card.type)) groups.set(card.type, []);
        groups.get(card.type).push(card);
    }
    // With only one pair available, favour the direction due first on the next visit.
    const dueAt = card => db.schedule?.[card.key]?.due ?? 0;
    groups.get('prop')?.sort((a,b) => dueAt(a) - dueAt(b));
    const mixed = [];
    for (let i = 0; mixed.length < cards.length; i++)
        for (const group of groups.values()) if (i < group.length) mixed.push(group[i]);
    const ordered = spacePropCards(mixed);
    quiz = {cards:ordered, total:ordered.length, deferred:mixed.length - ordered.length, correct:0, retries:0, revealed:false, answer:''};
    go('lernen');
}
let practiceTimer;
function practice() {
    clearTimeout(practiceTimer);
    const pool = reviewCards(db, null, true);
    function selector(field, label, options) {
        if (!options.some(([k]) => k === practiceFilter[field])) practiceFilter[field] = 'all';
        return '<label>' + label + '<select data-study-filter="' + field + '">' + options.map(([key, text]) =>
            '<option value="' + attr(key) + '"' + (practiceFilter[field] === key ? ' selected' : '') + '>' + esc(text) + '</option>').join('') + '</select></label>';
    }
    const courseSelects = practiceFilter.type === 'room' ? '' : ['level','phase'].map(field => {
        const label = field === 'level' ? 'Level' : 'Phase';
        const values = new Set(pool.flatMap(c => c.courses.map(course => course[field]).filter(Boolean)));
        return selector(field, label, [['all',field === 'level' ? 'Alle Level' : 'Alle Phasen'],['','Ohne Angabe'],
            ...[...values].sort((a,b) => a-b).map(n => [String(n),label + ' ' + n])]);
    }).join('');
    const controls = courseSelects + selector('type','Kartenarten',Object.entries(practiceTypes));
    const selection = pool.filter(matchesPractice);
    const meanings = selection.filter(c => c.source);
    const paused = meanings.filter(c => c.source.mode === 'link' && c.source.wordReview === false);
    const cards = selection.filter(c => !(c.source?.mode === 'link' && c.source.wordReview === false));
    const due = dueCards(db, cards);
    const msg = cards.length ? due.length + ' von ' + cards.length + ' Karten jetzt fällig' : paused.length ? 'Keine aktiven Karten in dieser Auswahl' : 'Keine Karten in dieser Auswahl';
    let detail = '';
    if (cards.length && !due.length) {
        const next = Math.min(...cards.map(c => db.schedule[c.key].due));
        detail = '<p>Nächste Wiederholung am ' + new Date(next).toLocaleString('de-DE',{dateStyle:'short',timeStyle:'short'}) + ' Uhr.</p>';
        practiceTimer = setTimeout(() => { if (location.hash === '#abfrage') practice(); }, Math.min(2147483647, Math.max(100, next - Date.now() + 50)));
    } else if (!cards.length && !paused.length) detail = '<p>Wähle andere Filter oder ergänze Einträge im Archiv und im Fundus.</p>';
    const pausedNote = paused.length ? '<p class="hint">' + paused.length +
        (paused.length === 1 ? ' Living Link ist' : ' Living Links sind') + ' für die reguläre Wiederholung pausiert.</p>' +
        button('enable-word-reviews','Für Wiederholungen aktivieren','quiet') : '';
    write(title('Gedächtnistraining','Abfrage') + '<section class="panel widesheet"><div class="study-filters">' + controls +
        '</div><h2 class="study-count">' + msg + '</h2>' + detail + '<div class="actions">' +
        (due.length ? button('due','Fällige Karten üben →','primary') : '') +
        (cards.length ? button('study-all','Alle ausgewählten Karten üben','quiet') : '') + '</div>' +
        (meanings.length ? '<div class="actions">' + button('study-meanings','Bedeutungen üben (' + meanings.length + ')','quiet') + '</div>' : '') +
        pausedNote + '</section>' +
        (meanings.length ? '<details class="setting widesheet"><summary>Einzelnes Wort oder Zeichen üben</summary><div class="actions">' +
        meanings.map((c,i) => '<button class="quiet" lang="zh" data-practice="' + i + '">' + esc(c.cue) + '</button>').join('') + '</div></details>' : ''));
    all('[data-study-filter]').forEach(select => select.onchange = () => {
        practiceFilter[select.dataset.studyFilter] = select.value;
        practice();
        $('[data-study-filter="' + select.dataset.studyFilter + '"]').focus();
    });
    on('#due','click',() => beginQuiz(dueCards(db, cards)));
    on('#study-all','click',() => beginQuiz(cards));
    on('#study-meanings','click',() => beginQuiz(meanings));
    on('#enable-word-reviews','click',() => {
        for (const card of paused) card.source.wordReview = true;
        if (!save()) {
            for (const card of paused) card.source.wordReview = false;
            return;
        }
        practice();
        announce('Wortbedeutungen für die Wiederholung aktiviert.');
    });
    all('[data-practice]').forEach(b => b.onclick = () => beginQuiz([meanings[Number(b.dataset.practice)]]));
}
function quizSolution(card) {
    if (!card.source) return '<small>' + (card.reverse ? 'Komponente' : 'Deine Zuordnung') + '</small><p class="' +
        (card.reverse ? 'solution-glyph' : 'break') + '">' + esc(card.reverse ? card.answers.join(' / ') : card.a) + '</p>';
    const f = card.source;
    return '<dl class="study-solution"><dt>' + (card.type === 'word' ? 'Wortbedeutung' : 'Bedeutung (Schlüsselwort)') +
        '</dt><dd>' + esc(card.a) + '</dd><dt>Pinyin</dt><dd>' + esc(f.chars.map(c => pinyinLabel(c.py)).join(' ')) +
        '</dd></dl>' + listenControl() + (card.type === 'character' ? mapGrid(slotList(f.chars[0]),f.castMap || db.maps,f.chars[0].room) : '');
}
function quizPage() {
    if (!quiz) { go('abfrage'); return; }
    const q = quiz.cards[0];
    if (!q) {
        write('<section class="panel qcard">' + title('Abfrage beendet','Runde abgeschlossen.',
            quiz.correct + ' erinnert · ' + quiz.retries + ' zur Wiederholung in fünf Minuten eingeplant.') +
            (quiz.deferred ? '<p>' + (quiz.deferred === 1 ? 'Eine Gegenkarte folgt' : quiz.deferred + ' Gegenkarten folgen') +
                ' in einer späteren Runde, damit genug Abstand zwischen beiden Richtungen liegt.</p>' : '') +
            '<div class="actions"><a class="button primary" href="#abfrage">Zur Abfrage</a><a class="button" href="#dashboard">Lernstand ansehen</a></div></section>');
        return;
    }
    const labels = {character:'Einzelzeichen', word:'Wort', prop:'Requisit', actor:'Actor', set:'Set', room:'Ton-Ort'};
    const grades = Object.entries(gradeNames).map(([grade,label]) => {
        const now = Date.now(), result = reviewResult(db.schedule?.[q.key],grade,now);
        const days = (result.due - now) / 86400000;
        const interval = grade === 'again' ? '5 Min.' : days + (days === 1 ? ' Tag' : ' Tage');
        return '<button type="button" class="grade" data-grade="' + grade + '"><strong>' + label + '</strong><small>' + interval + '</small></button>';
    }).join('');
    write('<div class="qcard"><a href="#abfrage" class="link back">← Abfrage verlassen</a><section class="panel"><div class="step">' +
        (q.source?.mode === 'link' ? 'Living Link' : labels[q.type]) + ' · Karte ' + (quiz.total - quiz.cards.length + 1) + ' von ' + quiz.total +
        '</div><div class="' + (q.reverse ? 'prop-focus' : 'bigfocus') + '"' + (q.source || (q.type === 'prop' && !q.reverse) ? ' lang="zh"' : '') + '>' + esc(q.cue) +
        '</div><h2 class="challenge">' + esc(q.q) + '</h2><form id="recall" class="sheet"><label>Deine Antwort (optional)<textarea id="answer" rows="2"' +
        (quiz.revealed ? ' readonly' : '') + '></textarea></label>' + (quiz.revealed ?
        '<div class="sample revealed-answer"><span class="answer-seal" aria-hidden="true" lang="zh">印</span>' + quizSolution(q) +
        '</div><div><h3>Nächste Wiederholung</h3><div class="grade-row">' + grades + '</div></div>' :
        '<div><button class="primary">Antwort aufdecken</button></div>') + '</form></section></div>');
    if (quiz.revealed && q.source) bindListen(q.source);
    $('#answer').value = quiz.answer;
    on('#answer','input',e => quiz.answer = e.target.value);
    on('#recall','submit',e => { e.preventDefault(); if (!quiz.revealed) { quiz.revealed = true; quizPage(); } });
    all('[data-grade]').forEach(b => b.onclick = () => {
        if (quiz.cards[0] !== q || !quiz.revealed) return;
        const grade = b.dataset.grade, hit = grade !== 'again', now = Date.now(), day = localDay(now);
        const schedule = db.schedule ||= {}, previous = schedule[q.key];
        const activity = db.activity ||= {}, before = activity[day] || {ratings:0,first:0,hits:0};
        activity[day] = {ratings:before.ratings + 1, first:before.first + 1, hits:before.hits + Number(hit)};
        schedule[q.key] = {...reviewResult(previous,grade,now), reviewedAt:now, recent:((previous?.recent || '') + Number(hit)).slice(-8)};
        if (!save()) {
            if (before.ratings) activity[day] = before; else delete activity[day];
            if (previous) schedule[q.key] = previous; else delete schedule[q.key];
            return;
        }
        quiz.cards.shift();
        if (hit) quiz.correct++; else quiz.retries++;
        quiz.revealed = false;
        quiz.answer = '';
        quizPage();
    });
}
function upgradeActorKeys(state) {
    if (!state || !Array.isArray(state.films)) return state;
    if (state.propCourses !== undefined && state.mappingCourses === undefined) {
        state.mappingCourses = state.propCourses;
        delete state.propCourses;
    }
    for (const film of state.films)
        if (film?.mode === 'link' && film.wordReview === undefined) film.wordReview = true;
    for (const id of Object.keys(state.mappingCourses || {}))
        if (id.startsWith('room:')) delete state.mappingCourses[id];
    for (const [oldId, newId] of [['actor:y', 'actor:yi'], ['actor:w', 'actor:wu']]) {
        const rename = map => {
            if (!map || !Object.hasOwn(map, oldId)) return;
            if (!Object.hasOwn(map, newId)) map[newId] = map[oldId];
            delete map[oldId];
        };
        rename(state.maps);
        rename(state.photoRefs);
        rename(state.mappingCourses);
        rename(state.draft?.pending);
        for (const film of state.films) rename(film?.castMap);
        for (const k of Object.keys(state.schedule || {})) {
            if (!k.startsWith('["' + oldId + '",')) continue;
            const next = k.replace(oldId, newId);
            state.schedule[next] ??= state.schedule[k];
            delete state.schedule[k];
        }
    }
    return state;
}
function validBackup(v) {
    const obj = x => x && typeof x === 'object' && !Array.isArray(x), str = x => typeof x === 'string';
    if (!obj(v) || v.version !== 1 || !obj(v.maps) || !Array.isArray(v.films))
        return false;
    const mapsOk = m => obj(m) && Object.entries(m).every(([k, z]) => /^(actor|set|room|prop):.+$/u.test(k) && str(z) && z.trim());
    if (!mapsOk(v.maps) || !lab.valid(v.lab))
        return false;
    const count = n => Number.isSafeInteger(n) && n >= 0;
    if (v.activity !== undefined && (!obj(v.activity) || !Object.entries(v.activity).every(([day, a]) =>
        /^\d{4}-\d{2}-\d{2}$/.test(day) && localDay(day + 'T12:00:00') === day &&
        obj(a) && count(a.ratings) && count(a.first) && count(a.hits) && a.ratings > 0 &&
        a.hits <= a.first && a.first <= a.ratings))) return false;
    if (v.schedule !== undefined && (!obj(v.schedule) || !Object.values(v.schedule).every(r =>
        obj(r) && (r.days === undefined || count(r.days) && r.days > 0 && r.days <= 180) && (r.recent === undefined || typeof r.recent === 'string' && /^[01]{0,8}$/.test(r.recent)) && Number.isInteger(r.level) && r.level >= 0 && r.level <= reviewDays.length &&
        Number.isSafeInteger(r.due) && r.due >= 0 && r.due <= 8640000000000000))) return false;
    if (v.photoRefs !== undefined && (!obj(v.photoRefs) || !Object.entries(v.photoRefs).every(
        ([id,key]) => Object.hasOwn(v.maps,id) && photoType(id.split(':')[0]) && str(key) && /^[a-f0-9]{32}$/.test(key)))) return false;
    const courseOk = c => obj(c) && ['level','phase'].every(k => c[k] === undefined || Number.isSafeInteger(c[k]) && c[k] > 0);
    if (v.mappingCourses !== undefined && (!obj(v.mappingCourses) || !Object.entries(v.mappingCourses).every(
        ([id,c]) => Object.hasOwn(v.maps,id) && courseOk(c)))) return false;
    const shape = d => obj(d) && (d.course === undefined || courseOk(d.course)) && str(d.term) && /^\p{Script=Han}+$/u.test(d.term) && str(d.meaning) && (d.mode === undefined || (d.mode === 'link' && [...d.term].length > 1)) && Array.isArray(d.chars) && d.chars.length === [...d.term].length && d.chars.map(c => c?.ch).join('') === d.term && d.chars.every(c => obj(c) && (c.room === undefined || (str(c.room) && c.room.trim())) && str(c.py) && (str(c.parts) || (d.mode === 'link' && c.parts === undefined)) && str(c.gloss));
    const filled = d => d.meaning.trim() && d.chars.every(c => sound(c.py) && partsOf(c.parts).length && c.gloss.trim());
    const ids = new Set();
    for (const f of v.films) {
        if (f?.situations !== undefined && !lab.scenesOK(f.situations)) return false;
        if (f?.removedPropCards !== undefined && (!Array.isArray(f.removedPropCards) ||
            !f.removedPropCards.every(id => str(id) && id.startsWith('prop:')))) return false;
        if (!shape(f) || !str(f.id) || !/^[\w-]+$/.test(f.id) || ids.has(f.id) || !str(f.script))
            return false;
        if (f.mode === 'link') {
            if (!f.meaning.trim() || typeof f.wordReview !== 'boolean' || !f.chars.every(c => sound(c.py))) return false;
        } else if (!filled(f) || !mapsOk(f.castMap || v.maps) || !required(f).every(r => (f.castMap || v.maps)[r.id]))
            return false;
        ids.add(f.id);
    }
    if (v.draft) {
        const d = v.draft;
        if (!shape(d) || !d.chars.every(c => str(c.parts)) || (d.linkNote !== undefined && !str(d.linkNote)) ||
            (d.mode === 'link' && d.stage !== 0) || ![0, 1, 2].includes(d.stage) || !str(d.script) || !obj(d.pending) || !Object.values(d.pending).every(str) || (d.stage > 0 && !filled(d)) || (d.stage === 2 && !required(d).every(r => v.maps[r.id])))
            return false;
    }
    return true;
}
function clearPersonalState() {
    db = fresh();
    quiz = null;
    filterType = 'actor';
    connectedURL = '';
    pass = '';
}
async function resetStudio() {
    if (!confirm('Alle persönlichen Daten von Hanzi Studio in diesem Browser endgültig löschen? Dazu gehören Wörter und Drehbücher, Abfragestände, der offene Entwurf, der Fundus mit seinen Fotos sowie die Astra-Verbindungsdaten.')) return;
    try {
        sessionStorage.removeItem(storeKey + ':pass');
        localStorage.removeItem(storeKey + ':endpoint');
        deviceSync.disconnect();
        appearance.reset();
        localStorage.removeItem(storeKey);
    } catch {
        error('Der Browser konnte das Zurücksetzen nicht abschließen. Bitte versuche es erneut.');
        return;
    }
    clearPersonalState();
    render();
    try {
        if (typeof indexedDB !== 'undefined') await photoTransaction('readwrite', s => s.clear());
    } catch {
        error('Der Lernstand ist zurückgesetzt. Der Fotospeicher konnte nicht geleert werden. Bitte versuche das Zurücksetzen erneut.');
        return;
    }
    go('studio');
    announce('Alle persönlichen Studio-Daten gelöscht.');
}
function settings() {
    write('<section class="widesheet">' + title('Studio', 'Einstellungen &amp; Sicherung') + (db.draft ? '<a href="#entwurf" class="button quiet">← Zurück zum Entwurf für ' + esc(db.draft.term) + '</a>' : '') + '<div class="actions">' + button('appearance-settings','Darstellung anpassen','quiet') + '</div>'+deviceSync.panel()+'<details class="setting" open><summary>Meine Filme sichern</summary><p class="hint">Filme, Entwurf, Zuordnungen und Fotos liegen in diesem Browser. Eine JSON-Sicherung kannst du auch auf einem anderen Gerät einlesen.</p><div class="actions">' + button('export', 'Sicherung exportieren', 'quiet') + '<label class="button quiet">Sicherung einlesen<input id="import" type="file" hidden accept=".json,application/json"></label></div></details><details class="setting" ><summary>Live-Astra verbinden (optional)</summary><p class="hint">Komponentenvorschläge und eigene Drehbücher funktionieren offline. Hier kannst du zusätzlich einen eigenen Dienst anschließen, der die OpenAI-API für neue KI-Vorschläge aufruft. Die App sendet die aktuellen Filmdaten erst beim Klick auf die jeweilige KI-Funktion. Den Dienst und die Anleitung findest du im Download unter „astra-dienst“.</p><form class="sheet" id="connect">' + textInput('HTTPS-Adresse deines eingerichteten Workers', 'id="endpoint"', connectedURL, 'type="url" placeholder="https://dein-dienst.workers.dev" required') + textInput('Persönlicher Dienst-Zugangscode', 'id="token"', pass, 'type="password" required autocomplete="off"') + '<div class="actions"><button class="primary">Verbindung speichern</button>' + button('unlink', 'Verbindung entfernen', 'quiet') + '</div></form></details><details class="setting" id="offline-section" open><summary>Offline lernen</summary><p id="offline-message" role="status">' + esc(offlineMessages[offlineStatus]) + '</p>' + button('offline-prepare','Offline-Paket prüfen und laden','quiet') + '<p class="hint">Öffne die App einmal online, bis „Offline bereit“ erscheint. Karten, Fotos und Wiederholungen werden auf diesem Gerät gespeichert.</p><p class="hint">Auf dem iPhone in Safari „Teilen → Zum Home-Bildschirm“ wählen. In Chrome oder Edge die Installationsfunktion im Browsermenü verwenden.</p></details><details class="setting refs"><summary>Methode und Wörterbücher</summary><p>Die Hanzi Movie Method stammt von Mandarin Blueprint. Hanzi Studio ist ein eigenständiges Lernwerkzeug. Zeichenzerlegungen sind editierbare Vorschläge. Quellen: <a href="https://www.mandarinblueprint.com/blog/new-pinyin-chart/">Pinyin-Tabelle</a>, <a href="https://github.com/skishore/makemeahanzi">Make Me a Hanzi</a>, <a href="https://github.com/drkameleon/complete-hsk-vocabulary">Complete HSK Vocabulary</a>, <a href="https://github.com/hugolpz/audio-cmn">Mandarin-Aufnahmen von Yue Tan und Chen Wang (CC BY-SA)</a> und <a href="./QUELLEN.txt">Datenlizenzen</a>.</p></details>' + '<details class="setting"><summary>Alle Daten löschen</summary><p class="hint">Entfernt Wörter, Drehbücher, Lernfortschritt, Entwurf, Fundus einschließlich Fotos und Verbindungsdaten aus diesem Browser.</p><div class="actions">' + button('reset-studio', 'Alle Daten löschen', 'danger') + '</div></details>' + errBox + '</section>');
    deviceSync.bind();
    showOffline(offlineStatus);
    on('#offline-prepare','click',prepareOffline);
    on('#appearance-settings', 'click', () => appearance.open());
    on('#reset-studio', 'click', resetStudio);
    on('#export', 'click', async () => {
        let snapshot;
        try { snapshot=await backupWithPhotos(); }
        catch { error('Die Sicherung konnte nicht mit allen Fotos erstellt werden.'); return; }
        const u = URL.createObjectURL(new Blob([JSON.stringify(snapshot, null, 2)], { type: 'application/json' }));
        const a = document.createElement('a');
        a.href = u;
        a.download = 'hanzi-studio-' + new Date().toISOString().slice(0, 10) + '.json';
        a.click();
        setTimeout(() => URL.revokeObjectURL(u), 2000);
    });
    on('#import', 'change', async (e) => {
        const file = e.target.files[0];
        if (!file)
            return;
        try {
            const v = upgradeActorKeys(JSON.parse(await file.text()));
            if (!validBackup(v))
                throw Error();
            if (!confirm(v.films.length + ' Filme laden und deinen aktuellen Lernstand durch diese Sicherung ersetzen?'))
                return;
            const field=e.target, current=db;
            const cleaned = await restoreWithPhotos(v, () => field.isConnected && db===current);
            quiz = null;
            render();
            announce(cleaned ? 'Sicherung eingelesen.' : 'Sicherung eingelesen. Alte Fotodateien konnten nicht vollständig entfernt werden.');
        }
        catch {
            error('Die Sicherung konnte nicht geladen werden. Prüfe die Datei und den freien Browserspeicher.');
        }
        finally {
            e.target.value = '';
        }
    });
    on('#connect', 'submit', e => {
        e.preventDefault();
        let url;
        try {
            url = new URL($('#endpoint').value);
            if (url.protocol !== 'https:' || url.username || url.password)
                throw Error();
        }
        catch {
            error('Verwende die HTTPS-Adresse deines eigenen Dienstes.');
            return;
        }
        const token = $('#token').value.trim();
        if (!token) {
            error('Gib den persönlichen Dienst-Zugangscode ein.');
            return;
        }
        connectedURL = url.href;
        pass = token;
        try {
            localStorage.setItem(storeKey + ':endpoint', connectedURL);
            sessionStorage.setItem(storeKey + ':pass', pass);
        }
        catch {
        }
        announce('Verbindungsdaten gespeichert.');
        if (db.draft)
            go('entwurf');
        else
            render();
    });
    on('#unlink', 'click', () => {
        connectedURL = '';
        pass = '';
        try {
            localStorage.removeItem(storeKey + ':endpoint');
            sessionStorage.removeItem(storeKey + ':pass');
        }
        catch {
        }
        render();
        announce('Verbindungsdaten entfernt.');
    });
}
function render() {
    lab.leave();
    const path = location.hash.slice(1) || 'studio';
    const [route, id] = path.split('/');
    document.querySelectorAll('nav a').forEach(a => {
        const section = ({ entwurf: 'studio', film: 'archiv', lernen: 'abfrage' })[route] || route;
        if (a.hash === '#' + section)
            a.setAttribute('aria-current', 'page');
        else
            a.removeAttribute('aria-current');
    });
    if (route === 'entwurf' && db.draft) {
        const d = db.draft;
        if (d.mode === 'link')
            linkEditor(d);
        else if (d.stage === 0)
            editor(d);
        else if (d.stage === 1)
            casting(d);
        else
            scriptEditor(d);
    }
    else if (route === 'labor')
        lab.render(id);
    else if (route === 'dashboard')
        dashboard();
    else if (route === 'archiv')
        archive();
    else if (route === 'film')
        filmPage(db.films.find(f => f.id === id));
    else if (route === 'abfrage')
        practice();
    else if (route === 'lernen')
        quizPage();
    else if (route === 'fundus')
        fundus();
    else if (route === 'optionen')
        settings();
    else
        studio();
}
window.addEventListener('hashchange', () => {
    render();
    app.focus({ preventScroll: true });
    window.scrollTo(0, 0);
});
window.addEventListener('storage', e => {
    if (e.key === storeKey + ':endpoint' && e.newValue === null) {
        connectedURL = '';
        pass = '';
        try { sessionStorage.removeItem(storeKey + ':pass'); } catch {}
        render();
        return;
    }
    if (e.key !== storeKey) return;
    if (e.newValue === null) {
        clearPersonalState();
        try { sessionStorage.removeItem(storeKey + ':pass'); } catch {}
        render();
        return;
    }
    try {
        const next = upgradeActorKeys(JSON.parse(e.newValue));
        if (validBackup(next)) {
            if (progressMerge.same(next.draft,db.draft) && progressMerge.same(progressMerge.snapshot(next),progressMerge.snapshot(db))) {
                db.syncCursor=next.syncCursor;
                return;
            }
            db = next;
            quiz = null;
            render();
        }
    }
    catch {
    }
});
let offlineCheck = 0;
const offlineMessages = {
    preparing:'Offline-Dateien werden auf diesem Gerät vorbereitet …',
    ready:'Offline bereit. Du kannst die App auf diesem Gerät ohne Internet neu öffnen und lernen.',
    failed:'Offline-Paket unvollständig. Stelle eine Verbindung her und versuche es erneut.',
    unsupported:'Öffne die App über ihre HTTPS-Adresse auf GitHub Pages in einem Browser mit Offline-Unterstützung.'
};
function showOffline(status) {
    offlineStatus = status;
    const message = document.getElementById('offline-message');
    if (message) message.textContent = offlineMessages[status];
    const label = document.getElementById('offline-short');
    if (label) label.textContent = status === 'ready' ? (navigator.onLine === false ? 'Du lernst offline' : 'Offline bereit') : 'Offline-Lernen';
    const action = document.getElementById('offline-prepare');
    if (action) action.disabled = status === 'preparing' || status === 'unsupported';
}
async function prepareOffline() {
    const attempt = ++offlineCheck;
    const update = status => { if (attempt === offlineCheck) showOffline(status); };
    if (!('serviceWorker' in navigator) || location.protocol === 'file:') { update('unsupported'); return; }
    update('preparing');
    let channel, timer;
    try {
        const deadline = new Promise((_,reject) => { timer = setTimeout(() => reject(Error('Zeitlimit')), 90000); });
        const prepare = async () => {
            const api = navigator.serviceWorker;
            let registration = await api.getRegistration('./');
            if (!registration?.active) registration = await api.register('./sw.js');
            else if (navigator.onLine !== false) registration.update().catch(() => {});
            const worker = registration.active || (await api.ready).active;
            if (attempt !== offlineCheck) return;
            channel = new MessageChannel();
            await new Promise((resolve,reject) => {
                channel.port1.onmessage = event => event.data?.ready === true ? resolve() : reject(Error('Cache unvollständig'));
                worker.postMessage({type:'prepare-offline'},[channel.port2]);
            });
        };
        await Promise.race([prepare(),deadline]);
        update('ready');
    } catch { update('failed'); }
    finally { clearTimeout(timer); channel?.port1.close(); }
}
if ('serviceWorker' in navigator)
    navigator.serviceWorker.addEventListener('controllerchange',prepareOffline);
window.addEventListener('online',prepareOffline);
window.addEventListener('offline',() => showOffline(offlineStatus));
prepareOffline();
deviceSync.start();
render();
if (loadIssue)
    announce(loadIssue);
