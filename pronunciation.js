// Play a recorded word in one piece; keep the chosen tone for isolated characters.
let currentPronunciation = null;
function stopPronunciation() {
    const current = currentPronunciation;
    if (!current) return;
    currentPronunciation = null;
    clearTimeout(current.timer);
    if (current.audio) {
        current.audio.onerror = current.audio.onended = current.audio.onplaying = null;
        current.audio.pause();
    }
    if (current.utterance) window.speechSynthesis.cancel();
}
function listenControl() {
    return '<div class="listen-control"><button type="button" class="quiet listen-word">▶ Wort anhören</button><small class="listen-status" role="status"></small></div>';
}
function bindListen(film) {
    const button = $('.listen-word');
    if (button && film) button.onclick = () => pronounce(film, $('.listen-status'));
}
function mandarinVoice(voices) {
    function score(voice) {
        const lang = voice.lang.toLowerCase().replaceAll('_', '-');
        if (!/^(cmn|zh)(-|$)/.test(lang) || /-(hk|mo|yue|nan|wuu|hak|gan|hsn)(-|$)/.test(lang) || /cantonese|kantones|粵|粤/i.test(voice.name)) return -1;
        return (/-cn\b|-hans\b/.test(lang) ? 8 : 1) + (/natural|neural|premium|enhanced|online/i.test(voice.name) ? 3 : 0);
    }
    return voices.filter(v => score(v) >= 0 && (navigator.onLine !== false || v.localService)).sort((a,b) => score(b)-score(a))[0];
}
function pronounce(film, status) {
    stopPronunciation();
    const reading = film.chars.map(c => sound(c.py)?.numeric);
    const reader = {audio:null, utterance:null, timer:null};
    currentPronunciation = reader;
    const active = () => currentPronunciation === reader;
    const readings = options(film.term, lexWords).map(([p]) => p.split(/\s+/).map(s => sound(s)?.numeric).join(' '));
    const ordinary = readings.length === 0 || (new Set(readings).size === 1 && readings[0] === reading.join(' '));
    const syllableFiles = reading.map(s => {
        const name = s?.replace('ü','v');
        return recordingSyllables.has(name) ? 'syllabs/cmn-' + name + '.mp3' : '';
    });
    function finish(message) {
        if (!active()) return;
        stopPronunciation();
        status.textContent = message;
    }
    function useSpeech() {
        if (!active()) return;
        if (!ordinary) { finish('Für diese Lesart ist die passende Tonaufnahme gerade nicht verfügbar.'); return; }
        const synth = window.speechSynthesis;
        const voice = synth && mandarinVoice(synth.getVoices());
        if (!voice || !window.SpeechSynthesisUtterance) {
            finish('Keine Mandarin-Stimme verfügbar. Aktiviere in den Spracheinstellungen deines Geräts eine Mandarin-Stimme oder versuche die Aufnahme online erneut.');
            return;
        }
        const utterance = new window.SpeechSynthesisUtterance(film.term);
        reader.utterance = utterance;
        utterance.lang = voice.lang;
        utterance.voice = voice;
        utterance.onend = () => finish('Gerätestimme · ' + voice.name);
        utterance.onerror = () => finish('Die Gerätestimme konnte das Wort nicht abspielen. Bitte erneut antippen.');
        status.textContent = 'Gerätestimme · ' + voice.name;
        try { synth.speak(utterance); } catch { finish('Die Mandarin-Stimme ist gerade nicht verfügbar.'); }
    }
    const wordFile = 'hsk/cmn-' + film.term + '.mp3';
    let sequence = [];
    if (film.chars.length === 1 || !ordinary) {
        if (syllableFiles.every(Boolean)) sequence = syllableFiles;
    } else if (recordingWords.has(film.term)) sequence = [wordFile];
    const label = sequence.length > 1 ? 'Aufnahmen · Silben der gewählten Lesart' : 'Muttersprachliche Aufnahme';
    function play(index) {
        if (!active()) return;
        const item = sequence[index];
        if (!item) { finish(label); return; }
        const bundled = bundledRecordings.includes(item);
        if ((!bundled && navigator.onLine === false) || !window.Audio) { useSpeech(); return; }
        const name = encodeURIComponent(item.split('/')[1]);
        const url = bundled ? './audio/' + name : recordingBase + item.split('/')[0] + '/' + name;
        const audio = new window.Audio();
        reader.audio = audio;
        const failed = () => {
            if (!active() || reader.audio !== audio) return;
            clearTimeout(reader.timer);
            reader.audio = null;
            audio.onerror = audio.onended = audio.onplaying = null;
            audio.pause();
            useSpeech();
        };
        audio.onerror = failed;
        audio.onplaying = () => { if (active()) { clearTimeout(reader.timer); status.textContent = label; } };
        audio.onended = () => { clearTimeout(reader.timer); play(index + 1); };
        status.textContent = 'Aufnahme wird geladen …';
        reader.timer = setTimeout(failed, 7000);
        audio.src = url;
        try { audio.play()?.catch(failed); } catch { failed(); }
    }
    if (sequence.length) play(0); else useSpeech();
}
if (window.speechSynthesis) window.speechSynthesis.getVoices();
