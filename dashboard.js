let dashboardRange = 30;
const deckLabels = {actor:'Actors', set:'Sets', room:'Ton-Orte', prop:'Requisiten', word:'Wörter', character:'Einzelzeichen'};

function dayOffset(day, offset) {
    const date = new Date(day + 'T12:00:00');
    date.setDate(date.getDate() + offset);
    return localDay(date);
}
function dayLabel(day, options = {day:'numeric', month:'short'}) {
    return new Date(day + 'T12:00:00').toLocaleDateString('de-DE', options);
}
function studyStreak(days, today) {
    let longest = 0, run = 0, previous;
    for (const day of days) {
        run = previous && dayOffset(previous, 1) === day ? run + 1 : 1;
        longest = Math.max(run, longest);
        previous = day;
    }
    return {longest, current: previous === today || previous === dayOffset(today, -1) ? run : 0};
}
function dashboardData(state, range, now = Date.now()) {
    const today = localDay(now), cards = reviewCards(state), due = dueCards(state, cards, now);
    const activity = state.activity || {};
    const days = Object.keys(activity).filter(day => day <= today).sort();
    const series = Array.from({length:range}, (_, i) => {
        const day = dayOffset(today, i + 1 - range);
        return {day, ...(activity[day] || {ratings:0, first:0, hits:0})};
    });
    const totals = {ratings:0, first:0, hits:0, active:0};
    for (const row of series) {
        for (const key of ['ratings','first','hits']) totals[key] += row[key];
        if (row.ratings) totals.active++;
    }
    let trend = '';
    const previousStart = dayOffset(series[0].day, -range);
    if (days[0] && days[0] <= previousStart && totals.first) {
        let hits = 0, first = 0;
        for (const day of days) {
            if (day < previousStart || day >= series[0].day) continue;
            hits += activity[day].hits;
            first += activity[day].first;
        }
        if (first) {
            const delta = Math.round(100 * (totals.hits / totals.first - hits / first));
            trend = (delta > 0 ? '+' : '') + delta + ' Prozentpunkte zur Vorperiode';
        }
    }
    const forecast = Array.from({length:7}, (_, i) => ({day:dayOffset(today, i+1), count:0}));
    const categories = Object.fromEntries(Object.keys(deckLabels).map(k => [k,{total:0, seen:0, due:0, long:0}]));
    let fresh = 0, overdue = 0;
    const weak = [];
    for (const card of cards) {
        const progress = state.schedule?.[card.key], group = categories[card.type];
        group.total++;
        if (!progress || progress.due <= now) group.due++;
        if (!progress) { fresh++; continue; }
        group.seen++;
        if ((progress.days ?? reviewDays[progress.level - 1]) >= 30) group.long++;
        const date = localDay(progress.due);
        if (date < today) overdue++;
        const slot = forecast.find(s => s.day === date);
        if (slot) slot.count++;
        const recent = progress.recent || '';
        const misses = recent.split('0').length - 1;
        if (misses) weak.push({card, misses, attempts:recent.length, due:progress.due});
    }
    weak.sort((a,b) => b.misses-a.misses || b.misses/b.attempts-a.misses/a.attempts || a.due-b.due);
    const single = new Set(), hanzi = new Set(), linked = new Set();
    let links = 0, enabled = 0, newEntries = 0;
    for (const film of state.films) {
        for (const c of film.chars) hanzi.add(c.ch);
        if (film.chars.length === 1) single.add(film.term);
        if (film.mode === 'link') {
            links++;
            if (film.wordReview) enabled++;
            for (const c of film.chars) linked.add(c.ch);
        }
        if (Number.isFinite(film.created) && film.created <= now && localDay(film.created) >= series[0].day) newEntries++;
    }
    return {today, cards, due, fresh, overdue, series, totals, trend, categories, forecast, weak,
        streak:studyStreak(days, today), since:days[0], links, enabled, hanzi:hanzi.size, newEntries,
        linked:linked.size, linkedSingles:[...linked].filter(ch => single.has(ch)).length};
}
function dashMetric(label, value, note) {
    return '<div class="dash-metric"><span>' + label + '</span><strong>' + value + '</strong><small>' + note + '</small></div>';
}
function rate(hits, first) {
    return first ? Math.round(100 * hits / first) + ' %' : '–';
}
function activityPanel(data) {
    const {series, totals} = data;
    const buckets = [];
    const size = series.length > 30 ? 7 : 1;
    for (let i = 0; i < series.length; i += size) {
        const rows = series.slice(i, i+size);
        buckets.push({from:rows[0].day, to:rows.at(-1).day, ratings:rows.reduce((n,d) => n + d.ratings, 0),
            hits:rows.reduce((n,d) => n + d.hits, 0), first:rows.reduce((n,d) => n + d.first, 0)});
    }
    const peak = Math.max(1, ...buckets.map(b => b.ratings));
    const bars = buckets.map(b => {
        const label = dayLabel(b.from) + (b.to !== b.from ? ' – ' + dayLabel(b.to) : '');
        return '<span class="dash-bar-track" title="' + label + ' · ' + b.ratings + ' Bewertungen">' +
            [[b.hits,'hit'],[b.first-b.hits,'miss'],[b.ratings-b.first,'again']].map(([n,key]) =>
                '<i class="bar-' + key + '" style="height:' + (100*n/peak) + '%"></i>').join('') + '</span>';
    }).join('');
    const rows = series.slice().reverse().filter(r => r.ratings).map(r => '<tr><th scope="row">' +
        dayLabel(r.day) + '</th><td>' + r.ratings + '</td><td>' + r.hits + ' / ' + r.first + '</td></tr>').join('');
    return '<section class="panel dash-history"><h2>Lernaktivität</h2><p class="hint">Bewertungen ' +
        (size === 1 ? 'pro Tag' : 'in 7-Tage-Blöcken') + '</p><div class="dash-plot" aria-hidden="true">' + bars +
        '</div><div class="dash-axis"><span>' + dayLabel(series[0].day) + '</span><span>' + dayLabel(data.today) +
        '</span></div><div class="dash-legend"><span>Erinnert</span><span>Verfehlt</span><span>Weitere Versuche</span></div>' + (rows ? '<details><summary>Tageswerte ansehen</summary><table><thead><tr><th>Tag</th><th>Bewertungen</th><th>Erinnert / Erstversuche</th></tr></thead><tbody>' + rows + '</tbody></table></details>' :
        '<p class="hint">Für diesen Zeitraum liegen keine Bewertungen vor.</p>') +
        '<p class="hint">' + totals.hits + ' von ' + totals.first + ' Karten beim ersten Versuch der jeweiligen Runde erinnert. ' +
        (totals.ratings - totals.first) + ' weitere Versuche in derselben Runde.</p></section>';
}
function courseProgress(cards, state, now = Date.now()) {
    const groups = new Map();
    for (const card of cards) {
        for (const {level,phase} of card.courses) {
            if (!level && !phase) continue;
            const key = JSON.stringify([phase,level]);
            if (!groups.has(key)) groups.set(key,{level,phase,total:0,seen:0,due:0});
            const group = groups.get(key), progress = state.schedule?.[card.key];
            group.total++;
            if (progress) group.seen++;
            if (!progress || progress.due <= now) group.due++;
        }
    }
    return [...groups.values()].sort((a,b) => (a.phase ?? Infinity) - (b.phase ?? Infinity) ||
        (a.level ?? Infinity) - (b.level ?? Infinity));
}
function dashboard() {
    const d = dashboardData(db, dashboardRange);
    const ranges = [7,30,90].map(n => '<button class="chip" data-range="' + n + '" aria-pressed="' +
        (n === dashboardRange) + '">' + n + ' Tage</button>').join('');
    const dueLabel = d.due.length === 1 ? 'Karte ist jetzt fällig' : 'Karten sind jetzt fällig';
    const nextTime = d.cards.reduce((min, c) => Math.min(min, db.schedule?.[c.key]?.due ?? Infinity), Infinity);
    const status = d.cards.length ? (d.due.length ? d.fresh + ' neu · ' + d.overdue + ' überfällig · ' +
        (d.due.length - d.fresh - d.overdue) + ' heute zur Wiederholung' :
        'Nächste Wiederholung am ' + new Date(nextTime).toLocaleString('de-DE',{dateStyle:'short',timeStyle:'short'}) + '.') : 'Lege eine Zuordnung im Fundus an oder aktiviere die Wortabfrage für einen Living Link.';
    const today = db.activity?.[d.today]?.ratings || 0;
    const counts = d.forecast.map(s => '<div><small>' + dayLabel(s.day,{weekday:'short'}) +
        '</small><b>' + s.count + '</b><small>' + dayLabel(s.day,{day:'2-digit', month:'2-digit'}) + '</small></div>').join('');
    const groups = Object.entries(d.categories).map(([key,g]) => '<tr><th scope="row">' + deckLabels[key] + '</th><td>' +
        g.total + '</td><td>' + g.due + '</td><td>' + g.seen + '</td><td>' + g.long + '</td></tr>').join('');
    const focus = d.weak.slice(0,5);
    const weakList = focus.map(({card,misses,attempts}) => '<li><span><b>' + esc(card.cue) +
        '</b> <small>' + deckLabels[card.type] + '</small></span><span>' + misses + ' / ' + attempts + ' verfehlt</span></li>').join('');
    const coverage = actorGroups.map(group => {
        const n = group.keys.filter(k => db.maps['actor:'+k]).length;
        return '<li><span>' + group.label + '</span><progress value="' + n + '" max="' + group.keys.length + '"></progress><b>' + n + ' / ' + group.keys.length + '</b></li>';
    }).join('');
    const courses = courseProgress(d.cards,db);
    const coursePanel = courses.length ? '<section class="panel"><h2>Dein Kursfortschritt</h2><table><thead><tr><th>Phase / Level</th><th>Geübt / Gesamt</th><th>Fällig</th></tr></thead><tbody>' +
        courses.map((c,i) => '<tr><th scope="row"><button class="link" data-study-course="' + i + '">Phase ' +
            (c.phase ?? '–') + ' · Level ' + (c.level ?? '–') + '</button></th><td>' + c.seen + ' / ' + c.total + '</td><td>' +
            c.due + '</td></tr>').join('') + '</tbody></table></section>' : '';
    const totalFuture = d.forecast.reduce((n,s) => n + s.count, 0);
    write('<div class="dash"><div class="dash-top"><h1>Dein Lernstand</h1><time datetime="' + d.today + '">' +
        dayLabel(d.today,{weekday:'long',day:'numeric',month:'long'}) + '</time></div>' +
        '<section class="dash-today"><div><h2><strong>' + d.due.length + '</strong> ' + dueLabel + '</h2><p>' + status + '</p></div>' +
        (d.due.length ? button('dash-start','Fällige Karten üben →','dash-start') : '<a class="button dash-start" href="' + (d.cards.length ? '#studio' : '#fundus') + '">' +
        (d.cards.length ? 'Neues Wort anlegen' : 'Zum Fundus') + '</a>') + '</section>' +
        '<div class="dash-meta"><span><b>' + today + '</b> Bewertungen heute</span><span><b>' + d.streak.current +
        '</b> Tage Lernserie</span><span>Längste Serie <b>' + d.streak.longest + ' Tage</b></span></div>' +
        '<section class="dash-range"><h2>Dein Rückblick</h2><div class="chipline" role="group" aria-label="Zeitraum">' + ranges + '</div></section>' +
        '<div class="dash-metrics">' + dashMetric('Bewertungen',d.totals.ratings,'inklusive Wiederholungen') +
        dashMetric('Erinnerungsquote',rate(d.totals.hits,d.totals.first),d.trend || 'erster Versuch je Runde') +
        dashMetric('Aktive Lerntage',d.totals.active,'mit mindestens einer Bewertung') + dashMetric('Neue Einträge',d.newEntries,'im aktuellen Archiv') + '</div>' +
        '<div class="dash-grid">' + lab.summary() + coursePanel + activityPanel(d) + '<section class="panel"><h2>Gezielt wiederholen</h2>' +
        (focus.length ? '<p class="hint">Erstversuche pro Karte, jeweils die letzten acht oder weniger.</p><ul class="dash-focus">' + weakList + '</ul>' +
        button('dash-focus',focus.length === 1 ? 'Diese Karte üben' : 'Diese ' + focus.length + ' Karten üben','quiet') :
        '<p class="hint">Sobald du eine Karte beim ersten Versuch mit „Falsch“ bewertest, erscheint sie hier.</p>') + '</section>' +
        '<section class="panel"><h2>Die nächsten 7 Tage</h2><p class="hint">' + totalFuture + ' geplante Wiederholungen ab morgen.</p><div class="dash-week">' + counts +
        '</div></section><section class="panel"><h2>Karten nach Typ</h2><div class="dash-scroll"><table><thead><tr><th>Typ</th><th>Alle</th><th>Fällig</th><th>Geübt</th><th>30 T.+</th></tr></thead><tbody>' + groups + '</tbody></table></div><p class="hint">30 T.+ zählt Karten mit einem aktuellen Lernintervall ab 30 Tagen.</p></section>' +
        '<section class="panel"><h2>Zeichen &amp; Wörter</h2><dl class="dash-list"><dt>Verschiedene Hanzi im Archiv</dt><dd>' + d.hanzi +
        '</dd><dt>Hanzi-Filme</dt><dd>' + (db.films.length - d.links) + '</dd><dt>Living Links</dt><dd>' + d.links +
        '</dd><dt>Davon in der Wortabfrage</dt><dd>' + d.enabled + '</dd><dt>Link-Zeichen mit eigener Einzelkarte</dt><dd>' +
        d.linkedSingles + ' / ' + d.linked + '</dd></dl><a class="link" href="#archiv">Archiv öffnen →</a></section>' +
        '<section class="panel"><h2>Actor-Besetzung</h2><ul class="dash-coverage">' + coverage + '</ul><a class="link" href="#fundus">Zum Fundus →</a></section></div>' +
        '<p class="hint dash-foot">' + (d.since ? 'Erste erfasste Bewertung am ' + dayLabel(d.since,{day:'numeric',month:'long',year:'numeric'}) + '.' :
        'Die Aufzeichnung beginnt mit deiner nächsten Bewertung.') + ' Frühere Lernstände fließen bereits in Fälligkeiten und Intervalle ein.</p></div>');
    all('[data-study-course]').forEach(b => b.onclick = () => {
        const c = courses[Number(b.dataset.studyCourse)];
        Object.assign(practiceFilter,{level:String(c.level ?? ''),phase:String(c.phase ?? ''),type:'all'});
        go('abfrage');
    });
    on('#dash-start','click',() => beginQuiz(dueCards(db, reviewCards(db))));
    on('#dash-focus','click',() => beginQuiz(focus.map(item => item.card)));
    all('[data-range]').forEach(b => b.onclick = () => {
        dashboardRange = Number(b.dataset.range);
        dashboard();
        $('[data-range="' + dashboardRange + '"]').focus();
    });
}
