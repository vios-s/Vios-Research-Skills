// theme.js: light and dark themes
//
// The inline script in <head> resolves the theme before first paint, in this
// order: ?theme=light|dark, the stored choice (localStorage theme), the site
// default on <html data-theme-default="dark|light|auto"> (auto follows
// prefers-color-scheme), and writes <html data-theme>. With
// <html data-theme-lock> the query and the stored choice are ignored and
// setTheme() does nothing: a single-theme site (remove the toggles too).
// The stored key carries the per-site prefix (js/store.js). This module
// keeps the theme in step afterwards:
//   getTheme()            'dark' | 'light'
//   setTheme(t)           applies and stores the reader's choice
//   onThemeChange(fn)     fn(theme) after every change; returns an unsubscribe
//   initThemeToggles()    wires every [data-theme-toggle] button
// Every change also dispatches `theme:change` on document (detail.theme),
// updates <meta name="theme-color"> from the computed --bg, and swaps the
// source of every img[data-src-light] (the dark source is kept in
// data-src-dark, filled in on first swap). Colours themselves come from
// tokens.css: CSS and SVG that use the tokens need no code here.

import { storeKey } from './store.js';

const html = document.documentElement;
const locked = () => html.hasAttribute('data-theme-lock');
const subs = new Set();
const KEY = 'theme';
const valid = (t) => t === 'light' || t === 'dark';

export function getTheme() {
  return html.getAttribute('data-theme') === 'light' ? 'light' : 'dark';
}

function syncMeta() {
  const bg = getComputedStyle(html).getPropertyValue('--bg').trim();
  const meta = document.querySelector('meta[name="theme-color"]');
  if (meta && bg) meta.setAttribute('content', bg);
}

// Per-theme images: <img src="dark.webp" data-src-light="light.webp">
function syncImages(theme) {
  document.querySelectorAll('img[data-src-light]').forEach((img) => {
    if (!img.dataset.srcDark) img.dataset.srcDark = img.getAttribute('src');
    const want = theme === 'light' ? img.dataset.srcLight : img.dataset.srcDark;
    if (want && img.getAttribute('src') !== want) img.setAttribute('src', want);
  });
}

function apply(theme) {
  // Switch every colour in the same frame: suspend CSS transitions, flush
  // styles with the new theme, then restore them (no colour then animates,
  // because nothing changes after the flush)
  html.classList.add('theme-switching');
  html.setAttribute('data-theme', theme);
  void getComputedStyle(html).getPropertyValue('--bg');
  void document.body.offsetHeight;
  html.classList.remove('theme-switching');
  syncMeta();
  syncImages(theme);
  syncThemeToggles();
  subs.forEach((fn) => { try { fn(theme); } catch (e) { console.error(e); } });
  document.dispatchEvent(new CustomEvent('theme:change', { detail: { theme } }));
}

export function setTheme(theme, { persist = true } = {}) {
  if (!valid(theme) || locked()) return;
  if (persist) {
    try { localStorage.setItem(storeKey(KEY), theme); } catch (e) { /* storage blocked */ }
    // The stored choice must win on reload, so drop ?theme from the URL
    const url = new URL(location.href);
    if (url.searchParams.has('theme')) { url.searchParams.delete('theme'); history.replaceState(history.state, '', url); }
  }
  if (theme !== getTheme()) apply(theme);
}

export function onThemeChange(fn) {
  subs.add(fn);
  return () => subs.delete(fn);
}

export function syncThemeToggles() {
  const light = getTheme() === 'light';
  document.querySelectorAll('[data-theme-toggle]').forEach((b) => b.setAttribute('aria-pressed', String(light)));
}

export function initThemeToggles() {
  syncMeta();
  syncImages(getTheme());
  syncThemeToggles();
  document.querySelectorAll('[data-theme-toggle]').forEach((b) => b.addEventListener('click', () => {
    setTheme(getTheme() === 'light' ? 'dark' : 'light');
  }));
  // Site default "auto" with no explicit choice: follow the system live
  const mq = window.matchMedia && matchMedia('(prefers-color-scheme: light)');
  if (mq && mq.addEventListener) {
    mq.addEventListener('change', (e) => {
      if (html.getAttribute('data-theme-default') !== 'auto') return;
      let stored = null;
      try { stored = localStorage.getItem(storeKey(KEY)); } catch (err) { /* ignore */ }
      if (!locked() && (valid(new URLSearchParams(location.search).get('theme')) || valid(stored))) return;
      apply(e.matches ? 'light' : 'dark');
    });
  }
}
