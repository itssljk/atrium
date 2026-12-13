# Atrium — Firefox Add-ons (AMO) Listing Copy

Ready-to-paste copy and metadata for the Mozilla Add-ons (AMO) listing.

---

## Summary (max 250 characters)

> A calm, deeply customizable ambient start page with multi-engine search & !bangs, quicklinks, weather & mail widgets, custom wallpapers & accents, optional sync, and no accounts or analytics.

*(191 characters)*

---

## Description

Atrium is a calm, deeply customizable start page for every new tab—designed to keep your screen composed at rest while putting rich personalization, fast search, and corner widgets at your fingertips.

### Key Features

- **Search + `!bangs`:** Search with Google, DuckDuckGo, Brave Search, Ecosia, Startpage, or your own custom engines. Use 30+ built-in `!bang` shortcuts (`!g`, `!ddg`, `!gh`, `!yt`, `!w`, `!mdn`, and more) or add custom `!bangs`. Customize the search bar with **Glassy** or **Solid** materials, **Pill / Rounded / Sharp** corner shapes, custom tints, live autocomplete, and `/` or `Ctrl/⌘K` autofocus shortcuts.
- **Quicklinks:** Pin up to 12 favorite sites in three layouts (**Fluid Pills**, **Glass Shelf**, or **Quiet Grid**) with configurable corner geometry, drag-to-reorder, optional tactile keycap badges, `1–9` keyboard launching, and auto favicons, emojis, or letter badges.
- **Weather Corner Widget:** Top-left weather pill with a hover forecast popover showing an hourly strip, 12-hour rain timeline, 7-day range, and optional US Air Quality Index (AQI). Supports automatic geolocation or manual city search in °C or °F.
- **Mail Shortcut Widget:** Top-right quick-action trigger for Gmail, Outlook, Yahoo, Proton Mail, iCloud, Fastmail, or a custom webmail/`mailto:` URL—styled as a pill, icon, or glass button.
- **Wallpapers & Smart Readability:** Choose the default cosmic obsidian canvas with ambient glow, Bing Daily Wallpaper, curated ASCII & halftone artwork by Alim Joldaspayev, local image uploads (downscaled and compressed to WebP on-device), or pasted image URLs. Includes auto-cycle intervals, blur, opacity, dimming, and Smart Readability contrast protection.
- **Accents, Greetings & Motion Controls:** Pick from 5 calibrated accent presets (Sage, Violet, Amber, Rose, Cyan), Auto accent extraction from your active wallpaper, or any custom hex color. Personalize time-of-day greetings and quotes, toggle Low Motion mode (also honors `prefers-reduced-motion`), search any setting from the Preferences drawer, and export or restore JSON backups anytime.
- **Optional Browser Sync & No Accounts:** Atrium runs locally in your browser with **no user accounts, no project servers, and no analytics or ad trackers**. Preferences stay on your device, with optional cross-device sync via Firefox Sync (off by default).

### Privacy & Third-Party Requests

Atrium operates no backend or telemetry server. Optional features send requests directly from your browser to third-party services only when enabled or used:

