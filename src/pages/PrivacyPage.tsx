import {
    LegalCallout,
    LegalCode,
    LegalExternalLink,
    LegalLayout,
    LegalList,
    LegalSection,
    useReadingMode,
    type LegalTocItem,
} from "@/components/legal/LegalLayout";
import { siteConfig } from "@/config/site";

const TOC: readonly LegalTocItem[] = [
    { id: "overview", number: "01", title: "At a Glance" },
    { id: "no-collection", number: "02", title: "What We Don’t Collect" },
    { id: "storage-sync", number: "03", title: "Local Storage & Sync" },
    { id: "third-party", number: "04", title: "Third-Party Services" },
    { id: "permissions", number: "05", title: "Permissions & Hosting" },
    { id: "controls", number: "06", title: "Your Controls & Security" },
    { id: "contact", number: "07", title: "Updates & Contact" },
];

const THIRD_PARTY_SERVICES = [
    {
        feature: "Web Search & Built-in !Bangs",
        provider: "Google, DuckDuckGo, Brave Search, Ecosia, Startpage, 30+ !bang sites, or custom engines",
        dataSent: "Your submitted search query and standard connection metadata (e.g., IP address)",
        when: "Only when you submit a search or trigger a !bang",
    },
    {
        feature: "Search Autocomplete",
        provider: "suggestqueries.google.com, duckduckgo.com, search.brave.com",
        dataSent: "Partial query text as you type (skipped when typing a !bang)",
        when: "While typing in the search bar with Google, DuckDuckGo, or Brave selected in extension builds or web deployments with a configured suggestion proxy (plain static web deployments, Ecosia, Startpage & custom engines do not send live suggestions)",
    },
    {
        feature: "Weather Forecasts & Air Quality",
        provider: "Open-Meteo (api.open-meteo.com, air-quality-api.open-meteo.com)",
        dataSent: "Latitude & longitude coordinates",
        when: "When Weather is on and location permission is granted or a manual city is saved (AQI is requested only when Show Air Quality is enabled; auto-refreshes when >20 min stale)",
    },
    {
        feature: "Location Name Lookup",
        provider: "BigDataCloud (api.bigdatacloud.net), fallback OpenStreetMap Nominatim (nominatim.openstreetmap.org)",
        dataSent: "Coordinates and browser language code",
        when: "When automatic weather resolves your coordinates to a city name (cached 24 hours locally)",
    },
    {
        feature: "Manual City Search",
        provider: "Open-Meteo Geocoding (geocoding-api.open-meteo.com), fallback Nominatim",
        dataSent: "City name you type (2+ characters)",
        when: "Only when searching for a city in Settings",
    },
    {
        feature: "Site & Engine Icons (Favicons)",
        provider: "Google Favicon Service (www.google.com/s2/favicons)",
        dataSent: "The requested domain name (quicklink shortcuts, search engines, and detected or suggested !bang domains)",
        when: "When displaying quicklink shortcuts set to auto-icon, and in the search bar and Search settings for the active search engine, engine picker, and detected or suggested !bangs (the quicklink icon setting only controls shortcut icons)",
    },
    {
        feature: "Inspirational Quotes",
        provider: "ZenQuotes (zenquotes.io) in extension builds; bundled offline list on hosted web",
        dataSent: "Standard HTTP request with connection metadata (no user input)",
        when: "Extension only, when Greeting Card shows quotes (cached locally for 2 hours)",
    },
    {
        feature: "Wallpapers & Credits",
        provider: "imgbox (images4.imgbox.com, thumbs4.imgbox.com) for curated artwork by Alim Joldaspayev, Bing (www.bing.com) & bing.biturl.top, or your custom URL",
        dataSent: "Image/metadata requests and standard connection metadata",
        when: "Only when a remote wallpaper source is selected or browsed (Default obsidian gradient & uploaded images make zero wallpaper requests)",
    },
    {
        feature: "Quicklinks & Mail Button",
        provider: "Gmail, Outlook, Yahoo, Proton Mail, iCloud, Fastmail, or your custom URLs",
        dataSent: "Normal browser navigation request",
        when: "Only when you click a shortcut, press 1–9, or click the Mail button",
    },
] as const;

