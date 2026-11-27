import { act } from "react";
import { createRoot, type Root } from "react-dom/client";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { SettingsSlider } from "./primitives";

function PointerEventOf(type: string) {
    return new Event(type, { bubbles: true, cancelable: true });
}

describe("SettingsSlider", () => {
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
        vi.restoreAllMocks();
        vi.unstubAllGlobals();
        vi.useRealTimers();
    });

    function renderSlider(props: Partial<Parameters<typeof SettingsSlider>[0]> = {}) {
        act(() => root.render(
          <SettingsSlider
            label="Blur Intensity"
            value={0}
            displayValue="0px"
            min={0}
            max={20}
            onChange={() => { }}
            {...props}
          />
        ));
        return container.querySelector<HTMLInputElement>("input[type=range]")!;
    }

    it("reports drag and keyboard holds so surfaces can suspend transitions", async () => {
        const onAdjustingChange = vi.fn();
        const input = renderSlider({ onAdjustingChange });

        await act(async () => input.dispatchEvent(PointerEventOf("pointerdown")));
        expect(onAdjustingChange).toHaveBeenLastCalledWith(true);

        await act(async () => window.dispatchEvent(PointerEventOf("pointerup")));
        expect(onAdjustingChange).toHaveBeenLastCalledWith(false);

        await act(async () => input.dispatchEvent(new KeyboardEvent("keydown", { key: "ArrowRight", bubbles: true })));
        expect(onAdjustingChange).toHaveBeenLastCalledWith(true);

        await act(async () => input.dispatchEvent(new KeyboardEvent("keyup", { key: "ArrowRight", bubbles: true })));
        expect(onAdjustingChange).toHaveBeenLastCalledWith(false);
    });

    it("coalesces live updates and commits the latest value on release", async () => {
        vi.useFakeTimers();
        const onChange = vi.fn();
        const input = renderSlider({ onChange, throttleMs: 50 });
        const setValue = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value")!.set!;

        await act(async () => input.dispatchEvent(PointerEventOf("pointerdown")));
        await act(async () => {
            for (const value of [2, 4, 6]) {
                setValue.call(input, String(value));
                input.dispatchEvent(new Event("input", { bubbles: true }));
            }
        });
        expect(onChange).not.toHaveBeenCalled();

        await act(async () => { vi.advanceTimersByTime(50); });
        expect(onChange).toHaveBeenLastCalledWith(6);

        await act(async () => {
            setValue.call(input, "9");
            input.dispatchEvent(new Event("input", { bubbles: true }));
        });
        await act(async () => window.dispatchEvent(PointerEventOf("pointerup")));
        expect(onChange).toHaveBeenLastCalledWith(9);
    });
});
