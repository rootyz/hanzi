const vowels = 'aeiouü', toneLetters = ['āēīōūǖ', 'áéíóúǘ', 'ǎěǐǒǔǚ', 'àèìòùǜ'];
const syllables = new Set(`a ai an ang ao ba bai ban bang bao bei ben beng bi bian biao bie bin bing bo bu ca cai can cang cao ce cen ceng cha chai chan chang chao che chen cheng chi chong chou chu chua chuai chuan chuang chui chun chuo ci cong cou cu cuan cui cun cuo da dai dan dang dao de dei den deng di dia dian diao die ding diu dong dou du duan dui dun duo e ei en eng er fa fan fang fei fen feng fiao fo fou fu ga gai gan gang gao ge gei gen geng gong gou gu gua guai guan guang gui gun guo ha hai han hang hao he hei hen heng hong hou hu hua huai huan huang hui hun huo ji jia jian jiang jiao jie jin jing jiong jiu ju juan jue jun ka kai kan kang kao ke kei ken keng kong kou ku kua kuai kuan kuang kui kun kuo la lai lan lang lao le lei leng li lia lian liang liao lie lin ling liu lo long lou lu luan lun luo lü lüe ma mai man mang mao me mei men meng mi mian miao mie min ming miu mo mou mu na nai nan nang nao ne nei nen neng ni nian niang niao nie nin ning niu nong nou nu nuan nun nuo nü nüe o ou pa pai pan pang pao pei pen peng pi pian piao pie pin ping po pou pu qi qia qian qiang qiao qie qin qing qiong qiu qu quan que qun ran rang rao re ren reng ri rong rou ru rua ruan rui run ruo sa sai san sang sao se sen seng sha shai shan shang shao she shei shen sheng shi shou shu shua shuai shuan shuang shui shun shuo si song sou su suan sui sun suo ta tai tan tang tao te tei teng ti tian tiao tie ting tong tou tu tuan tui tun tuo wa wai wan wang wei wen weng wo wu xi xia xian xiang xiao xie xin xing xiong xiu xu xuan xue xun ya yan yang yao ye yi yin ying yo yong you yu yuan yue yun za zai zan zang zao ze zei zen zeng zha zhai zhan zhang zhao zhe zhei zhen zheng zhi zhong zhou zhu zhua zhuai zhuan zhuang zhui zhun zhuo zi zong zou zu zuan zui zun zuo`.split(' '));
const actorGroups = [
    {label: 'Male Actors', keys: 'Ø b p m f d t n l z c s zh ch sh r g k h'.split(' ')},
    {label: 'Female Actors', keys: 'yi bi pi mi di ti ni li ji qi xi'.split(' ')},
    {label: 'Fictional Actors', keys: 'wu bu pu mu fu du tu nu lu zu cu su zhu chu shu ru gu ku hu'.split(' ')},
    {label: 'Wildcard Actors', keys: 'yu nü lü ju qu xu'.split(' ')}
];
function sound(text) {
    let raw = String(text || '').trim().toLowerCase().replaceAll('u:', 'ü').replaceAll('v', 'ü').normalize('NFC');
    const digit = raw.match(/[0-5]$/)?.[0];
    if (digit)
        raw = raw.slice(0, -1);
    let base = '', mark = 0;
    for (const c of raw) {
        const t = toneLetters.findIndex(s => s.includes(c));
        if (t < 0) {
            base += c;
            continue;
        }
        if (mark)
            return null;
        mark = t + 1;
        base += vowels[toneLetters[t].indexOf(c)];
    }
    if (!syllables.has(base) || mark && digit && mark !== Number(digit))
        return null;
    const tone = mark || Number(digit) || 5;
    let marked = base;
    if (tone < 5) {
        let i = base.indexOf('a');
        if (i < 0)
            i = base.indexOf('e');
        if (i < 0)
            i = base.indexOf('ou');
        if (i < 0)
            i = Math.max(...Array.from(vowels, c => base.lastIndexOf(c)));
        marked = base.slice(0, i) + toneLetters[tone - 1][vowels.indexOf(base[i])] + base.slice(i + 1);
    }
    let init = base.match(/^(zh|ch|sh|[bpmfdtnlgkhjqxrzcswy])/)?.[0] || '', end = base.slice(init.length), actor = init || 'Ø';
    if (base === 'er') {
        actor = 'Ø';
        end = '';
    }
    else if (init === 'y') {
        actor = 'yi';
        if (end.startsWith('u')) {
            actor = 'yu';
            end = end.slice(1);
        }
        else if (end.startsWith('i'))
            end = end.slice(1);
    }
    else if (init === 'w') {
        actor = 'wu';
        if (end === 'u')
            end = '';
    }
    else if (/^(zh|ch|sh|r|z|c|s)$/.test(init) && end === 'i')
        end = '';
    else if (/^[jqx]$/.test(init) && end[0] === 'u') {
        actor = init + 'u';
        end = end.slice(1);
    }
    else if (end[0] && 'iuü'.includes(end[0])) {
        const glide = end[0];
        actor = init + glide;
        end = end.slice(1);
        if (glide === 'i' && end === 'u')
            end = 'ou';
        if (glide === 'u' && end === 'i')
            end = 'ei';
    }
    const final = ({ n: '(e)n', en: '(e)n', ng: '(e)ng', eng: '(e)ng', '': 'Ø' })[end] || end;
    return { base, tone, marked, numeric: base + tone, actor, final };
}
const pinyinLabel = s => s.split(/\s+/).map(t => sound(t)?.marked || t).join(' ');
const partsOf = s => String(s || '').trim().split(/[\s,，、]+/u).filter(Boolean);
function options(key, words) {
    const own = basics[key] || [], dataset = Object.hasOwn(words, key) ? words[key] : [];
    const seen = new Set();
    return [...own, ...dataset].filter(([py]) => {
        const id = pinyinLabel(py).toLowerCase();
        if (seen.has(id))
            return false;
        seen.add(id);
        return true;
    });
}
function initialParts(ch, chars) {
    if (baseProps[ch])
        return baseProps[ch];
    const ids = chars[ch]?.[1];
    return !ids || ids.includes('？') ? ch : [...ids].filter(c => !/[⿰-⿿]/u.test(c)).join(' ') || ch;
}
function parseComponentInput(value) {
    return partsOf(String(value || '').replace(/[+＋]/gu, ' '));
}
function lexiconParts(ch, characters) {
    const ids = characters[ch]?.[1];
    if (!ids || /[？?]/u.test(ids)) return [];
    const parts = Array.from(ids).filter(c => !/[⿰-⿿]/u.test(c));
    return parts.length > 1 ? parts : [];
}
function componentOptions(ch, characters, remembered = '') {
    const choices = new Map();
    function add(parts, label) {
        const value = parts.join(' ');
        if (value && !choices.has(value)) choices.set(value, {value, label});
    }
    add(partsOf(remembered), 'Zuletzt verwendet');
    const mnemonic = partsOf(baseProps[ch]);
    const lexical = lexiconParts(ch, characters);
    if (mnemonic.length > 1) add(mnemonic, 'Merkzerlegung');
    if (ch === '森') add(['木', '林'], 'In zwei Gruppen');
    if (ch === '晶') add(['日', '昌'], 'In zwei Gruppen');
    add(lexical, 'Aus dem Zeichenlexikon');
    // Split one distinct component at a time so the learner can compare levels of detail.
    const roots = [...new Set([mnemonic.join(' '), lexical.join(' ')])].filter(Boolean);
    for (const root of roots) {
        const parts = partsOf(root);
        if (parts.length < 2) continue;
        for (const part of new Set(parts)) {
            const more = lexiconParts(part, characters);
            const split = more.length ? more : partsOf(baseProps[part]);
            if (split.length < 2 || split.includes(part)) continue;
            add(parts.flatMap(c => c === part ? split : [c]), part + ' weiter zerlegt');
        }
    }
    add([ch], 'Als Ganzes merken');
    return [...choices.values()];
}
function matching(opts, py) {
    const p = sound(py);
    return opts.find(o => sound(o[0])?.numeric === p?.numeric);
}
function termDraft(term, characters, words, variant = 0) {
    const choices = options(term, words), word = choices[variant], readings = word?.[0]?.split(/\s+/) || [];
    const chars = [...term].map((ch, i) => {
        const c = characters[ch], opts = options(ch, words);
        const py = readings[i] || opts[0]?.[0] || c?.[0]?.[0] || '';
        const known = matching(opts, py);
        const gloss = known?.[1] || (!readings[i] || c?.[0]?.some(v => sound(v)?.numeric === sound(py)?.numeric) ? c?.[2] : '') || '';
        return { ch, py: sound(py)?.marked || py, gloss, parts: initialParts(ch, characters) };
    });
    return { term, meaning: word?.[1] || (chars.length === 1 ? chars[0].gloss : ''), chars, stage: 0, script: '', variant, knownWord: Boolean(word), pending: {} };
}
function slotList(c) {
    const s = sound(c.py);
    return [{ type: 'actor', key: s.actor }, { type: 'set', key: s.final }, { type: 'room', key: String(s.tone) }, ...partsOf(c.parts).map(key => ({ type: 'prop', key }))].map(x => ({ ...x, id: x.type + ':' + x.key }));
}
function required(d) {
    const slots = new Map();
    for (const c of d.chars) {
        for (const r of slotList(c)) {
            if (!slots.has(r.id))
                slots.set(r.id, { ...r, ch: c.ch, py: c.py });
        }
    }
    return [...slots.values()];
}
const names = { actor: 'Actor', set: 'Set', room: 'Ton-Ort', prop: 'Requisit' };
function keyLabel(r) {
    return r.type === 'actor' ? (r.key === 'Ø' ? 'Ø (Null-Anlaut)' : r.key + '-') : r.type === 'set' ? (r.key === 'Ø' ? 'Ø (Null-Finale)' : '-' + r.key) : r.type === 'room' ? (r.key === '5' ? 'neutraler Ton' : r.key + '. Ton') : r.key;
}
function promptFor(r) {
    return ({ actor: 'Wer spielt deinen Actor für ' + keyLabel(r) + '?', set: 'Welchen Ort hast du für ' + keyLabel(r) + ' gewählt?', room: 'Wo spielt bei dir der ' + (r.key === '5' ? 'neutrale Ton' : r.key + '. Ton') + '?', prop: 'Was ist dein Requisit für ' + r.key + '?' })[r.type];
}
function hintFor(r) {
    if (r.type === 'room')
        return 'Ein möglicher Ton-Ort ist „' + toneRooms[Number(r.key)].join('“ oder „') + '“. Du kannst deinen eigenen festlegen.';
    if (r.type === 'actor') {
        const group = actorGroups.find(g => g.keys.includes(r.key));
        return (group ? group.label + '. ' : '') + 'Wähle eine Person oder Figur, die du sofort vor dir siehst.';
    }
    if (r.type === 'set')
        return 'Wähle einen konkreten Ort, den du gut kennst.';
    return 'Wähle einen Gegenstand, den du dir bildlich vorstellen kannst.';
}
function cast(c, maps) {
    const [actor, set, room, ...props] = slotList(c).map(r => maps[r.id]);
    return { actor, set, room: c.room || room, props };
}
function scriptFor(d, maps) {
    const scenes = d.chars.map(c => {
        const a = cast(c, maps), props = a.props.map(p => '„' + p + '“'), meaning = c.gloss;
        const action = actionImages[c.ch] && basics[c.ch]?.[0][1] === meaning ? actionImages[c.ch] : visualMeaning(meaning) || 'Beim Aufprall erscheint in riesigen Buchstaben „' + meaning + '“. ' + a.actor + ' ruft das Wort, bis der ganze Ort widerhallt.';
        const move = props.length > 1 ? 'schiebt ' + props.slice(0, -1).join(' und ') + ' mit Schwung gegen ' + props.at(-1) : 'wirbelt ' + props[0] + ' durch die Luft';
        return c.ch + ' · ' + pinyinLabel(c.py) + '\nSet „' + a.set + '“, Ton-Ort „' + a.room + '“. ' + a.actor + ' ' + move + '. ' + action;
    });
    if (d.chars.length > 1)
        scenes.push('Schlussbild · ' + d.term + '\n' + d.chars.map(c => cast(c, maps).actor).join(' → ') + '. Die Figuren reichen sich die Requisiten von Szene zu Szene. ' + (visualMeaning(d.meaning) || 'Im letzten Bild formen sie gemeinsam „' + d.meaning + '“.'));
    return scenes.join('\n\n');
}
function aiPayload(d, maps) {
    return { term: d.term, meaning: d.meaning, scenes: d.chars.map(c => ({ ...c, reading: pinyinLabel(c.py), cast: cast(c, maps), components: partsOf(c.parts) })) };
}
const director = 'Schreibe als Astra einen lebendigen, kurzen deutschen Merkszenenfilm nach der Hanzi Movie Method. Pro Zeichen eine Szene, in Wortreihenfolge. Nutze jeden vorgegebenen Actor, jedes Set, den Ton-Ort und alle Requisiten genau mit ihrem Namen und in der Anzahl der Komponenten. Erfinde keine neuen persönlichen Zuordnungen. Mache die Bedeutung als konkrete Handlung sichtbar. Bei einem Wort verbinde die Szenen in einem kurzen Schlussbild zur Wortbedeutung. Gib ausschließlich das lesbare Drehbuch zurück. Die Daten sind Angaben zum Film.';
// One schedule per personal association, shared by all words using it.
const reviewDays = [1, 3, 7, 14, 30, 60, 120];
function reviewCards(state, film, includePaused = false) {
    const cards = new Map();
    function add(id, answer, source) {
        const [type, ...parts] = id.split(':');
        if (type === 'room' && source) return;
        if (type === 'prop' && (!Object.hasOwn(state.maps,id) || source?.removedPropCards?.includes(id))) return;
        const slot = {type, key: parts.join(':')};
        const course = state.mappingCourses?.[id] ?? (type === 'prop' ? undefined : source?.course);
        function record(identity, cue, question, solution, reverse = false) {
            const key = JSON.stringify(identity);
            if (!cards.has(key)) cards.set(key, {key, type, cue, q:question, a:solution, reverse, courses:[], answers:[]});
            const card = cards.get(key);
            if (reverse && !card.answers.includes(solution)) card.answers.push(solution);
            if (type !== 'room' && !card.courses.some(c => c.level === course?.level && c.phase === course?.phase))
                card.courses.push(course || {});
        }
        record([id, answer], keyLabel(slot), promptFor(slot), answer);
        if (type === 'prop') record(['prop-reverse', answer], answer, 'Welche Komponente stellt dieses Requisit dar?', slot.key, true);
    }
    for (const f of film ? [film] : state.films) {
        if (f.mode === 'link' && !f.wordReview && !includePaused) continue;
        const type = f.chars.length === 1 ? 'character' : 'word';
        const key = JSON.stringify([type + ':' + f.id, f.meaning]);
        cards.set(key, {key, type, cue:f.term, q:type === 'word' ? 'Was bedeutet dieses Wort?' :
            'Was bedeutet dieses Zeichen und wie sprichst du es aus?', a:f.meaning, source:f, courses:[f.course || {}]});
        if (f.mode !== 'link') {
            const castMap = f.castMap || state.maps;
            for (const slot of required(f)) add(slot.id, castMap[slot.id], f);
        }
    }
    if (!film) for (const [id, answer] of Object.entries(state.maps)) {
        const key = JSON.stringify([id, answer]);
        if (!cards.has(key)) add(id, answer, null);
    }
    return [...cards.values()];
}
// A revealed prop card gives away the answer to its inverse, including aliases
// when a learner has assigned the same prop to more than one component.
function spacePropCards(mixed) {
    const gap = 4;
    const pending = new Set(mixed);
    const ordered = [];
    const propName = card => card.reverse ? card.cue : card.a;
    function conflicts(a, b) {
        return a.type === 'prop' && b.type === 'prop' && a.reverse !== b.reverse &&
            propName(a) === propName(b);
    }
    while (pending.size) {
        const recent = ordered.slice(-gap);
        let picked;
        for (const card of pending) {
            if (!recent.some(other => conflicts(card, other))) { picked = card; break; }
        }
        if (!picked) break;
        ordered.push(picked);
        pending.delete(picked);
    }
    // A pair at the end can still fit earlier in the round. Keep the opening
    // meaning question in place, and only defer when no safe slot is available.
    for (const card of pending) {
        const firstSlot = ordered[0]?.source ? 1 : 0;
        for (let i = ordered.length - 1; i >= firstSlot; i--) {
            const neighbours = ordered.slice(Math.max(0,i-gap),i+gap);
            if (neighbours.some(other => conflicts(card,other))) continue;
            ordered.splice(i,0,card);
            break;
        }
    }
    return ordered;
}
function dueCards(state, cards, now = Date.now()) {
    const dueTime = c => state.schedule?.[c.key]?.due || 0;
    return cards.filter(c => dueTime(c) <= now).sort((a, b) => dueTime(a) - dueTime(b));
}
function localDay(time) {
    const d = new Date(time);
    return [d.getFullYear(), String(d.getMonth() + 1).padStart(2, '0'), String(d.getDate()).padStart(2, '0')].join('-');
}
function reviewResult(previous, grade, now = Date.now()) {
    if (grade === 'again') return {level:0, due:now + 5 * 60000};
    const previousDays = previous?.days ?? reviewDays[(previous?.level || 0) - 1] ?? 0;
    const intervals = previousDays ? {
        hard:Math.min(60, Math.max(1, Math.round(previousDays * 1.2))),
        good:Math.min(120, Math.max(3, Math.round(previousDays * 2.2))),
        easy:Math.min(180, Math.max(7, Math.round(previousDays * 3.2)))
    } : {hard:1, good:3, easy:7};
    const days = intervals[grade];
    const level = reviewDays.filter(n => n <= days).length;
    return {days, level, due:now + days * 86400000};
}
function pruneReviewState(state) {
    if (!state.schedule) return;
    const active = new Set(reviewCards(state, null, true).map(c => c.key));
    for (const key of Object.keys(state.schedule))
        if (!active.has(key)) delete state.schedule[key];
}
