# Trademarks & Branding Policy

The code in this repository is licensed under the [MIT License](./LICENSE),
which grants broad rights to use, modify, and redistribute the software.
**That code license does not grant any rights to Atrium's trademarks or branding.**

## What's protected

The project treats the **"Atrium"** name as used for this browser start page and
extension, the project logo, icons (`public/icon-*.png`, `public/favicon.*`),
and other brand graphics and design marks associated with the project (the
"Marks") as branding separate from the code license. This policy governs
permission from the project maintainers and does not determine legal ownership
of any particular mark; confirm rights and permissions with the relevant rights
holder where needed.

## What you may do without asking

- **Attribution**: Truthfully refer to the project by name to identify it as
  the origin of the software (e.g., "fork of Atrium", "based on Atrium"),
  provided the reference is accurate and does not imply official endorsement.
- **Verbatim redistributions with credit**: Redistribute unmodified copies
  under the MIT License while preserving its required copyright and permission
  notices. Keeping the project's name and branding on an unmodified copy is
  optional and does not grant a broader license to use the Marks.
- **Nominative & editorial use**: Describe, review, compare, or link to the
  project in articles, videos, guides, or documentation.
- **Personal builds**: Compile and run a modified copy privately for your own
  personal use.

## What requires written permission

- Distributing a **modified version** publicly (as a website, repository
  release, or browser extension) under the "Atrium" name, or with the project's
  logo or icons, in a way that could confuse users about its origin.
- Using the Marks as part of your own product, domain, store listing, package,
  or extension name (e.g., "Atrium Pro", "Atrium Launcher", "Atrium Plus").
- Using the Marks in any way that implies official endorsement, sponsorship, or
  affiliation with the project.

## Renaming your fork

If you distribute a modified version, please rebrand it and remove or replace
the project's Marks:

1. Choose a distinct product name in `src/config/site.ts`, `package.json`,
   `public/manifest.json`, and the HTML `<title>` tags.
2. Replace the logo and icon assets (`public/icon-*.png`, `public/favicon.*`)
   and set your own `browser_specific_settings.gecko.id` in
   `public/manifest.json`.
3. Keep the original MIT copyright notice in `LICENSE` and third-party
   notices in `THIRD-PARTY-NOTICES.md`.
4. Avoid reserved font names per the bundled fonts' SIL Open Font License 1.1
   terms (see `public/fonts/*-OFL.txt`).

## Requests

For trademark questions or permission requests, contact the maintainers via
the [GitHub repository](https://github.com/itssljk/atrium) or the
[Atrium Discord](https://discord.gg/Kfn4V2nF3N).
