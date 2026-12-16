// store.js: per-site localStorage keys
//
// Every project site under one <owner>.github.io origin shares one
// localStorage, so a bare key such as "theme" set by one project site would
// be read by all the others. The inline head script writes the prefix to
// <html data-store-prefix> (from data-site if set, otherwise the page's
// directory, e.g. "/my-project/:"); every read and write goes through
// storeKey(). Keep the head scripts of index.html and 404.html in step.

export function storeKey(name) {
  return (document.documentElement.getAttribute('data-store-prefix') || '') + name;
}