export default function PrivacyPage() {
    const [mode, setMode] = useReadingMode("full");
    const isPlain = mode === "plain";

    return (
      <LegalLayout
        activePage="privacy"
        title="Privacy Policy"
        subtitle={
          isPlain
            ? "Here is exactly what Atrium keeps on your device, what talks to outside services, and how you stay in control."
            : "How Atrium handles local storage, optional browser sync, and direct third-party service requests."
        }
        lastUpdated="November 29, 2026"
        mode={mode}
        onModeChange={setMode}
        toc={TOC}
      >
        {/* 01: At a Glance */}
        <LegalSection id="overview" number="01" title="At a Glance">
          <LegalCallout title={isPlain ? "The short version" : "Core Privacy Architecture"}>
            {isPlain ? (
              <p>
                Atrium runs right inside your browser. There are no accounts, no analytics, no ad trackers, and no Atrium server collecting your searches or settings.
                Everything you customize stays on your device—and external services are only contacted when you use a feature that needs them (like weather, search, or online wallpapers).
              </p>
            ) : (
              <p>
                Atrium is a client-side start page and browser extension with no project-operated backend, user accounts, telemetry, or advertising trackers.
                Your settings and uploaded wallpapers remain on your device unless you enable your browser&apos;s own optional sync storage or use features that request data directly from third-party providers.
              </p>
            )}
          </LegalCallout>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-1">
            <div className="rounded-xl bg-[var(--foreground)]/[0.03] p-5 flex flex-col gap-2">
              <span className="font-mono text-xs uppercase tracking-[0.12em] text-[var(--accent)] font-medium">
                Stays on your device
              </span>
              <ul className="list-disc pl-4 flex flex-col gap-1.5 text-[15px] text-[var(--foreground)]/85 leading-relaxed">
                <li>Colors, layout, greeting &amp; optional display name</li>
                <li>Quicklinks, custom engines &amp; custom <LegalCode>!bangs</LegalCode></li>
                <li>Uploaded wallpapers (downscaled &amp; stored locally)</li>
                <li>Temporary weather, Bing &amp; quote caches</li>
              </ul>
            </div>

            <div className="rounded-xl bg-[var(--foreground)]/[0.03] p-5 flex flex-col gap-2">
              <span className="font-mono text-xs uppercase tracking-[0.12em] text-[var(--foreground)]/70 font-medium">
                Contacts outside services when used
              </span>
              <ul className="list-disc pl-4 flex flex-col gap-1.5 text-[15px] text-[var(--foreground)]/85 leading-relaxed">
                <li>Search queries &amp; live suggestions (while typing)</li>
                <li>Weather forecasts, optional AQI &amp; city lookups</li>
                <li>Site &amp; engine icons (auto-icon shortcuts, active search engine &amp; <LegalCode>!bang</LegalCode> domains)</li>
                <li>Extension quotes &amp; online wallpapers</li>
              </ul>
            </div>
          </div>
        </LegalSection>

        {/* 02: What We Don't Collect */}
        <LegalSection id="no-collection" number="02" title="What We Don’t Collect">
          {isPlain ? (
            <>
              <p>
                Atrium does not know who you are and does not have a database to store information about you. Specifically:
              </p>
              <LegalList>
                <li>
                  <strong className="font-semibold text-[var(--foreground)]">No accounts or logins:</strong> You never sign in to Atrium, and we don&apos;t collect names, emails, or profiles. (If you type a display name for the greeting, it stays only in your browser.)
                </li>
                <li>
                  <strong className="font-semibold text-[var(--foreground)]">No analytics or tracking cookies:</strong> Atrium has zero tracking scripts, telemetry, crash beacons, or advertising cookies.
                </li>
                <li>
                  <strong className="font-semibold text-[var(--foreground)]">No saved search history:</strong> Atrium keeps a tiny temporary list of up to 128 autocomplete suggestions in memory just while the tab is open so typing feels snappy. As soon as you close or refresh the tab, it disappears.
                </li>
                <li>
                  <strong className="font-semibold text-[var(--foreground)]">Safe for all ages:</strong> Because Atrium never collects personal data on any server, it does not collect personal information from children or anyone else.
                </li>
              </LegalList>
            </>
          ) : (
            <>
              <p>
                Atrium does not operate user accounts, an application database, behavioral analytics, telemetry, crash-reporting beacons, or first-party tracking cookies. Any display name entered for the greeting card is stored strictly in your local browser storage.
              </p>
              <p>
                Atrium does not record or persist a search history. To reduce redundant network calls during a session, the search bar maintains an in-memory cache of up to 128 autocomplete responses for the current page instance only; this cache is discarded when the tab is closed or reloaded.
              </p>
              <p>
                Because Atrium collects no personal information on project-operated servers, it does not knowingly collect personal data from children under 13 (or the applicable age of digital consent in your jurisdiction).
              </p>
            </>
          )}
        </LegalSection>

        {/* 03: Local Storage & Sync */}
        <LegalSection id="storage-sync" number="03" title="Local Storage, Backups & Browser Sync">
          {isPlain ? (
            <>
              <p>
                To remember your setup between new tabs, Atrium saves your preferences inside your own browser:
              </p>
              <LegalList>
                <li>
                  <strong className="font-semibold text-[var(--foreground)]">Browser preferences (<LegalCode>localStorage</LegalCode>):</strong> Stores your theme, accent color, layout style, quicklinks, search engine, custom <LegalCode>!bangs</LegalCode>, mail shortcut choice, weather settings &amp; forecast cache, background settings, and cached quotes (for up to 2 hours) or Bing wallpaper info (for ~18 hours).
                </li>
                <li>
                  <strong className="font-semibold text-[var(--foreground)]">Uploaded wallpapers (<LegalCode>IndexedDB</LegalCode>):</strong> When you upload an image from your computer, Atrium shrinks/optimizes it right inside your browser and saves it locally. Your photo is never uploaded to us.
                </li>
                <li>
                  <strong className="font-semibold text-[var(--foreground)]">Optional Settings Sync (off by default):</strong> In the browser extension, you can turn on Settings Sync to carry preferences (colors, quicklinks, search settings, mail shortcut, weather city/unit, and background settings) across your devices using your browser&apos;s built-in sync (like Firefox Sync). Uploaded wallpaper files, greeting card display options, and the sync switch itself are <em>not</em> synced. Your browser maker&apos;s sync privacy policy applies when this is on.
                </li>
                <li>
                  <strong className="font-semibold text-[var(--foreground)]">Backup files:</strong> Exporting a backup creates a <LegalCode>.json</LegalCode> file on your computer with your settings. It leaves out uploaded wallpaper images, the sync switch, auto-extracted colors, and daily Bing caches.
                </li>
                <li>
                  <strong className="font-semibold text-[var(--foreground)]">Deleting your data:</strong> Just clearing your browser&apos;s cached images/files won&apos;t erase your settings. To wipe everything cleanly, click <strong>Reset Settings</strong> in Atrium&apos;s Settings &rarr; Data &amp; About. Note: if Settings Sync is on, resetting also clears Atrium&apos;s synced settings across your other synced devices.
                </li>
              </LegalList>
            </>
          ) : (
            <>
              <p>
                Atrium persists configuration and temporary feature caches inside your browser:
              </p>
              <LegalList>
                <li>
                  <strong className="font-semibold text-[var(--foreground)]">Browser <LegalCode>localStorage</LegalCode>:</strong> Stores appearance preferences (accent presets, custom hex colors, auto-extracted accent cache, ambient glow, low-motion mode), layout and search bar styling, greeting card settings and optional display name, quicklinks, selected/custom search engines and <LegalCode>!bangs</LegalCode>, deleted built-in lists, mail shortcut configuration, background preferences and artist credits, weather preferences (temperature unit, manual coordinates, location permission flag, 20-minute weather cache, 24-hour place-name cache), 18-hour Bing wallpaper metadata cache, and 2-hour quote cache.
                </li>
                <li>
                  <strong className="font-semibold text-[var(--foreground)]">Browser <LegalCode>IndexedDB</LegalCode> (<LegalCode>atrium-tabs-db</LegalCode>):</strong> Stores user-uploaded background images locally. Oversized uploads are downscaled and converted to WebP client-side via HTML5 Canvas before storage and are never transmitted to Atrium.
                </li>
                <li>
                  <strong className="font-semibold text-[var(--foreground)]">Optional Settings Sync (extension builds, off by default):</strong> When enabled, Atrium writes sync-eligible preferences (<LegalCode>SYNC_KEYS</LegalCode>) to <LegalCode>browser.storage.sync</LegalCode> / <LegalCode>chrome.storage.sync</LegalCode> (e.g., Firefox Sync). Uploaded wallpaper blobs in <LegalCode>IndexedDB</LegalCode>, greeting card visibility/mode/gradient preferences, and the <LegalCode>settings-sync</LegalCode> flag itself remain device-local and are not synced. Data stored in browser sync is governed by your browser vendor&apos;s sync account and privacy terms.
                </li>
                <li>
                  <strong className="font-semibold text-[var(--foreground)]">Export &amp; Reset Behavior:</strong> JSON backups (<LegalCode>atrium-backup-YYYY-MM-DD.json</LegalCode>) exclude uploaded wallpaper blobs, <LegalCode>settings-sync</LegalCode>, derived <LegalCode>auto-accent-color</LegalCode>, and <LegalCode>bg-bing-cache</LegalCode>. Clearing only the browser HTTP cache does not remove <LegalCode>localStorage</LegalCode>, <LegalCode>IndexedDB</LegalCode>, or sync storage. If sync is active, clearing local site data alone may allow synced preferences to re-hydrate until sync is disabled or reset. Using <strong>Reset Settings</strong> removes local keys, deletes the <LegalCode>IndexedDB</LegalCode> wallpaper, disables sync, and removes Atrium&apos;s synced keys from browser sync storage (affecting other synced devices).
                </li>
              </LegalList>
            </>
          )}
        </LegalSection>

        {/* 04: Third-Party Services */}
        <LegalSection id="third-party" number="04" title="Third-Party Services & Network Requests">
          {isPlain ? (
            <p>
              Whenever your browser talks to an outside website (for search, weather, icons, quotes, or online wallpapers), that website receives standard internet connection details—like your IP address and browser type—just like visiting any webpage. Atrium never acts as a middleman, and each provider&apos;s own privacy policy applies.
            </p>
          ) : (
            <p>
              Optional features send HTTP requests directly from your browser to external providers. In hosted or development web builds, search suggestion requests may pass through the host&apos;s configured proxy path if present; in extension builds, requests go directly to each provider. Every external request carries standard network metadata (such as your IP address and User-Agent) and is governed by the receiving provider&apos;s own privacy policy and retention terms.
            </p>
          )}

          {/* Scannable Service Directory */}
          <div className="flex flex-col divide-y divide-[var(--divider)] border-y border-[var(--divider)]">
            {THIRD_PARTY_SERVICES.map((item) => (
              <div key={item.feature} className="py-4 flex flex-col gap-1.5">
                <div className="flex flex-wrap items-baseline justify-between gap-2">
                  <h3 className="text-base font-semibold text-[var(--foreground)]">
                    {item.feature}
                  </h3>
                  <span className="font-mono text-xs text-[var(--accent)]">
                    {item.provider}
                  </span>
                </div>
                <p className="text-[15px] text-[var(--foreground)]/85 leading-relaxed">
                  <strong className="font-medium text-[var(--foreground)]">Sent:</strong> {item.dataSent}
                </p>
                <p className="text-[15px] text-[var(--foreground)]/75 leading-relaxed">
                  <strong className="font-medium text-[var(--foreground)]/90">When:</strong> {item.when}
                </p>
              </div>
            ))}
          </div>

          <p className="text-[15px] text-[var(--foreground)]/80">
            {isPlain ? (
              <>
                Note on Smart Readability &amp; Auto Accent: When Atrium picks an accent color or adjusts brightness for an online wallpaper, that pixel check happens locally inside your browser—nothing is sent to Atrium. See{" "}
                <LegalExternalLink href={`${siteConfig.links.github}/blob/main/THIRD-PARTY-NOTICES.md`}>
                  Third-Party Notices
                </LegalExternalLink>{" "}
                for full service credits and licenses.
              </>
            ) : (
              <>
                Smart Readability brightness checks and Auto Accent extraction run locally via HTML5 Canvas; for remote wallpapers, your browser fetches the image with CORS enabled to sample pixels on-device. For complete attributions and license notices, see{" "}
                <LegalExternalLink href={`${siteConfig.links.github}/blob/main/THIRD-PARTY-NOTICES.md`}>
                  THIRD-PARTY-NOTICES.md
                </LegalExternalLink>.
              </>
            )}
          </p>
        </LegalSection>

        {/* 05: Permissions & Hosting */}
        <LegalSection id="permissions" number="05" title="Extension Permissions & Hosted Copies">
          {isPlain ? (
            <LegalList>
              <li>
                <strong className="font-semibold text-[var(--foreground)]">Storage permission:</strong> Only used if you choose to turn on Settings Sync across your browsers.
              </li>
              <li>
                <strong className="font-semibold text-[var(--foreground)]">Location permission (optional):</strong> Your browser only asks if you use automatic weather. You can deny it and type a city manually instead, or turn weather off completely.
              </li>
              <li>
                <strong className="font-semibold text-[var(--foreground)]">Website permissions (<LegalCode>host_permissions</LegalCode>):</strong> These permissions let the extension fetch data directly across websites from the built-in weather, quote, suggestion, favicon, and wallpaper addresses listed above. They are not a complete blocklist or network allowlist—your browser can still load user-configured URLs (such as a pasted wallpaper image URL) and open any custom search engine, <LegalCode>!bang</LegalCode>, shortcut, or mail link you choose.
              </li>
              <li>
                <strong className="font-semibold text-[var(--foreground)]">Using Atrium as a website:</strong> If you visit a hosted web version of Atrium instead of installing the extension, the company hosting that website (like GitHub Pages) sees normal web visitor logs (IP address, browser, page requested) under their own privacy policy.
              </li>
            </LegalList>
          ) : (
            <LegalList>
              <li>
                <strong className="font-semibold text-[var(--foreground)]">Manifest V3 <LegalCode>storage</LegalCode> permission:</strong> Used solely for optional cross-device Settings Sync (<LegalCode>storage.sync</LegalCode>) when enabled by the user.
              </li>
              <li>
                <strong className="font-semibold text-[var(--foreground)]">Geolocation API (runtime prompt):</strong> Requested only when Weather is active in Automatic mode. Browser permission controls whether coordinates are exposed; revoking permission stops geolocation reads.
              </li>
              <li>
                <strong className="font-semibold text-[var(--foreground)]">Scoped <LegalCode>host_permissions</LegalCode>:</strong> Grants the extension cross-origin request access in <LegalCode>manifest.json</LegalCode> to the built-in service hosts (<LegalCode>suggestqueries.google.com</LegalCode>, <LegalCode>www.google.com/s2/favicons</LegalCode>, <LegalCode>duckduckgo.com</LegalCode>, <LegalCode>search.brave.com</LegalCode>, <LegalCode>api.open-meteo.com</LegalCode>, <LegalCode>air-quality-api.open-meteo.com</LegalCode>, <LegalCode>geocoding-api.open-meteo.com</LegalCode>, <LegalCode>api.bigdatacloud.net</LegalCode>, <LegalCode>nominatim.openstreetmap.org</LegalCode>, <LegalCode>www.bing.com</LegalCode>, <LegalCode>bing.biturl.top</LegalCode>, <LegalCode>zenquotes.io</LegalCode>, <LegalCode>images4.imgbox.com</LegalCode>, and <LegalCode>thumbs4.imgbox.com</LegalCode>). These permissions are not a complete network allowlist: the browser can still load subresources from user-configured URLs (such as a pasted wallpaper image URL) and navigate to user-selected search engines, <LegalCode>!bang</LegalCode> targets, shortcuts, or mail URLs.
              </li>
              <li>
                <strong className="font-semibold text-[var(--foreground)]">Static web hosting:</strong> Hosted web deployments serve static assets through a web hosting provider (e.g., GitHub Pages or a self-hosted server), which may record standard HTTP access logs under that host&apos;s own privacy policy.
              </li>
            </LegalList>
          )}
        </LegalSection>

        {/* 06: Your Controls & Security */}
        <LegalSection id="controls" number="06" title="Your Privacy Controls & Security">
          {isPlain ? (
            <>
              <p>
                You can limit most of Atrium&apos;s network requests whenever you want:
              </p>
              <LegalList>
                <li>Use the <strong>Obsidian</strong> default background (or upload your own image from disk) so no wallpaper is fetched online or from a pasted image URL.</li>
                <li>Turn off <strong>Weather</strong>, or pick a city manually instead of sharing GPS/location.</li>
                <li>Switch shortcut icons to <strong>Emoji</strong> or <strong>Text badges</strong> to stop Google favicon requests for quicklinks. Note that the quicklink icon setting only controls shortcut icons—the search bar and Search settings still ask Google&apos;s favicon service for icons of the active search engine, engine picker entries, and detected or suggested <LegalCode>!bang</LegalCode> domains.</li>
                <li>Pick <strong>Ecosia</strong>, <strong>Startpage</strong>, or a custom search engine if you don&apos;t want live autocomplete requests sent while typing.</li>
                <li>Leave <strong>Settings Sync</strong> turned off, and use <strong>Export Backup</strong> or <strong>Reset Settings</strong> anytime.</li>
              </LegalList>
              <p>
                Because your settings live on your computer, keeping your browser and device up to date and protected with a password keeps your Atrium setup safe too.
              </p>
            </>
          ) : (
            <>
              <p>
                You control most external requests Atrium makes: selecting the Default gradient or a local upload eliminates remote and user-pasted wallpaper requests; disabling Weather or choosing a manual city avoids browser geolocation; setting shortcuts to emoji or text badges stops favicon lookups for quicklinks (this quicklink icon setting only controls shortcut icons—the search bar and Search settings still request Google&apos;s favicon service for the active search engine, engine picker, and detected or suggested <LegalCode>!bang</LegalCode> domains); choosing Ecosia, Startpage, or a custom engine avoids live search suggestion fetches; and keeping Settings Sync disabled keeps all configuration on-device.
              </p>
              <p>
                Atrium validates and sanitizes URLs, hex colors, and imported backup JSON locally before storing or rendering them, and extension builds enforce a strict Content Security Policy (<LegalCode>script-src &apos;self&apos;; object-src &apos;self&apos;</LegalCode>). Because data resides on your device, local security depends on your browser profile and operating system security—keep your browser updated.
              </p>
            </>
          )}
        </LegalSection>

        {/* 07: Updates & Contact */}
        <LegalSection id="contact" number="07" title="Updates & Contact">
          {isPlain ? (
            <p>
              If we change how Atrium handles data or add a new integration, we update this policy right in the open-source codebase and ship it with the app. Have a privacy question or want to inspect the code yourself? Check our{" "}
              <LegalExternalLink href={siteConfig.links.github}>GitHub Repository</LegalExternalLink> or message us on the{" "}
              <LegalExternalLink href={siteConfig.links.discord}>Atrium Discord</LegalExternalLink>. Please don&apos;t share personal info—or public bug details about security issues (use{" "}
              <LegalExternalLink href={`${siteConfig.links.github}/blob/main/SECURITY.md`}>Security Advisories</LegalExternalLink> for that).
            </p>
          ) : (
            <p>
              We may update this Privacy Policy as features or third-party integrations change; revisions are committed to the public repository and included in subsequent releases. For privacy questions, source code auditing, or integration concerns, visit the{" "}
              <LegalExternalLink href={siteConfig.links.github}>GitHub Repository</LegalExternalLink> or join the{" "}
              <LegalExternalLink href={siteConfig.links.discord}>Atrium Discord</LegalExternalLink>. Do not post sensitive personal data publicly, and report security vulnerabilities privately via{" "}
              <LegalExternalLink href={`${siteConfig.links.github}/blob/main/SECURITY.md`}>SECURITY.md</LegalExternalLink>.
            </p>
          )}
        </LegalSection>
      </LegalLayout>
    );
}
