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
    { id: "protected", number: "02", title: "What’s Protected" },
    { id: "allowed", number: "03", title: "Allowed Without Asking" },
    { id: "permission", number: "04", title: "Needs Written Permission" },
    { id: "rebrand", number: "05", title: "Renaming Your Fork" },
    { id: "contact", number: "06", title: "Requests & Contact" },
];

export default function TrademarksPage() {
    const [mode, setMode] = useReadingMode("full");
    const isPlain = mode === "plain";

    return (
      <LegalLayout
        activePage="trademarks"
        title="Trademarks & Branding"
        subtitle={
          isPlain
            ? "Our code is open source so you can learn from it and fork it—here is how to handle the Atrium name and logo."
            : "How the Atrium name, logo, icons, and brand assets may and may not be used."
        }
        lastUpdated="November 22, 2026"
        mode={mode}
        onModeChange={setMode}
        toc={TOC}
      >
        {/* 01: At a Glance */}
        <LegalSection id="overview" number="01" title="At a Glance">
          <LegalCallout title={isPlain ? "The short version" : "Code is MIT; the Brand is Not"}>
            {isPlain ? (
              <p>
                You&apos;re totally free to fork Atrium&apos;s code, tweak it, and share your own version under the MIT License. Just give your modified version its own name and icon so people know what came from Atrium and what came from you.
              </p>
            ) : (
              <p>
                The{" "}
                <LegalExternalLink href={`${siteConfig.links.github}/blob/main/LICENSE`}>MIT License</LegalExternalLink>{" "}
                covers the Atrium codebase, not the project&apos;s name, logo, icons, or brand identity. The repository&apos;s{" "}
                <LegalExternalLink href={`${siteConfig.links.github}/blob/main/TRADEMARKS.md`}>TRADEMARKS.md</LegalExternalLink>{" "}
                is the canonical reference for branding guidance.
              </p>
            )}
          </LegalCallout>
        </LegalSection>

        {/* 02: What's Protected */}
        <LegalSection id="protected" number="02" title="What’s Protected">
          {isPlain ? (
            <p>
              The protected &ldquo;Marks&rdquo; are the <strong>Atrium</strong> name (when used for a browser start page, new-tab app, or extension), along with Atrium&apos;s logo, app icons, and visual branding graphics. This policy is about permission from the Atrium project—it doesn&apos;t claim ownership over the word &ldquo;Atrium&rdquo; in unrelated industries.
            </p>
          ) : (
            <p>
              The project treats the <strong>&ldquo;Atrium&rdquo;</strong> name as used for this browser start page and extension, the project logo, icons (<LegalCode>public/icon-*.png</LegalCode>, <LegalCode>public/favicon.*</LegalCode>), and associated brand graphics and design marks (collectively, the &ldquo;Marks&rdquo;) as branding separate from the MIT code license. This policy governs project permission and does not determine legal ownership of any particular mark; confirm rights with the relevant rights holder where needed.
            </p>
          )}
        </LegalSection>

        {/* 03: Allowed Without Asking */}
        <LegalSection id="allowed" number="03" title="Allowed Without Asking">
          {isPlain ? (
            <LegalList>
              <li>
                <strong className="font-semibold text-[var(--foreground)]">Giving credit:</strong> Saying your app is a &ldquo;fork of Atrium&rdquo; or &ldquo;based on Atrium&rdquo;, as long as it&apos;s true and doesn&apos;t make it look official.
              </li>
              <li>
                <strong className="font-semibold text-[var(--foreground)]">Sharing an unchanged copy:</strong> Passing along the exact, unmodified Atrium release with the original MIT copyright notice left intact.
              </li>
              <li>
                <strong className="font-semibold text-[var(--foreground)]">Talking or writing about Atrium:</strong> Mentioning and linking to Atrium in blog posts, YouTube videos, reviews, or comparisons.
              </li>
              <li>
                <strong className="font-semibold text-[var(--foreground)]">Private personal builds:</strong> Editing and running your own copy privately for yourself.
              </li>
            </LegalList>
          ) : (
            <LegalList>
              <li>
                <strong className="font-semibold text-[var(--foreground)]">Truthful attribution:</strong> Referring to Atrium by name to identify the origin of the software (e.g., &ldquo;fork of Atrium&rdquo;, &ldquo;based on Atrium&rdquo;), provided the reference is accurate and does not imply official endorsement.
              </li>
              <li>
                <strong className="font-semibold text-[var(--foreground)]">Verbatim redistributions with credit:</strong> Redistributing unmodified copies under the MIT License while preserving its required copyright and permission notices. Retaining the project&apos;s name and branding on an unmodified copy is optional and does not grant broader rights to the Marks.
              </li>
              <li>
                <strong className="font-semibold text-[var(--foreground)]">Nominative &amp; editorial use:</strong> Describing, reviewing, comparing, or linking to Atrium in articles, documentation, or commentary.
              </li>
              <li>
                <strong className="font-semibold text-[var(--foreground)]">Personal builds:</strong> Compiling and running modified copies privately for your own personal use.
              </li>
            </LegalList>
          )}
        </LegalSection>

        {/* 04: Requires Written Permission */}
        <LegalSection id="permission" number="04" title="Requires Written Permission">
          {isPlain ? (
            <LegalList>
              <li>
                Publishing a <strong className="font-semibold text-[var(--foreground)]">modified version</strong> (on the web, GitHub Releases, or an extension store) using the &ldquo;Atrium&rdquo; name or Atrium&apos;s icons/logo.
              </li>
              <li>
                Putting &ldquo;Atrium&rdquo; inside your own product name, website domain, or extension store listing (like &ldquo;Atrium Pro&rdquo; or &ldquo;Atrium Launcher&rdquo;).
              </li>
              <li>
                Using the name or logo in a way that suggests your project is officially endorsed, sponsored, or built by the Atrium maintainers.
              </li>
            </LegalList>
          ) : (
            <LegalList>
              <li>
                Distributing a <strong className="font-semibold text-[var(--foreground)]">modified version</strong> publicly (as a hosted site, release package, or browser extension) under the &ldquo;Atrium&rdquo; name, or with Atrium&apos;s logo or icons, in a way that could confuse users about its origin.
              </li>
              <li>
                Using the Marks as part of your own product, domain, store listing, package, or extension name (e.g., &ldquo;Atrium Pro&rdquo;, &ldquo;Atrium Launcher&rdquo;, &ldquo;Atrium Plus&rdquo;).
              </li>
              <li>
                Using the Marks in any manner that implies official endorsement, sponsorship, or affiliation with the project.
              </li>
            </LegalList>
          )}
        </LegalSection>

        {/* 05: Renaming Your Fork */}
        <LegalSection id="rebrand" number="05" title="Renaming Your Fork">
          {isPlain ? (
            <>
              <p>
                If you publish your own customized version of Atrium, here is a quick checklist to rebrand it cleanly:
              </p>
              <LegalList>
                <li>Pick your own name in <LegalCode>src/config/site.ts</LegalCode>, <LegalCode>package.json</LegalCode>, <LegalCode>public/manifest.json</LegalCode>, and the HTML page titles.</li>
                <li>Swap out the icon files (<LegalCode>public/icon-*.png</LegalCode>, <LegalCode>public/favicon.*</LegalCode>) and set your own Firefox add-on ID in <LegalCode>public/manifest.json</LegalCode>.</li>
                <li>Keep the original MIT <LegalCode>LICENSE</LegalCode> and <LegalCode>THIRD-PARTY-NOTICES.md</LegalCode> credit files intact.</li>
                <li>Don&apos;t reuse the bundled font names (<LegalCode>Outfit</LegalCode>, <LegalCode>Geist Mono</LegalCode>) as your own font name if you modify the font files—they follow the SIL Open Font License 1.1.</li>
              </LegalList>
            </>
          ) : (
            <>
              <p>
                When distributing a modified version, rebrand the application and remove or replace the project&apos;s Marks:
              </p>
              <LegalList>
                <li>Update the product name in <LegalCode>src/config/site.ts</LegalCode>, <LegalCode>package.json</LegalCode>, <LegalCode>public/manifest.json</LegalCode>, and HTML <LegalCode>&lt;title&gt;</LegalCode> tags.</li>
                <li>Replace the logo and icon assets (<LegalCode>public/icon-*.png</LegalCode>, <LegalCode>public/favicon.*</LegalCode>) and assign a distinct <LegalCode>browser_specific_settings.gecko.id</LegalCode> in <LegalCode>public/manifest.json</LegalCode>.</li>
                <li>Preserve the original MIT copyright notice in <LegalCode>LICENSE</LegalCode> and third-party attributions in <LegalCode>THIRD-PARTY-NOTICES.md</LegalCode>.</li>
                <li>Respect the reserved font names of bundled fonts (<LegalCode>Outfit</LegalCode>, <LegalCode>Geist Mono</LegalCode>) under the SIL Open Font License 1.1 (see <LegalCode>public/fonts/*-OFL.txt</LegalCode>).</li>
              </LegalList>
            </>
          )}
        </LegalSection>

        {/* 06: Requests & Contact */}
        <LegalSection id="contact" number="06" title="Requests & Contact">
          {isPlain ? (
            <p>
              Not sure if your project&apos;s use is okay, or want to ask for written permission? Open a discussion on our{" "}
              <LegalExternalLink href={siteConfig.links.github}>GitHub Repository</LegalExternalLink> or message the maintainers on the{" "}
              <LegalExternalLink href={siteConfig.links.discord}>Atrium Discord</LegalExternalLink>.
            </p>
          ) : (
            <p>
              For trademark questions, permission requests, or reporting confusing use of the Marks, please open a discussion in our{" "}
              <LegalExternalLink href={siteConfig.links.github}>GitHub Repository</LegalExternalLink> or contact the maintainers on the{" "}
              <LegalExternalLink href={siteConfig.links.discord}>Atrium Discord</LegalExternalLink>.
            </p>
          )}
        </LegalSection>
      </LegalLayout>
    );
}
