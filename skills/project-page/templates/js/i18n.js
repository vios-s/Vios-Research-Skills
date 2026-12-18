// i18n: t(), getLang(), setLang(), onLangChange(), applyTranslations()
//
// Markup conventions
//   data-i18n="key"                     replaces the element's text content
//   data-i18n-html="key"                replaces innerHTML (only for trusted strings in js/strings/*)
//   data-i18n-attr="aria-label:key;title:key2"   sets attributes
//
// Language resolution: ?lang=en|zh  >  localStorage(<site prefix>lang)  >  "en".
// Choosing a language persists it and keeps ?lang in the address bar in step
// if it is already there.

import en from './strings/en.js';
import zh from './strings/zh.js';
import { storeKey } from './store.js';

const DICTS = { en, zh };
const HTML_LANG = { en: 'en', zh: 'zh-Hans' };
// Open Graph locales per language. Set the English one to en_US or en_GB to
// match the spelling the copy uses.
const OG_LOCALE = { en: 'en_GB', zh: 'zh_CN' };
const STORAGE_KEY = 'lang';
const listeners = new Set();

function readInitialLang() {
  const q = new URLSearchParams(location.search).get('lang');
  if (q === 'en' || q === 'zh') return q;
  try {
    const s = localStorage.getItem(storeKey(STORAGE_KEY));
    if (s === 'en' || s === 'zh') return s;
  } catch (e) { /* storage blocked */ }
  return 'en';
}

let current = readInitialLang();

export function getLang() { return current; }

export function t(key, lang = current) {
  const dict = DICTS[lang] || en;
  if (key in dict) return dict[key];
  if (key in en) return en[key];
  console.debug(`[i18n] missing key: ${key}`);
  return key;
}

export function applyTranslations(root = document) {
  root.querySelectorAll('[data-i18n]').forEach((el) => {
    const v = t(el.dataset.i18n);
    if (el.textContent !== v) el.textContent = v;
  });
  root.querySelectorAll('[data-i18n-html]').forEach((el) => {
    el.innerHTML = t(el.dataset.i18nHtml);
  });
  root.querySelectorAll('[data-i18n-attr]').forEach((el) => {
    el.dataset.i18nAttr.split(';').forEach((pair) => {
      const [attr, key] = pair.split(':').map((s) => s && s.trim());
      if (attr && key) el.setAttribute(attr, t(key));
    });
  });

  if (root === document) {
    const html = document.documentElement;
    html.lang = HTML_LANG[current];
    const title = t('meta.title');
    if (title) document.title = title;
    // Head metadata follows the language (crawlers that run JS see the
    // Chinese title, description and locale on ?lang=zh)
    const setMeta = (sel, val) => { const m = document.querySelector(sel); if (m && val) m.setAttribute('content', val); };
    setMeta('meta[name="description"]', t('meta.description'));
    setMeta('meta[property="og:description"]', t('meta.description'));
    setMeta('meta[name="twitter:description"]', t('meta.description'));
    setMeta('meta[property="og:title"]', t('meta.ogTitle'));
    setMeta('meta[name="twitter:title"]', t('meta.ogTitle'));
    setMeta('meta[property="og:image:alt"]', t('meta.ogImageAlt'));
    setMeta('meta[name="twitter:image:alt"]', t('meta.ogImageAlt'));
    setMeta('meta[property="og:locale"]', OG_LOCALE[current]);
    setMeta('meta[property="og:locale:alternate"]', OG_LOCALE[current === 'zh' ? 'en' : 'zh']);
    document.querySelectorAll('[data-lang-opt]').forEach((el) => {
      const on = el.dataset.langOpt === current;
      el.classList.toggle('is-active', on);
    });
    html.classList.remove('i18n-pending');
  }
}

export function setLang(lang, { persist = true } = {}) {
  if (lang !== 'en' && lang !== 'zh') return;
  const changed = lang !== current;
  current = lang;
  if (persist) {
    try { localStorage.setItem(storeKey(STORAGE_KEY), lang); } catch (e) { /* storage blocked */ }
    const url = new URL(location.href);
    if (url.searchParams.has('lang')) {
      url.searchParams.set('lang', lang);
      history.replaceState(history.state, '', url);
    }
  }
  applyTranslations(document);
  if (changed) listeners.forEach((fn) => { try { fn(lang); } catch (e) { console.debug('[i18n] listener failed', e); } });
}

export function toggleLang() { setLang(current === 'en' ? 'zh' : 'en'); }

// fn(lang) runs after every language change. Returns an unsubscribe function.
export function onLangChange(fn) {
  listeners.add(fn);
  return () => listeners.delete(fn);
}
