# Dependencies

What the skill bundles, what it fetches, and what you need installed. Nothing binary and no third-party runtime code is stored in this repository: `templates/tools/fetch-deps.py` downloads the pinned files into a new project and verifies each against a SHA-256.

## Bundled in this skill

| Item | Path | Licence |
|---|---|---|
| Scaffold: HTML, CSS, JavaScript, harness, audit, scripts, workflow, SVG placeholders | `templates/` | MIT, as part of this repository (VIOS Lab) |
| `landing-page-design` skill by Elaya, unmodified | `third_party/landing-page-design/UPSTREAM_SKILL.md` | MIT, Copyright (c) 2026 Elaya; licence in `third_party/landing-page-design/LICENSE`, provenance in `NOTICE.md` (upstream https://github.com/elayadesign/ai-design-skills, commit `456d9e0d3e2d84c748bb143c6ca3d90c45e16213`) |

## Fetched into a new project by `tools/fetch-deps.py`

| Name | Version / pin | Licence | Files written | Source |
|---|---|---|---|---|
| GSAP core | 3.15.1 | GreenSock "Standard 'no charge' license" (proprietary, not open source; see below) | `vendor/gsap.min.js` | npm tarball https://registry.npmjs.org/gsap/-/gsap-3.15.1.tgz (`dist/gsap.min.js`), tarball checked against the registry's sha512 integrity |
| GSAP Observer plugin | 3.15.1 | same as GSAP | `vendor/Observer.min.js` | same tarball (`dist/Observer.min.js`) |
| GSAP licence notice | n/a | n/a | `vendor/GSAP-LICENSE.txt` | written by the script (the package contains no licence file; see below) |
| Geist (variable) | 1.10.0 | SIL Open Font License 1.1 | `assets/fonts/Geist-Variable.woff2`, `assets/fonts/OFL-Geist.txt` | npm tarball https://registry.npmjs.org/geist/-/geist-1.10.0.tgz (`dist/fonts/geist-sans/Geist-Variable.woff2`, `LICENSE.txt`) |
| Geist Mono (variable) | 1.10.0 | SIL OFL 1.1 | `assets/fonts/GeistMono-Variable.woff2` | same tarball (`dist/fonts/geist-mono/GeistMono-Variable.woff2`) |
| Newsreader roman and italic (variable, `opsz` and `wght` axes) | commit `cfcb4f7af0e52c25e8df2a2431814c8e5fe2e155` of the upstream font project | SIL OFL 1.1 | `assets/fonts/Newsreader-Variable.woff2`, `assets/fonts/Newsreader-Italic-Variable.woff2`, `assets/fonts/OFL-Newsreader.txt` | https://github.com/productiontype/Newsreader, `fonts/variable/woff2/` and `OFL.txt` (raw.githubusercontent.com, jsDelivr as fallback) |
| Noto Serif SC (variable TTF, subset source) | google/fonts commit `8b0a1d0f5983c89bc2b93f1b5fb55f9e252744b5` | SIL OFL 1.1 | `tools/.cache/NotoSerifSC-VF.ttf` (about 25 MB, not published), `assets/fonts/OFL-NotoSerifSC.txt` | https://github.com/google/fonts, `ofl/notoserifsc/NotoSerifSC[wght].ttf` and `OFL.txt` |
| Noto Serif SC 500 subset | built locally | SIL OFL 1.1 (modified version: subset and instanced; keep the licence file next to it) | `assets/fonts/NotoSerifSC-500-subset.woff2` | `tools/build-cjk-subset.py`, run automatically if fontTools and brotli are installed |

The SHA-256 of every file is pinned in `fetch-deps.py`. The GSAP files' hashes match the copies used on the page this skill was distilled from. The Newsreader files are the upstream project's own variable WOFF2 builds (about 210 KB and 234 KB); the source page used smaller WOFF2 files of the same fonts (about 129 KB and 143 KB) whose exact origin was not recorded, so the upstream builds were chosen as the reproducible official source. If size matters, convert the google/fonts TTFs (`ofl/newsreader/`) to WOFF2 with fontTools.

### GSAP's licence, as read from the downloaded files

- The npm package's `license` field reads: "Standard 'no charge' license: https://gsap.com/standard-license."
- The package README says: "Copyright (c) 2008-2026, GreenSock. All rights reserved." and points to the same URL. The minified file headers say: "Subject to the terms at https://gsap.com/standard-license."
- The package ships no licence text. The terms on that page (effective 30 April 2025, Copyright 2025 Webflow, read when this skill was written) grant a non-exclusive, worldwide licence to use, reproduce, display and implement GSAP for "Permitted Uses", defined as use on any website, web application or digital interface. They forbid "Prohibited Uses" (GSAP in visual, no-code animation builders that compete with Webflow), reverse engineering GSAP to build such products, and removing proprietary notices. Webflow may amend the terms by posting new ones; versions released before an amendment stay under the earlier terms.
- The same page still carries an older plain-English summary that mentions products charging end users a fee; the formal terms quoted above contain no such condition. If the project is commercial or charges for access, read the current terms yourself.
- Because GSAP is not open source, this repository does not redistribute it; each project downloads it. A project page that serves GSAP from its own repository is a Permitted Use.

## Tools to install

| Tool | Needed for | Notes |
|---|---|---|
| Python 3.8+ | `fetch-deps.py` (standard library only), local server | `python -m http.server 5190 --bind 127.0.0.1` |
| fontTools and brotli (`pip install fonttools brotli`) | `tools/build-cjk-subset.py` only | without them Chinese headings fall back to a system serif and the browser logs a 404 for the subset on `?lang=zh` |
| Pillow (`pip install pillow`), optional | image exposure checks, resizing, WebP conversion | see `image-generation.md` |
| An image generation tool | photographs and the social card | the source page used the Codex CLI; any image model works |
| `gh` CLI, authenticated | creating the repository, enabling Pages, watching the deploy | `gh auth status` |
| A static file server | local preview | any; the scaffold has no build step. `templates/launch.example.json` is a `.claude/launch.json` for preview tools |
| A real browser, visible on screen | verifying layout and motion | hidden or occluded windows throttle animation (see `motion.md`) |
| Node.js, optional | `node --check` syntax checks | not needed at runtime |

## Updating a pinned dependency

1. Read the new version's licence.
2. Download it, compute its SHA-256, update the URL, version and hash together in `fetch-deps.py`.
3. Update this table.
4. Run the scaffold and the QA checklist.
