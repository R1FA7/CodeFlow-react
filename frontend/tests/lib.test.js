import { expect, test } from "vitest";
import { balloonIndex } from "../src/lib/balloons";
import { formatCountdown, formatDuration, plural } from "../src/lib/format";
import { normalizeLanguage } from "../src/lib/languages";
import { pairCases, splitCases } from "../src/lib/tests";
import { isPending, verdictOf } from "../src/lib/verdict";

test("verdicts are read from the judge's words, old rows included", () => {
  expect(verdictOf({ message: "Accepted" })).toEqual({ tone: "good", label: "Accepted" });
  expect(verdictOf({ message: "Wrong answer on test case 12" })).toEqual({ tone: "bad", label: "Wrong answer", test: 12 });
  expect(verdictOf({ message: "Compilation Error" }).tone).toBe("plain");
  expect(verdictOf({ message: "In queue", status: "queued" }).tone).toBe("wait");
  expect(isPending({ status: "running" })).toBe(true);
  expect(isPending({ message: "Accepted" })).toBe(false);
});

test("test files split on blank lines, from Windows too", () => {
  expect(splitCases("1 2\r\n3\r\n\r\n4 5\r\n\r\n\r\n6\r\n")).toEqual(["1 2\n3", "4 5", "6"]);
  expect(splitCases("  indented\n\nnext")).toEqual(["  indented", "next"]);
  expect(pairCases(["a", "b"], ["1", "2"])).toEqual([{ input: "a", output: "1" }, { input: "b", output: "2" }]);
});

test("times read naturally", () => {
  expect(formatDuration(150 * 60_000)).toBe("2 h 30 min");
  expect(formatDuration(120 * 60_000)).toBe("2 h");
  expect(formatDuration(45 * 60_000)).toBe("45 min");
  expect(formatCountdown(3_849_000)).toBe("1:04:09");
  expect(formatCountdown(-5)).toBe("0:00:00");
  expect(formatCountdown(49 * 3_600_000)).toBe("2 days 1 h");
  expect(plural(1, "person", "people")).toBe("1 person");
});

test("balloon colours repeat after H and survive odd letters", () => {
  expect(balloonIndex("A")).toBe(balloonIndex("I"));
  expect(balloonIndex("?")).toBeGreaterThanOrEqual(0);
  expect(balloonIndex("")).toBe(0);
});

test("snippets saved with older language names still open", () => {
  expect(["javascript", "python", "cpp"].map(normalizeLanguage)).toEqual(["js", "py", "cpp"]);
});
