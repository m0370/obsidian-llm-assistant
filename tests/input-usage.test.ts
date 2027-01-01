import { describe, expect, it } from "vitest";
import { inputUsage } from "../src/utils/TokenCounter";

describe("inputUsage", () => {
	it("adds the draft to the cached context and warns only above 80%", () => {
		expect(inputUsage("日本語", 78, 100)).toEqual({ used: 80, limit: 100, level: "normal" });
		expect(inputUsage("日本語a", 78, 100).level).toBe("warning");
	});

	it("keeps the estimate visible above the window without limiting input", () => {
		expect(inputUsage("abcd", 100, 100)).toEqual({ used: 101, limit: 100, level: "over" });
		expect(inputUsage("", 100, 100).level).toBe("warning");
		expect(inputUsage("", 0, 100).level).toBe("normal");
	});

	it.each([undefined, 0, -1, NaN, Infinity])("does not assume a window for %s", (limit) => {
		expect(inputUsage("hello", 10, limit)).toEqual({ used: 12, limit: undefined, level: "normal" });
	});
});
