/**
 * Inline script that runs synchronously while the browser parses the HTML, so
 * the theme class is on <html> before the first paint. Without it a visitor
 * who chose dark mode sees the light theme for a moment on every page load.
 * Mirrors the resolution rules in theme-provider.tsx (storage key "theme").
 */
export const THEME_INIT_SCRIPT = `(function(){try{var e=document.documentElement,t=localStorage.getItem("theme"),d=t==="dark"||(t!=="light"&&window.matchMedia("(prefers-color-scheme: dark)").matches);e.classList.remove("light","dark");e.classList.add(d?"dark":"light")}catch(e){}})()`
