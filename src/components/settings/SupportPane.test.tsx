import { act } from "react";
import { createRoot, type Root } from "react-dom/client";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import SupportPane from "./SupportPane";
import { contributors } from "@/config/contributors";

describe("SupportPane contributor credits", () => {
    let container: HTMLDivElement;
    let root: Root;

    beforeEach(() => {
        vi.stubGlobal("IS_REACT_ACT_ENVIRONMENT", true);
        container = document.createElement("div");
        document.body.appendChild(container);
        root = createRoot(container);
    });

    afterEach(() => {
        act(() => root.unmount());
        container.remove();
        vi.unstubAllGlobals();
    });

    it("renders human contributor credits with safe external GitHub links", async () => {
        await act(async () => {
            root.render(<SupportPane onNavigate={() => {}} />);
        });

        const section = container.querySelector('[data-anchor="contributors"]')!;
        expect(section).not.toBeNull();
        expect(section.textContent).toContain("Contributors");

        for (const contributor of contributors) {
            expect(section.textContent).toContain(contributor.name);
            expect(section.textContent).toContain(contributor.handle);
            expect(section.textContent).toContain(contributor.role);
            const link = section.querySelector<HTMLAnchorElement>(`a[href="${contributor.url}"]`);
            expect(link).not.toBeNull();
            expect(link?.getAttribute("target")).toBe("_blank");
            expect(link?.getAttribute("rel")).toBe("noopener noreferrer");
        }

        expect(section.textContent).not.toMatch(/deepai/i);
    });
});
