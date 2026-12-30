/* ---------------------------------------------------------
   Light / dark theme
   Follows the visitor's local clock: light from 6 AM to 6 PM,
   dark otherwise. The navbar button overrides it until the next
   switch time. Loaded in <head> so the page never flashes the
   wrong theme.
   --------------------------------------------------------- */
(function () {
    const LIGHT_FROM = 6;  // 6 AM
    const DARK_FROM = 18;  // 6 PM
    const STORAGE_KEY = 'theme-override';
    const root = document.documentElement;
    let timer;

    function themeByClock() {
        const hour = new Date().getHours();
        return hour >= LIGHT_FROM && hour < DARK_FROM ? 'light' : 'dark';
    }

    function nextSwitchTime() {
        const now = new Date();
        const next = new Date(now.getTime());
        next.setHours(now.getHours() < LIGHT_FROM ? LIGHT_FROM : DARK_FROM, 0, 0, 0);
        if (next <= now) {
            next.setDate(next.getDate() + 1);
            next.setHours(LIGHT_FROM, 0, 0, 0);
        }
        return next.getTime();
    }

    // Storage can be blocked (private mode), so failures fall back to the clock
    function savedTheme() {
        try {
            const saved = JSON.parse(localStorage.getItem(STORAGE_KEY));
            const valid = saved && saved.until > Date.now();
            return valid && (saved.theme === 'light' || saved.theme === 'dark') ? saved.theme : null;
        } catch (error) {
            return null;
        }
    }

    function saveTheme(theme) {
        try {
            localStorage.setItem(STORAGE_KEY, JSON.stringify({ theme, until: nextSwitchTime() }));
        } catch (error) { /* the choice just won't survive a reload */ }
    }

    function applyTheme(theme) {
        root.dataset.theme = theme;

        const meta = document.querySelector('meta[name="theme-color"]');
        if (meta) meta.content = theme === 'light' ? '#f4f7fe' : '#070816';

        const button = document.querySelector('.theme-toggle');
        if (button) {
            const label = `Switch to ${theme === 'light' ? 'dark' : 'light'} mode`;
            button.setAttribute('aria-label', label);
            button.title = label;
        }
    }

    // Cross-fade where the browser supports it, otherwise switch instantly
    function changeTheme(theme) {
        if (theme === root.dataset.theme) return;
        const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
        if (document.startViewTransition && !reduced && !document.hidden) {
            document.startViewTransition(() => applyTheme(theme));
        } else {
            applyTheme(theme);
        }
    }

    // Keeps an open tab in step with the clock
    function scheduleSwitch() {
        clearTimeout(timer);
        timer = setTimeout(syncTheme, nextSwitchTime() - Date.now() + 500);
    }

    function syncTheme() {
        changeTheme(savedTheme() || themeByClock());
        scheduleSwitch();
    }

    applyTheme(savedTheme() || themeByClock());
    scheduleSwitch();

    document.addEventListener('DOMContentLoaded', () => {
        applyTheme(root.dataset.theme);
        const button = document.querySelector('.theme-toggle');
        if (!button) return;
        button.addEventListener('click', () => {
            const theme = root.dataset.theme === 'light' ? 'dark' : 'light';
            saveTheme(theme);
            changeTheme(theme);
        });
    });

    // Timers pause while a laptop sleeps, so check again when the tab returns
    document.addEventListener('visibilitychange', () => {
        if (!document.hidden) syncTheme();
    });
})();
