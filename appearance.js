// Apply the saved palette before the stylesheet and app load.
const appearance = (() => {
    const key = 'hanzi-studio-v1:' + location.pathname.replace(/[^/]*$/, '') + ':appearance';
    const system = window.matchMedia?.('(prefers-color-scheme: dark)');
    const root = document.documentElement;
    function normalize(value) {
        return {
            theme: ['light', 'dark', 'system'].includes(value?.theme) ? value.theme : 'system',
            landscape: value?.landscape !== false,
            brush: value?.brush !== false
        };
    }
    function read() {
        try { return normalize(JSON.parse(localStorage.getItem(key))); }
        catch { return normalize(null); }
    }
    let prefs = read();
    function apply() {
        const dark = prefs.theme === 'dark' || (prefs.theme === 'system' && system?.matches);
        root.dataset.palette = dark ? 'night' : 'day';
        root.dataset.backdrop = prefs.landscape ? 'mist' : 'plain';
        root.dataset.cursor = prefs.brush ? 'brush' : 'standard';
        document.querySelector('meta[name="theme-color"]').content = dark ? '#171d1d' : '#f6f3eb';
        const form = document.getElementById('appearance-controls');
        if (form) {
            form.elements.theme.value = prefs.theme;
            form.elements.landscape.checked = prefs.landscape;
            form.elements.brush.checked = prefs.brush;
        }
    }
    apply();
    system?.addEventListener('change', apply);
    window.addEventListener('storage', event => {
        if (event.key === key || event.key === null) { prefs = read(); apply(); }
    });
    document.addEventListener('DOMContentLoaded', () => {
        const form = document.getElementById('appearance-controls');
        const menu = document.getElementById('appearance-menu');
        apply();
        form.addEventListener('change', () => {
            prefs = normalize({theme:form.elements.theme.value, landscape:form.elements.landscape.checked, brush:form.elements.brush.checked});
            apply();
            try { localStorage.setItem(key, JSON.stringify(prefs)); }
            catch { announce('Die Darstellung gilt für diese Sitzung. Der Browser konnte sie nicht speichern.'); }
        });
        document.addEventListener('click', event => {
            if (!menu.contains(event.target) && !event.target.closest?.('#appearance-settings')) menu.open = false;
        });
        document.addEventListener('keydown', event => {
            if (event.key === 'Escape' && menu.open) {
                menu.open = false;
                menu.querySelector('summary').focus();
            }
        });
    });
    return {
        open() {
            const menu = document.getElementById('appearance-menu');
            menu.open = true;
            menu.querySelector('select').focus();
        },
        reset() {
            localStorage.removeItem(key);
            prefs = normalize(null);
            apply();
        }
    };
})();
