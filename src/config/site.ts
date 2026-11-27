export const siteConfig = {
    name: "Atrium",
    version: "1.5.6",
    description: "A clean, minimal, and ambient-themed dark browser start page.",
    url: "https://github.com/itssljk/atrium",
    links: {
        github: "https://github.com/itssljk/atrium",
        discord: "https://discord.gg/Kfn4V2nF3N",
    },
    mainNav: [
        {
            title: "Home",
            href: "/",
        },
        {
            title: "Settings",
            href: "/settings",
        },
    ],
};
export type SiteConfig = typeof siteConfig;
