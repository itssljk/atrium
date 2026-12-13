# Atrium: Firefox Add-ons (AMO) Listing Copy

Ready-to-paste copy and metadata for the Mozilla Add-ons (AMO) listing.

---

## Summary (max 250 characters)

> A calm, customizable ambient start page with multi-engine search and !bangs, quicklinks, weather and mail widgets, custom wallpapers and accents, optional sync, and no accounts or analytics.

*(187 characters)*

---

## Description

Atrium is a calm, customizable start page for every new tab. It keeps your screen clear when you open a tab while giving you plenty of control over search, shortcuts, wallpapers, colors, and corner widgets.

### Key Features

- **Search and `!bangs`:** Search with Google, DuckDuckGo, Brave Search, Ecosia, Startpage, or your own custom search engines. Use 30+ built-in `!bang` shortcuts (`!g`, `!ddg`, `!gh`, `!yt`, `!w`, `!mdn`, and more) or add your own. Choose glassy or solid search bar styles, pill/rounded/sharp corners, custom colors, autofocus, and live autocomplete (in extension builds for Google, DuckDuckGo, and Brave).
- **Quicklinks:** Pin up to 12 favorite sites in three layouts (Fluid Pills, Glass Shelf, or Quiet Grid), adjust corner shapes, drag to reorder, toggle number key badges, open links with keys `1–9`, and pick auto favicons, emojis, or letter badges.
- **Weather widget:** A small weather readout in the top-left corner that opens a forecast popover on hover with an hourly strip, 12-hour rain timeline, 7-day forecast, and optional US Air Quality Index (AQI). Supports automatic location or manual city search in °C or °F.
- **Mail shortcut:** A quick button in the top-right corner for Gmail, Outlook, Yahoo, Proton Mail, iCloud, Fastmail, or a custom webmail or `mailto:` link, styled as a pill, icon, or glass button.
- **Wallpapers and readability:** Use the default dark background with ambient glow, Bing Daily Wallpaper, curated ASCII and halftone artwork by Alim Joldaspayev, local image uploads (resized and saved as WebP right in your browser), or pasted image URLs. Includes auto-cycle intervals, blur, opacity, dimming, and Smart Readability contrast checks.
- **Accents, greetings, and motion controls:** Pick from 5 preset accents (Sage, Violet, Amber, Rose, Cyan), Auto accent color pulled from your wallpaper, or any custom hex color. Set up time-of-day greetings and quotes, turn on Low Motion mode (also respects `prefers-reduced-motion`), search settings inside the Preferences drawer, and export or import JSON backups anytime.
- **Optional sync and no accounts:** Atrium runs locally in your browser with **no accounts, no project servers, and no analytics or ad trackers**. Settings stay on your device, with optional cross-device sync through Firefox Sync (off by default).

### Privacy & Third-Party Requests

Atrium has no backend or telemetry server. Optional features send requests directly from your browser to third-party services only when enabled or used:

- **Search & Live Autocomplete:** Submitting a search or `!bang` navigates to your chosen search engine or target site. While typing in the search bar with Google (`suggestqueries.google.com`), DuckDuckGo (`duckduckgo.com`), or Brave Search (`search.brave.com`) selected, partial queries are sent for live autocomplete (skipped when typing a `!bang`; Ecosia, Startpage, and custom engines do not send live autocomplete requests).
- **Favicons:** Google Favicon Service (`www.google.com/s2/favicons`) is queried for the domain of quicklinks set to auto-icon, as well as for the active search engine, engine picker, Search settings, and detected or suggested `!bang` domains. Switching quicklinks to emoji or text badges disables favicon lookups for shortcut icons only.
- **Weather, Air Quality & City Lookup:** When Weather is enabled, Open-Meteo (`api.open-meteo.com`, `air-quality-api.open-meteo.com`, `geocoding-api.open-meteo.com`) receives coordinates for forecasts/AQI or your typed city query for manual city search. Automatic mode uses BigDataCloud (`api.bigdatacloud.net`) with OpenStreetMap Nominatim (`nominatim.openstreetmap.org`) fallback to resolve coordinates to a city name (and Nominatim as fallback city search).
- **Quotes:** In extension builds, ZenQuotes (`zenquotes.io`) provides inspirational quotes when the Greeting Card displays quotes (cached locally for 2 hours).
- **Online Wallpapers:** Selecting or browsing Bing Daily Wallpaper contacts Bing (`www.bing.com`) and Bing Biturl (`bing.biturl.top`). Selecting or browsing curated ASCII & halftone artwork contacts imgbox (`images4.imgbox.com`, `thumbs4.imgbox.com`). Pasting a custom image URL loads that URL directly. The default dark canvas and local image uploads make zero wallpaper requests.
- **Mail & Shortcuts:** Clicking the Mail button or opening a quicklink navigates directly to your chosen provider or shortcut URL.
- **Optional Settings Sync:** Turning on Settings Sync (off by default) stores selected preference keys in Firefox Sync (`browser.storage.sync`) under Mozilla's privacy terms; uploaded wallpaper blobs, greeting card visibility/mode/gradient options, and the sync toggle itself remain device-local.
- **Permissions Note:** `storage` is used for optional Settings Sync; geolocation is requested at runtime only when Weather is in Automatic mode; `host_permissions` cover the built-in service endpoints above and are not a complete network allowlist (your browser can still load user-configured wallpaper URLs and open custom engines, `!bangs`, shortcuts, or mail links).

---

## 5-Screenshot Shot List

1. **Default Dark Canvas Overview**
   - **What to show:** The full start page on the default dark background with the Sage ambient glow, gradient greeting + daily quote, glassy pill search bar, Fluid Pills quicklinks (`1–9` keycaps subtle), top-left weather pill, top-right mail button, and bottom-right customize icon.
   - **Caption:** *Default dark background with greeting, glassy search bar, quicklinks, and corner widgets.*
2. **Curated Wallpaper + Auto Accent + Weather Popover**
   - **What to show:** A curated halftone or ASCII artwork wallpaper (showing the bottom-left artist credit pill) with **Auto** accent matching the image, **Glass Shelf** quicklinks dock, and the top-left **Weather** forecast popover open (hourly strip, rain timeline, 7-day forecast, AQI).
   - **Caption:** *Curated wallpaper with Auto accent color, Glass Shelf shortcuts, and the weather forecast popover.*
3. **Preferences Drawer & Settings Search**
   - **What to show:** The right-hand frosted **Preferences** drawer open over the start page (`Appearance` or main overview expanded showing Accent swatches, Search Bar material/shape previews, and the settings search bar).
   - **Caption:** *Preferences drawer open over the start page, showing accent swatches, search bar options, and settings search.*
4. **Multi-Engine Search, Quick Engine Picker & `!bangs`**
   - **What to show:** The search bar active with a `!bang` or search query dropdown open (or quick engine switcher popover open showing Google, DuckDuckGo, Brave, Ecosia, Startpage, and custom engines with privacy labels).
   - **Caption:** *Search bar with quick engine picker, !bang shortcuts, and live autocomplete suggestions.*
5. **Alternate Layout & Background Picker**
   - **What to show:** **Solid** sharp/rounded search bar + **Quiet Grid** quicklinks over Bing Daily Wallpaper (or the **Wallpaper & Background** pane open showing dark canvas, Bing Daily, Curated Gallery, Upload, and URL options alongside Auto-Cycle & Smart Readability).
   - **Caption:** *Solid search bar and Quiet Grid shortcuts over Bing Daily Wallpaper, or the Wallpaper picker with upload and auto-cycle settings.*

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
