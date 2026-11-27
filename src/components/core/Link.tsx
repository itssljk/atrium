import React from "react";
export interface LinkProps extends React.AnchorHTMLAttributes<HTMLAnchorElement> {
    href: string;
}
function resolveHref(href: string): string {
    if (href.startsWith("http://") || href.startsWith("https://") || href.startsWith("mailto:") || href.startsWith("#")) {
        return href;
    }
    const suffixMatch = href.match(/([?#].*)$/);
    const suffix = suffixMatch ? suffixMatch[1] : "";
    const pathPart = suffix ? href.slice(0, -suffix.length) : href;
    const clean = pathPart.replace(/^\/+/, "");
    if (!clean || clean === "index" || clean === "index.html") {
        return `./index.html${suffix}`;
    }
    if (clean === "settings" || clean === "settings.html") {
        return `./settings.html${suffix}`;
    }
    if (clean === "privacy" || clean === "privacy.html") {
        return `./privacy.html${suffix}`;
    }
    if (clean === "tos" || clean === "tos.html") {
        return `./tos.html${suffix}`;
    }
    if (clean === "trademarks" || clean === "trademarks.html") {
        return `./trademarks.html${suffix}`;
    }
    return clean.endsWith(".html") ? `./${clean}${suffix}` : `./${clean}.html${suffix}`;
}
export const Link: React.FC<LinkProps> = ({ href, children, ...props }) => {
    const targetHref = resolveHref(href);
    return (<a href={targetHref} {...props}>
      {children}
    </a>);
};
export default Link;
