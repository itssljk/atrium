# Third-Party Notices

Atrium incorporates and relies on third-party software, fonts, and services.
This file lists known third-party software, services, and attributions used by
the app. The services below are not an exhaustive list of every possible network
request: user-configured search engines, `!bang` targets, quicklink shortcuts,
custom mail URLs, and pasted wallpaper image URLs may contact hosts chosen by
the user. Mail-provider pages and quicklinks open only when you click them.
Requests are made directly by your browser; Atrium does not operate an
application API or proxy server for these features.

## Bundled Fonts (SIL Open Font License 1.1)

The following fonts are bundled with and redistributed by this project, each
under the SIL Open Font License, Version 1.1. Verbatim license copies are
shipped alongside the font files in `public/fonts/`:

- **Outfit** (`public/fonts/outfit-latin.woff2`, `outfit-latin-ext.woff2`)
  © 2021 The Outfit Project Authors, https://github.com/Outfitio/Outfit-Fonts
  License: `public/fonts/outfit-latin-OFL.txt`
- **Geist Mono** (`public/fonts/geist-mono-latin.woff2`, `geist-mono-latin-ext.woff2`)
  © 2024 The Geist Project Authors, https://github.com/vercel/geist-font
  License: `public/fonts/geist-mono-latin-OFL.txt`

## Curated Artwork

- **ASCII Art & Halftone Art Wallpapers** (`src/utils/backgrounds.ts`, delivered via `images4.imgbox.com` & `thumbs4.imgbox.com`)
  40 atmospheric and nocturnal ASCII-art wallpapers and 20 halftone-art wallpapers created by **Alim Joldaspayev** (`@alimdesigner_`).
  Website: https://alimdesigner.com
  X: https://x.com/alimdesigner_
  Credited in `src/utils/backgrounds.ts`, the Artwork Picker (`BackgroundPane` & `OnboardingFlow`), and the in-app wallpaper credit overlay (`BackgroundOverlay`).

## Libraries (npm, MIT unless noted)

- **React / React DOM** (Meta Platforms, Inc. and contributors, MIT)
- **lucide-react** (Lucide Contributors, ISC)
- **clsx** (Luke Edwards, MIT)
- **tailwind-merge** (Dylann Basham, MIT)
- **Vite** (Evan You and Vite Contributors, MIT)
- **@vitejs/plugin-react** (Vite contributors, MIT)
- **Tailwind CSS v4 / @tailwindcss/vite** (Tailwind Labs, Inc., MIT)
- **TypeScript** (Microsoft Corporation, Apache-2.0)
- **adm-zip** (cthackers and contributors, MIT; build/packaging script only)
- **Vitest / @vitest ecosystem tooling** (Vitest contributors, MIT; test only)
- **jsdom, @testing-library/jest-dom** (respective contributors, MIT; test only)

Dependency names and versions can be inspected with `npm ls --all` after
installation. That command does not include license texts; consult each
package's license and include required notices when redistributing.

## External Services (client-side, attribution and data handling)

- **Open-Meteo** (`api.open-meteo.com`, `air-quality-api.open-meteo.com`, `geocoding-api.open-meteo.com`):
  weather forecasts, optional air quality index (US AQI) readings, and manual
  city search. Forecast coordinates or the typed city query are sent as needed.
  The service data is available under CC BY 4.0:
  https://open-meteo.com/
- **BigDataCloud** (`api.bigdatacloud.net`): reverse-geocoding coordinates
  and requested language to a place name.
- **OpenStreetMap Nominatim** (`nominatim.openstreetmap.org`): fallback city
  search and reverse geocoding; may receive the typed city query or coordinates
  and browser language. Data © OpenStreetMap contributors, ODbL:
  https://www.openstreetmap.org/copyright
- **ZenQuotes** (`zenquotes.io`): inspirational quotes (browser extension
  build only). ZenQuotes requests that the API be attributed; attribution:
  quotes provided by https://zenquotes.io/
- **Mail providers** (Gmail, Outlook, Yahoo, Proton Mail, iCloud, Fastmail, or a
  custom provider): the app opens the selected provider when you activate the
  mail shortcut; the provider receives the normal navigation request.
- **Google Favicon Service** (`www.google.com/s2/favicons`): receives the
  domain name requested for displayed icons—both quicklink shortcuts set to
  auto-icon and the active search engine, engine picker, Search settings, and
  detected or suggested `!bang` domains in the search bar. The quicklink icon
  setting only controls shortcut icons, not search bar or Search settings icons.
- **Search Suggestions** (`suggestqueries.google.com`, `duckduckgo.com`,
  `search.brave.com`): live autocomplete when supported (extension builds, or
  web deployments with an explicitly configured suggestion proxy transport);
  partial query text is sent to the selected provider's suggestion endpoint.
- **Search Engines & Built-in Bangs**: submitting a search navigates to your
  selected search provider (Google, DuckDuckGo, Brave Search, Ecosia,
  Startpage, or a custom engine) or a built-in/custom `!bang` destination.
- **imgbox** (`images4.imgbox.com`, `thumbs4.imgbox.com`): image CDN hosting
  for the curated ASCII Art and Halftone Art wallpaper collections by Alim
  Joldaspayev; fetched only when browsing or using those artworks.
- **Bing** (`www.bing.com`) and **Bing Biturl** (`bing.biturl.top`): Bing
  Daily Wallpaper metadata; the app may use Bing Biturl as a fallback. The
  selected image is loaded from the URL returned by the metadata service.
  Imagery remains © Microsoft and the respective image owners; see the source
  service's terms for permitted use.
- **Browser Sync Storage** (e.g., Firefox Sync): optional settings sync in
  supported extension builds stores selected preference keys in your browser's
  sync storage under your browser vendor's terms.
- **User-provided URLs**: custom search engines, custom `!bangs`, custom
  quicklinks, custom mail URLs, and pasted wallpaper image URLs cause browser
  requests directly to their configured hosts under those hosts' own terms and
  privacy policies.

## Trademarks

All product names, logos, brands, and trademarks referenced above are the
property of their respective owners. Their use by Atrium is for identification
and interoperability purposes only and does not imply affiliation with or
endorsement by them.
