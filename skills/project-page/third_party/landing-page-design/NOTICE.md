# Third-party notice: landing-page-design

This folder vendors a skill written by someone else. It is not covered by this repository's MIT licence grant to VIOS Lab; it carries its own MIT licence, reproduced in `LICENSE` next to this file.

| Field | Value |
|---|---|
| Upstream project | https://github.com/elayadesign/ai-design-skills |
| Upstream path | `skills/landing-page-design/SKILL.md` |
| Upstream commit | `456d9e0d3e2d84c748bb143c6ca3d90c45e16213` (HEAD on 2026-11-01; the file itself last changed in `4fdcdd52f15eda09da1257c303c860c13e0c879f`) |
| Licence | MIT, Copyright (c) 2026 Elaya (see `LICENSE`, fetched from the same commit) |
| SHA-256 of the skill file | `0c0ad9323121c0cc4f52b637f64a3a446016f065ae9ebf012dab210559f03d5f` |
| Modifications | None to the content. The file is byte-identical to upstream. |

## Why the file is called `UPSTREAM_SKILL.md`

Upstream names the file `SKILL.md`. It is renamed here, with its content unchanged, so that no installer or agent client that searches for `SKILL.md` recursively registers it as a second, independent skill of this library. Its description asks to be used for "ANY landing page, marketing site, web UI", which would make it fire far outside the `project-page` workflow. The repository's own lint and summary scripts only read `skills/*/SKILL.md` one level deep, so they would not have picked it up either way.

## How `project-page` uses it

`project-page` follows Part B of this skill (type scale, spacing tokens, radius, flat backgrounds, motion curve, floating nav, states, 390px check) and overrides a few of its rules for research pages. The overrides are listed in `../../references/visual-system.md`. Read `UPSTREAM_SKILL.md` directly when a visual decision is not covered there.

To update: fetch the new upstream file and `LICENSE`, replace both, update the commit and SHA-256 above.
