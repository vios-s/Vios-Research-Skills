# SEO and deploy

## 1. Decide indexing first

| Case | `robots` | Sitemap | Structured data | Repository |
|---|---|---|---|---|
| Public page meant to be found | `index, follow, max-image-preview:large` | yes | yes | public |
| Shareable review link, not to be found | `noindex, nofollow` | delete `sitemap.xml` and its `<link>` | optional | private repository with Pages, or public with nothing sensitive |

Indexing also decides what may sit in a public repository: never the brief, reference screenshots, unpublished source text, generated originals or tool configuration. The scaffold's `.gitignore` excludes `docs/`, `.claude/` and `tools/.cache/`; check `git status` before the first push.

## 2. Confirm the final URL before writing absolute URLs

Before writing the canonical URL:

- Who owns the repository now, and will it be transferred (for example to an organisation)? The source page's repository was transferred just before the first push and every absolute URL had to be rewritten. A renamed or transferred repository keeps accepting pushes at the old address, so nothing fails: `git push` only prints "This repository moved. Please use the new location" with the new URL. Check before writing URLs:

  ```bash
  gh repo view <owner>/<repo> --json nameWithOwner,url   # the real owner and name after any transfer or rename
  gh api repos/<owner>/<repo>/pages                     # build_type: "workflow" (Actions) or "legacy" (branch); html_url: the served address
  ```

  A 404 from the second command means Pages is not enabled yet. After a transfer, update the remote too: `git remote set-url origin <new url>`.
- Which Pages mode: from a branch, or by GitHub Actions? The scaffold uses Actions; in the repository settings, Pages source must be "GitHub Actions" (`build_type: workflow`).
- Project site (`https://<owner>.github.io/<repository>/`) or custom domain (`https://<domain>/`)?

Then replace `{{CANONICAL_URL}}` (absolute, ending in `/`) everywhere it occurs: `index.html` (canonical, hreflang, `og:url`, `og:image`, `twitter:image`, JSON-LD), `sitemap.xml`, and `{{BASE_PATH}}` (the path part, for example `/<repository>/`) in `404.html`.

## 3. Relative paths everywhere else

All asset and script paths in the page are relative (`css/tokens.css`, `assets/img/hero.webp`), so the site works under a sub-path (`/<repository>/`) and locally. The only absolute URLs are the metadata above. `404.html` is the exception: GitHub Pages serves it for missing paths at any depth, so its asset links use `{{BASE_PATH}}`.

## 4. Head metadata

The scaffold's `index.html` contains all of it:

- `<title>`: "Project title | Kind of work", under about 60 characters.
- `description`: one sentence, 120 to 160 characters, what the work is and for whom.
- `canonical`, plus `hreflang` alternates for `en`, `zh-Hans` (`?lang=zh`) and `x-default`.
- Open Graph and Twitter card: title, description, absolute image URL, 1200 x 630 PNG, image alt, locale and alternate locale.
- `theme-color` and `color-scheme` set by the inline head script for the resolved theme (both themes listed in `color-scheme`); an SVG favicon that follows the browser's colour scheme. The social card is rendered once, in the default theme.
- `js/i18n.js` switches title, description, Open Graph texts and locale when the language changes, so crawlers that run JavaScript see the Chinese metadata on `?lang=zh`.

## 5. Structured data (JSON-LD)

One `WebPage` whose `mainEntity` is a `CreativeWork` (or `ScholarlyArticle` for a published paper, `Dataset` for a dataset):

- `author`: only the people who wrote the work, with their own affiliation. Collaborators and partner institutions are not `author`, `publisher` or `funder` unless they actually are.
- `datePublished`, `inLanguage`, `about` (two to four topics), `encoding` for the PDF, `citation` for the references.
- Validate with a structured data testing tool after deploy.

## 6. Crawlable text

Text drawn in SVG or canvas is not indexed reliably. For every diagram panel:

- a visually hidden `<p class="sr-only">` summary of what the diagram shows at its last step (also read by screen readers);
- the English copy repeated in the HTML (the string files replace it at runtime);
- one `h1` (the hero), one `h2` per panel, `h3` for items inside a panel.

## 7. Sitemap and 404

- `sitemap.xml` lists the canonical URL and `?lang=zh`, each with hreflang alternates and `lastmod`.
- `404.html` is styled, `noindex`, and links back to both language versions.
- `.nojekyll` stops GitHub Pages from ignoring files that start with an underscore.

## 8. Deploy on GitHub Pages with Actions

The scaffold's `.github/workflows/pages.yml` checks that dependencies were fetched and that no `{{PLACEHOLDER}}` is left, copies only the public files (`index.html`, `.nojekyll`, `assets`, `css`, `js`, `vendor`, plus `404.html`, `sitemap.xml` and `robots.txt` when they exist) into `_site`, and deploys it. The three optional files are checked and copied only if present, so a noindex page that deletes `sitemap.xml` still deploys. The workflow also fails while the scaffold's stand-in content is live: placeholder photographs in `index.html`, placeholder alt text or sample references in `js/strings/`, or an `og:image` file that is missing or empty. `dev/`, `tools/`, `docs/` never reach the public site.

First deploy:

```bash
python tools/fetch-deps.py              # fonts, GSAP, CJK subset
git add -A && git status                # confirm no docs/, no .claude/, no originals
git commit -m "Project page"
gh repo create <owner>/<repository> --public --source . --push   # or push to the existing remote
gh api -X POST repos/<owner>/<repository>/pages -f build_type=workflow   # Pages source: GitHub Actions
gh run watch                            # wait for the deploy job
```

If the Pages API call fails because Pages already exists, set the source in Settings > Pages > Source: GitHub Actions. A custom domain needs a `CNAME` file in the published folder (add it to the copy step) and a DNS record.

## 9. Live check

After the deploy job finishes, run the live checks in `qa-checklist.md`: page, other language, PDF, fonts, images, sitemap, 404 status, and title, description and canonical in the served HTML.
