<h1 align="center">gitkolam</h1>

<p align="center"><b>Your year on GitHub, drawn as one unbroken line.</b></p>

<p align="center"><img src="docs/images/year.svg" alt="A sample year of contributions drawn as a kolam: a single white line loops around 371 dots on a red earth floor" width="100%"></p>

<p align="center">
  <a href="https://github.com/karthikrshet/gitkolam/actions/workflows/ci.yml"><img alt="CI" src="https://github.com/karthikrshet/gitkolam/actions/workflows/ci.yml/badge.svg"></a>
  <a href="https://github.com/karthikrshet/mcp-kavach"><img alt="Checked by mcp-kavach" src="https://github.com/karthikrshet/gitkolam/actions/workflows/kavach.yml/badge.svg"></a>
  <img alt="Zero dependencies" src="https://img.shields.io/badge/dependencies-0-2ea043">
  <a href="LICENSE"><img alt="MIT license" src="https://img.shields.io/badge/license-MIT-blue"></a>
</p>

<p align="center">
  <a href="https://karthikrshet.github.io/gitkolam/">Play with it in your browser</a> &nbsp;·&nbsp;
  <a href="#put-it-on-your-profile">Put it on your profile</a> &nbsp;·&nbsp;
  <a href="docs/how-it-works.md">How one line does it</a>
</p>

A [kolam](https://en.wikipedia.org/wiki/Kolam) is a drawing made at the doorstep each morning across South India: rice flour, a grid of dots, and a line that loops around every dot and returns to where it began.

gitkolam draws one from your contributions. Every dot is a day. Where busy days meet, the line crosses itself. Around quiet days it curls away. Busy means busy *for you*, so a full year still has a shape. However it went, the drawing is **always a single closed line**, and that is [proved and tested](docs/how-it-works.md), not hoped for.

## Put it on your profile

1. In your profile repository (`your-name/your-name`), add [this workflow](examples/profile.yml) as `.github/workflows/kolam.yml`.
2. Open **Actions**, choose **Kolam**, and press **Run workflow**. After that it redraws itself every day.
3. Add this to your profile README, with your username in both places:

```html
<picture>
  <source media="(prefers-color-scheme: dark)" srcset="https://raw.githubusercontent.com/YOU/YOU/output/kolam-dark.svg">
  <img alt="My year on GitHub as a kolam" src="https://raw.githubusercontent.com/YOU/YOU/output/kolam.svg">
</picture>
```

No personal access token is needed. The workflow's own token reads your public contributions.

## Floors

| `courtyard` | `dark` |
| --- | --- |
| ![courtyard](docs/images/year-courtyard.svg) | ![dark](docs/images/year-dark.svg) |
| **`light`** | **`indigo`** |
| ![light](docs/images/year-light.svg) | ![indigo](docs/images/year-indigo.svg) |

There is also `leaf`. The second design, `medallion`, folds the year into a square with full mirror symmetry, one ring of crossings per week, oldest at the centre:

<p align="center">
  <img src="docs/images/medallion-courtyard.svg" alt="Medallion, courtyard" width="32%">
  <img src="docs/images/medallion-indigo.svg" alt="Medallion, indigo" width="32%">
  <img src="docs/images/medallion-leaf.svg" alt="Medallion, leaf" width="32%">
</p>

A medallion usually needs several lines, as many traditional kolams do. The caption says how many.

*The pictures on this page show an invented sample year.*

## Command line

Any local repository, offline, with no token:

```bash
npx github:karthikrshet/gitkolam --repo . --out kolam.svg
```

Any GitHub user:

```bash
GITHUB_TOKEN=... npx github:karthikrshet/gitkolam octocat --theme dark
```

| Option | Meaning |
| --- | --- |
| `-o, --out` | file to write, or `-` for stdout |
| `-t, --theme` | `courtyard`, `light`, `dark`, `indigo`, `leaf` |
| `-d, --design` | `year` or `medallion` |
| `--author` | with `--repo`, count one author only |
| `--no-animate`, `--no-caption` | still picture, no text |

In the action, the same options go on the output line: `dist/me.svg?theme=indigo&design=medallion&animate=false&caption=false`.

## Safe to add

- **Zero runtime dependencies**, and no build step: the code you read in `src/` is the code that runs.
- The token goes to `api.github.com` only, and is never sent along a redirect.
- Pictures contain no scripts, links or outside resources, and names are escaped.
- The action can only write inside the workspace.
- The files that instruct AI coding agents here are checked for hidden prompts and secrets on every pull request by [mcp-kavach](https://github.com/karthikrshet/mcp-kavach).
- The animation stops for anyone who asks their system for reduced motion.

Pin the action to a commit if you want it never to change. Reports: see [SECURITY.md](SECURITY.md).

## Contributing

New floors and new designs are the best first contributions. See [CONTRIBUTING.md](CONTRIBUTING.md).

[MIT](LICENSE) © [Karthik Rajesh Shet](https://github.com/karthikrshet)
