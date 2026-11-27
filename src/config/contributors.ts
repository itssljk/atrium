export interface Contributor {
    id: string;
    name: string;
    handle: string;
    role: string;
    url: string;
}

export const contributors: readonly Contributor[] = [
    {
        id: "itssljk",
        name: "LJK",
        handle: "@itssljk",
        role: "Creator & Maintainer",
        url: "https://github.com/itssljk",
    },
    {
        id: "itssuross",
        name: "Uroš",
        handle: "@itssuross",
        role: "Core Contributor",
        url: "https://github.com/itssuross",
    },
];
