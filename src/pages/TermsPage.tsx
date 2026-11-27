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
    { id: "acceptance", number: "02", title: "Scope & Acceptance" },
    { id: "service", number: "03", title: "What Atrium Provides" },
    { id: "your-content", number: "04", title: "Your Content & Acceptable Use" },
    { id: "third-parties", number: "05", title: "Third-Party Services" },
    { id: "licensing", number: "06", title: "Open Source & Brand Rights" },
    { id: "warranties", number: "07", title: "Warranties & Liability" },
    { id: "updates-contact", number: "08", title: "Updates & Contact" },
];

export default function TermsPage() {
    const [mode, setMode] = useReadingMode("full");
    const isPlain = mode === "plain";

    return (
      <LegalLayout
        activePage="tos"
        title="Terms of Service"
        subtitle={
          isPlain
            ? "Simple ground rules for using Atrium—what it is, what you own, and what we aren’t responsible for."
            : "Terms governing use of the Atrium start page web application and browser extension."
        }
        lastUpdated="November 22, 2026"
        mode={mode}
        onModeChange={setMode}
        toc={TOC}
      >
        {/* 01: At a Glance */}
        <LegalSection id="overview" number="01" title="At a Glance">
          <LegalCallout title={isPlain ? "The short version" : "Open Source Application Terms"}>
            {isPlain ? (
              <p>
                Atrium is a free, open-source start page you can use as a website or browser extension. Your settings, shortcuts, and uploaded wallpapers stay yours. Because Atrium is free software provided &ldquo;as is,&rdquo; we can&apos;t promise zero bugs or guarantee outside services like weather or search, and you should export backups of settings you care about.
              </p>
            ) : (
              <p>
                Atrium is open-source software distributed under the MIT License. These Terms describe how the Atrium application operates and set boundaries around warranties, liability, third-party services, and project trademarks. They do not restrict rights granted to you under the MIT License for the source code.
              </p>
            )}
          </LegalCallout>
        </LegalSection>

        {/* 02: Scope & Acceptance */}
        <LegalSection id="acceptance" number="02" title="Scope & Acceptance">
          {isPlain ? (
            <>
              <p>
                By using Atrium (either in your browser as a new-tab extension or on a website), you agree to these basic terms.
              </p>
              <p>
                Atrium is maintained as a community open-source project—not by a separate corporation. Also, these terms don&apos;t take away any permissions you get from our MIT open-source code license or the licenses of third-party tools included in Atrium.
              </p>
            </>
          ) : (
            <>
              <p>
                By accessing or using the Atrium web application or browser extension, you acknowledge these Terms of Service. These Terms supplement—and do not replace or narrow—the{" "}
                <LegalExternalLink href={`${siteConfig.links.github}/blob/main/LICENSE`}>MIT License</LegalExternalLink>{" "}
                governing the codebase or the separate licenses governing bundled fonts and third-party components.
              </p>
              <p>
                Atrium is developed as an open-source software project without a separate corporate contracting entity. If you require a formal commercial contract or legal determination for organizational deployment, obtain independent legal advice before relying on these Terms.
              </p>
            </>
          )}
        </LegalSection>

        {/* 03: What Atrium Provides */}
        <LegalSection id="service" number="03" title="What Atrium Provides">
          {isPlain ? (
            <p>
              Atrium gives you a customizable browser start page with themes, accent colors, greetings and quotes, a search bar with <LegalCode>!bang</LegalCode> shortcuts, quicklinks, a mail button, local weather, custom wallpapers, JSON backup/restore, and optional browser settings sync. Everything runs on your device—there are no Atrium accounts, cloud servers, or guaranteed uptime for hosted copies.
            </p>
          ) : (
            <p>
              Atrium is a client-side browser start page and new-tab dashboard offering customizable themes and accents, ambient visual controls, low-motion mode, greetings and quotes, multi-engine search with built-in and custom <LegalCode>!bangs</LegalCode>, quicklink shortcuts, a mail shortcut widget, local weather forecasts, multiple background sources, local JSON backup/restore, and optional browser sync storage. Hosted copies serve static files only; Atrium operates no user accounts or application backend and makes no availability commitment for hosted instances.
            </p>
          )}
        </LegalSection>

        {/* 04: Your Content & Acceptable Use */}
        <LegalSection id="your-content" number="04" title="Your Content & Acceptable Use">
          {isPlain ? (
            <LegalList>
              <li>
                <strong className="font-semibold text-[var(--foreground)]">Your stuff stays yours:</strong> Any settings, shortcuts, custom search engines, or wallpaper photos you upload belong to you (or whoever owns the rights to them).
              </li>
              <li>
                <strong className="font-semibold text-[var(--foreground)]">Online wallpapers aren&apos;t transferred to you:</strong> Picking a curated Unsplash photo, Picsum image, or Bing Daily Wallpaper in Atrium doesn&apos;t make you the owner of that image—the photographer or source site still holds its copyright and license.
              </li>
              <li>
                <strong className="font-semibold text-[var(--foreground)]">Be lawful and respectful:</strong> Make sure any custom URLs, shortcuts, or images you add follow the law and don&apos;t violate someone else&apos;s rights, and please don&apos;t abuse any hosted website or connected APIs.
              </li>
            </LegalList>
          ) : (
            <LegalList>
              <li>
                <strong className="font-semibold text-[var(--foreground)]">Ownership of your configuration:</strong> You retain whatever rights you hold in the settings, quicklink definitions, custom search engines, <LegalCode>!bangs</LegalCode>, and images you upload locally. Settings are stored in browser storage, and uploaded wallpapers reside in local <LegalCode>IndexedDB</LegalCode>.
              </li>
              <li>
                <strong className="font-semibold text-[var(--foreground)]">Third-party media rights:</strong> Curated wallpapers, web gallery images, Bing Daily Wallpapers, and inspirational quotes remain subject to their respective creators&apos; and providers&apos; licenses and terms; selecting them within Atrium does not transfer ownership or grant redistribution rights.
              </li>
              <li>
                <strong className="font-semibold text-[var(--foreground)]">User responsibility:</strong> You are responsible for ensuring that custom URLs, shortcut content, and uploaded images comply with applicable laws and intellectual property rights, and for refraining from abusive, automated, or disruptive use of any hosted deployment or external service endpoints.
              </li>
            </LegalList>
          )}
        </LegalSection>

        {/* 05: Third-Party Services */}
        <LegalSection id="third-parties" number="05" title="Third-Party Services & Links">
          {isPlain ? (
            <p>
              Atrium connects straight from your browser to outside services when you use features like search, autocomplete, weather, city lookup, shortcut icons, quotes, online wallpapers, or mail links. We don&apos;t run, control, or vouch for those outside sites—their own terms and privacy policies apply, and weather forecasts or search results might sometimes be unavailable or inaccurate.
            </p>
          ) : (
            <p>
              Optional features send requests directly from your browser to independent third-party providers (including search engines, Open-Meteo, BigDataCloud, OpenStreetMap Nominatim, ZenQuotes, Google Favicon Service, Unsplash, Picsum, Bing, Bing Biturl, webmail providers, browser sync providers, and any custom URLs you configure). Atrium does not control, endorse, or guarantee the uptime, accuracy (including weather forecasts or geocoding), or content of third-party services. Your use of those services is subject to their respective terms and privacy policies.
            </p>
          )}
        </LegalSection>

        {/* 06: Open Source & Brand Rights */}
        <LegalSection id="licensing" number="06" title="Open Source Licensing, Fonts & Trademarks">
          {isPlain ? (
            <LegalList>
              <li>
                <strong className="font-semibold text-[var(--foreground)]">The code is MIT open source:</strong> You&apos;re free to read, copy, change, and share Atrium&apos;s code as long as you keep the original{" "}
                <LegalExternalLink href={`${siteConfig.links.github}/blob/main/LICENSE`}>MIT License</LegalExternalLink>{" "}
                copyright notice.
              </li>
              <li>
                <strong className="font-semibold text-[var(--foreground)]">Fonts &amp; libraries have their own licenses:</strong> The bundled fonts (Outfit and Geist Mono) use the SIL Open Font License 1.1, and other included packages/services are listed in{" "}
                <LegalExternalLink href={`${siteConfig.links.github}/blob/main/THIRD-PARTY-NOTICES.md`}>Third-Party Notices</LegalExternalLink>.
              </li>
              <li>
                <strong className="font-semibold text-[var(--foreground)]">The Atrium name &amp; logo are separate:</strong> MIT covers the code, not the Atrium name or icons. If you ship a modified version, check our{" "}
                <LegalExternalLink href={`${siteConfig.links.github}/blob/main/TRADEMARKS.md`}>Trademarks &amp; Branding Policy</LegalExternalLink>.
              </li>
            </LegalList>
          ) : (
            <p>
              Atrium&apos;s source code is licensed under the{" "}
              <LegalExternalLink href={`${siteConfig.links.github}/blob/main/LICENSE`}>MIT License</LegalExternalLink>. You may use, copy, modify, and distribute the codebase provided you preserve the copyright and permission notices. The Atrium name, logo, icons, and brand marks are <strong>not</strong> covered by the MIT License and are governed by the{" "}
              <LegalExternalLink href={`${siteConfig.links.github}/blob/main/TRADEMARKS.md`}>Trademarks &amp; Branding Policy</LegalExternalLink>. Bundled fonts (<LegalCode>Outfit</LegalCode> and <LegalCode>Geist Mono</LegalCode>) are distributed under the SIL Open Font License 1.1, and third-party libraries and external services are documented in{" "}
              <LegalExternalLink href={`${siteConfig.links.github}/blob/main/THIRD-PARTY-NOTICES.md`}>THIRD-PARTY-NOTICES.md</LegalExternalLink>.
            </p>
          )}
        </LegalSection>

        {/* 07: Warranties & Liability */}
        <LegalSection id="warranties" number="07" title="Disclaimers & Limitation of Liability">
          {isPlain ? (
            <>
              <p>
                <strong className="font-semibold text-[var(--foreground)]">Provided &ldquo;as is&rdquo;:</strong> Atrium is free, open-source software with no guarantees or warranties. We try to keep everything reliable and safe, but we can&apos;t promise it will always work without bugs, outages, or lost browser data.
              </p>
              <p>
                <strong className="font-semibold text-[var(--foreground)]">Tip:</strong> Because your data lives in your browser, use <strong>Export Backup</strong> in Settings if you don&apos;t want to lose your shortcuts and setup when switching browsers or clearing browser data.
              </p>
              <p>
                <strong className="font-semibold text-[var(--foreground)]">No financial liability:</strong> As far as the law allows, Atrium&apos;s authors and contributors aren&apos;t legally liable for any damages, lost data, or interruptions caused by using (or not being able to use) Atrium. (Where local consumer laws don&apos;t allow skipping certain guarantees, those local rights still apply.)
              </p>
            </>
          ) : (
            <>
              <p className="font-mono text-sm uppercase tracking-wider text-[var(--foreground)]/90">
                THE APPLICATION IS PROVIDED &ldquo;AS IS&rdquo; AND &ldquo;AS AVAILABLE&rdquo;, WITHOUT WARRANTY OF ANY KIND.
              </p>
              <p>
                To the maximum extent permitted by applicable law, the authors, contributors, and copyright holders of Atrium disclaim all warranties, express or implied, including merchantability, fitness for a particular purpose, title, and non-infringement. We do not warrant that Atrium will be uninterrupted, error-free, secure against local device compromise, or preserve browser-stored configuration indefinitely—use the built-in backup export to safeguard your preferences.
              </p>
              <p>
                To the maximum extent permitted by applicable law, in no event shall the authors, contributors, or copyright holders of Atrium be liable for any direct, indirect, incidental, special, exemplary, or consequential damages (including procurement of substitute goods or services, loss of use, data, or profits, or business interruption) however caused and on any theory of liability, whether in contract, strict liability, or tort (including negligence or otherwise), arising out of or in connection with the use of or inability to use this software, even if advised of the possibility of such damage. Some jurisdictions do not allow certain exclusions or limitations, so parts of this section may not apply to you.
              </p>
            </>
          )}
        </LegalSection>

        {/* 08: Updates & Contact */}
        <LegalSection id="updates-contact" number="08" title="Updates & Contact">
          {isPlain ? (
            <p>
              We may update Atrium&apos;s features and these Terms over time in the open-source repository. If you have questions, suggestions, or want to contribute, visit our{" "}
              <LegalExternalLink href={siteConfig.links.github}>GitHub Repository</LegalExternalLink> or chat with us on the{" "}
              <LegalExternalLink href={siteConfig.links.discord}>Atrium Discord</LegalExternalLink>.
            </p>
          ) : (
            <p>
              We may revise the Atrium software and these Terms from time to time; updates are published in the project repository and take effect in updated releases or hosted deployments. Questions, feedback, or contributions can be directed to our{" "}
              <LegalExternalLink href={siteConfig.links.github}>GitHub Repository</LegalExternalLink> or the{" "}
              <LegalExternalLink href={siteConfig.links.discord}>Atrium Discord</LegalExternalLink>.
            </p>
          )}
        </LegalSection>
      </LegalLayout>
    );
}