- **Search & Live Autocomplete:** Submitting a search or `!bang` navigates to your chosen search engine or target site. While typing in the search bar with Google (`suggestqueries.google.com`), DuckDuckGo (`duckduckgo.com`), or Brave Search (`search.brave.com`) selected, partial queries are sent for live autocomplete (skipped when typing a `!bang`; Ecosia, Startpage, and custom engines do not send live autocomplete requests).
- **Favicons:** Google Favicon Service (`www.google.com/s2/favicons`) is queried for the domain of quicklinks set to auto-icon, as well as for the active search engine, engine picker, Search settings, and detected or suggested `!bang` domains. Switching quicklinks to emoji or text badges disables favicon lookups for shortcut icons only.
- **Weather, Air Quality & City Lookup:** When Weather is enabled, Open-Meteo (`api.open-meteo.com`, `air-quality-api.open-meteo.com`, `geocoding-api.open-meteo.com`) receives coordinates for forecasts/AQI or your typed city query for manual city search. Automatic mode uses BigDataCloud (`api.bigdatacloud.net`) with OpenStreetMap Nominatim (`nominatim.openstreetmap.org`) fallback to resolve coordinates to a city name (and Nominatim as fallback city search).
- **Quotes:** In extension builds, ZenQuotes (`zenquotes.io`) provides inspirational quotes when the Greeting Card displays quotes (cached locally for 2 hours).
- **Online Wallpapers:** Selecting or browsing Bing Daily Wallpaper contacts Bing (`www.bing.com`) and Bing Biturl (`bing.biturl.top`). Selecting or browsing curated ASCII & halftone artwork contacts imgbox (`images4.imgbox.com`, `thumbs4.imgbox.com`). Pasting a custom image URL loads that URL directly. The default Obsidian canvas and local image uploads make zero wallpaper requests.
- **Mail & Shortcuts:** Clicking the Mail button or opening a quicklink navigates directly to your chosen provider or shortcut URL.
- **Optional Settings Sync:** Turning on Settings Sync (off by default) stores selected preference keys in Firefox Sync (`browser.storage.sync`) under Mozilla's privacy terms; uploaded wallpaper blobs, greeting card visibility/mode/gradient options, and the sync toggle itself remain device-local.
- **Permissions Note:** `storage` is used for optional Settings Sync; geolocation is requested at runtime only when Weather is in Automatic mode; `host_permissions` cover the built-in service endpoints above and are not a complete network allowlist (your browser can still load user-configured wallpaper URLs and open custom engines, `!bangs`, shortcuts, or mail links).

---

## 5-Screenshot Shot List

1. **Default Cosmic Obsidian Overview**
   - **What to show:** The full start page on the default dark obsidian canvas with the breathing Sage ambient glow, gradient greeting + daily quote, glassy pill search bar, Fluid Pills quicklinks (`1–9` keycaps subtle), top-left weather pill, top-right mail button, and bottom-right customize icon.
   - **Caption:** *Calm cosmic obsidian canvas with greeting, glassy search bar, quicklinks, and quiet widget corners.*
2. **Curated Wallpaper + Auto Accent + Weather Popover**
   - **What to show:** A curated halftone or ASCII artwork wallpaper (showing the bottom-left artist credit pill) with **Auto** accent matching the image, **Glass Shelf** quicklinks dock, and the top-left **Weather** forecast popover open (hourly strip, rain timeline, 7-day forecast, AQI).
   - **Caption:** *Curated artwork or custom wallpapers with Auto accent extraction, Glass Shelf shortcuts, and live weather forecasts.*
3. **Preferences Drawer & Settings Search**
   - **What to show:** The right-hand frosted **Preferences** drawer open over the live start page (`Appearance` or main overview expanded showing Accent swatches, Search Bar material/shape previews, and the settings search bar).
   - **Caption:** *Deep, live customization in the searchable Preferences drawer—accents, search bar materials, quicklink styles, and corner widgets.*
4. **Multi-Engine Search, Quick Engine Picker & `!bangs`**
   - **What to show:** The search bar active with a `!bang` or search query dropdown open (or quick engine switcher popover open showing Google, DuckDuckGo, Brave, Ecosia, Startpage, and custom engines with privacy labels).
   - **Caption:** *Switch search engines inline, type built-in or custom !bangs, and get instant keyboard-driven suggestions.*
5. **Alternate Layout & Background Picker (or Mobile Bottom Sheet)**
   - **What to show:** **Solid** sharp/rounded search bar + **Quiet Grid** quicklinks over Bing Daily Wallpaper (or the **Wallpaper & Background** pane open showing Obsidian, Bing Daily, Curated Gallery, Upload, and URL options alongside Auto-Cycle & Smart Readability).
   - **Caption:** *Switch between Glassy and Solid surfaces, Quiet Grid or Pill shortcuts, Bing Daily or local uploads, plus JSON backup and optional Firefox Sync.*

---

## Suggested AMO Tags

- `new tab`
- `start page`
- `customizable`
- `wallpaper`
- `search`
- `productivity`
- `dark theme`
- `weather`
- `quicklinks`
- `privacy`
