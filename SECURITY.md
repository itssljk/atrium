# Security Policy

## Supported Versions

Security fixes are applied to the latest released version on the `main` branch.

| Version | Supported          |
| ------- | ------------------ |
| 1.2.x   | :white_check_mark: |
| < 1.2   | :x:                |

## Reporting a Vulnerability

**Please do not report security vulnerabilities through public GitHub issues,
discussions, or Discord.**

Instead, report them privately via
[GitHub Security Advisories](https://github.com/itssljk/atrium/security/advisories/new)
on this repository. If you cannot use GitHub Security Advisories, you may
contact the maintainer through the
[Atrium Discord](https://discord.gg/Kfn4V2nF3N) **only to arrange a
private channel**; do not post vulnerability details in a public Discord space.

Please include as much of the following as you can:

- A description of the vulnerability and its impact
- Step-by-step reproduction instructions or a proof of concept
- The version/commit you tested against
- Any relevant logs or screenshots

## What to Expect

- We will acknowledge your report within **7 days**.
- We will investigate and keep you updated on our assessment and fix timeline.
- Once a fix is released, we will credit you in the release notes if you wish.

## Scope

Atrium is a client-side application; optional features make direct requests to third-party services. Of particular interest:

- Content Security Policy bypasses or injection via user-supplied settings
  (custom backgrounds, quicklink URLs, custom search engines, `!bangs`)
- Anything that would exfiltrate user data (settings, searches, location) to
  parties other than those documented in `THIRD-PARTY-NOTICES.md` and the
  Privacy Policy; report undocumented endpoints as potential disclosure gaps
- Manifest V3 permission misuse or privilege escalation in the extension build

## Non-Scope

- Vulnerabilities in third-party services themselves (Open-Meteo, BigDataCloud,
  Nominatim/OpenStreetMap, ZenQuotes, Picsum, Unsplash, Bing, Bing Biturl,
  Google, DuckDuckGo, Brave, Ecosia, Startpage): please report those to the
  respective providers.
- Theoretical issues with no plausible exploit path in the shipping build.
