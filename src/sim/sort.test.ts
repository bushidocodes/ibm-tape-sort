import { describe, expect, it } from "vitest";
import { cascadeCounts, polyphaseCounts, sum } from "./distribute";
import { isSorted, makePayroll, sameMultiset } from "./payroll";
import { compareAll, simulate } from "./sort";
import type { AlgorithmId } from "./types";

describe("distributions", () => {
  it("builds Fibonacci polyphase totals", () => {
    const totals = [1, 2, 3, 5, 8, 13].map((n) => sum(polyphaseCounts(n, 3)));
    expect(totals).toEqual([1, 2, 3, 5, 8, 13]);
    expect(polyphaseCounts(4, 3)).toEqual([3, 2]);
    const four = [1, 3, 5, 9, 17, 31].map((n) => sum(polyphaseCounts(n, 4)));
    expect(four).toEqual([1, 3, 5, 9, 17, 31]);
  });

  it("builds cascade totals", () => {
    expect(sum(cascadeCounts(1, 6))).toBe(1);
    expect(sum(cascadeCounts(5, 6))).toBe(5);
    expect(sum(cascadeCounts(15, 6))).toBe(15);
    expect(sum(cascadeCounts(16, 6))).toBe(55);
    expect(cascadeCounts(3, 3)).toEqual(polyphaseCounts(3, 3));
  });
});

describe("tape merge sorts", () => {
  const algorithms: AlgorithmId[] = ["balanced", "polyphase", "cascade"];

  it.each(algorithms)("sorts a 36-record payroll on 6 drives (%s)", (algorithm) => {
    const records = makePayroll(36, 729);
    const result = simulate({
      algorithm,
      modelId: "729-iv",
      drives: 6,
      records,
      memory: 6,
    });
    expect(sameMultiset(result.sorted, records)).toBe(true);
    expect(isSorted(result.sorted)).toBe(true);
    expect(result.stats.machineSeconds).toBeGreaterThan(0);
    expect(result.stats.readCount).toBeGreaterThan(0);
    expect(result.stats.writeCount).toBeGreaterThan(0);
  });

  it("sorts odd sizes, 3 and 5 drives, and both densities", () => {
    const cases = [
      { algorithm: "balanced" as const, drives: 3, n: 13, memory: 4, modelId: "727" as const },
      { algorithm: "balanced" as const, drives: 5, n: 20, memory: 4, modelId: "726" as const },
      { algorithm: "polyphase" as const, drives: 3, n: 17, memory: 3, modelId: "729-ii" as const },
      { algorithm: "polyphase" as const, drives: 4, n: 31, memory: 4, modelId: "729-iv" as const },
      { algorithm: "cascade" as const, drives: 4, n: 14, memory: 3, modelId: "727" as const },
      { algorithm: "cascade" as const, drives: 6, n: 22, memory: 5, modelId: "729-iv" as const },
    ];
    for (const item of cases) {
      const records = makePayroll(item.n, 705);
      const result = simulate({ ...item, records });
      expect(sameMultiset(result.sorted, records), item.algorithm).toBe(true);
      expect(isSorted(result.sorted), `${item.algorithm} ${item.drives}`).toBe(true);
    }
  });

  it("keeps duplicate keys", () => {
    const records = makePayroll(12, 1).map((record, i) => ({ ...record, emp: 100 + (i % 4) }));
    for (const algorithm of algorithms) {
      const result = simulate({
        algorithm,
        modelId: "727",
        drives: 4,
        records,
        memory: 3,
      });
      expect(sameMultiset(result.sorted, records)).toBe(true);
      expect(isSorted(result.sorted)).toBe(true);
    }
  });

  it("does not overlap motion on one drive", () => {
    const result = simulate({
      algorithm: "balanced",
      modelId: "729-iv",
      drives: 6,
      records: makePayroll(24, 3),
      memory: 4,
    });
    for (let drive = 0; drive < 6; drive++) {
      const mine = result.events.filter((event) => event.drive === drive);
      for (let i = 1; i < mine.length; i++) {
        expect(mine[i].start).toBeGreaterThanOrEqual(mine[i - 1].start + mine[i - 1].duration - 1e-9);
      }
    }
  });

  it("overlaps a merge read with its write", () => {
    const result = simulate({
      algorithm: "balanced",
      modelId: "729-iv",
      drives: 4,
      records: makePayroll(16, 8),
      memory: 4,
    });
    const writes = result.events.filter((event) => event.kind === "write" && event.phase > 0);
    expect(writes.length).toBeGreaterThan(0);
    const paired = writes.some((write) =>
      result.events.some(
        (event) =>
          event.kind === "read" &&
          event.start === write.start &&
          event.record?.emp === write.record?.emp &&
          event.drive !== write.drive,
      ),
    );
    expect(paired).toBe(true);
  });

  it("leaves a spare drive on a 5-drive balanced sort", () => {
    const result = simulate({
      algorithm: "balanced",
      modelId: "729-iv",
      drives: 5,
      records: makePayroll(16, 5),
      memory: 4,
    });
    expect(result.spare).toEqual([4]);
    expect(result.events.some((event) => event.drive === 4)).toBe(false);
  });

  it("pads polyphase with dummy runs", () => {
    const result = simulate({
      algorithm: "polyphase",
      modelId: "727",
      drives: 3,
      records: makePayroll(4, 4),
      memory: 1,
    });
    expect(result.stats.initialRuns).toBe(4);
    expect(result.stats.dummyRuns).toBe(1);
    expect(isSorted(result.sorted)).toBe(true);
  });

  it("compares three algorithms on one file", () => {
    const compared = compareAll({
      modelId: "729-iv",
      drives: 6,
      records: makePayroll(36, 11),
      memory: 6,
    });
    for (const algorithm of algorithms) {
      expect(isSorted(compared[algorithm].sorted)).toBe(true);
      expect(compared[algorithm].stats.machineSeconds).toBeGreaterThan(0);
    }
  });
});
