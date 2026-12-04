import { describe, expect, it } from "vitest";
import { getModel } from "./models";
import {
  CARD_IMAGE_CHARS,
  characterRate,
  fileReelInches,
  gapFraction,
  machineReelInches,
  packRadiusInches,
  recordInches,
  recordSeconds,
  reelRpm,
  rewindSeconds,
} from "./physics";

describe("tape physics", () => {
  it("matches published character rates", () => {
    expect(characterRate(getModel("726"))).toBe(7500);
    expect(characterRate(getModel("727"))).toBe(15000);
    expect(characterRate(getModel("729-iv"))).toBeCloseTo(62550, 5);
    expect(characterRate(getModel("729-ii"))).toBeCloseTo(41700, 5);
  });

  it("puts an 80-character card image inside a longer gap", () => {
    for (const id of ["726", "727", "729-ii", "729-iv"] as const) {
      const model = getModel(id);
      expect(CARD_IMAGE_CHARS / model.densityCpi).toBeLessThan(model.irgInches);
      expect(gapFraction(CARD_IMAGE_CHARS, model)).toBeGreaterThan(0.5);
    }
  });

  it("times a 729 IV record from density, gap, and speed", () => {
    const model = getModel("729-iv");
    const inches = 80 / 556 + 0.75;
    expect(recordInches(80, model)).toBeCloseTo(inches, 10);
    expect(recordSeconds(80, model)).toBeCloseTo(inches / 112.5, 10);
  });

  it("rewinds a 729 IV full reel in 0.9 minutes", () => {
    const model = getModel("729-iv");
    expect(rewindSeconds(2400 * 12, model)).toBeCloseTo(0.9 * 60, 6);
  });

  it("rewinds a 729 II full reel in 1.2 minutes", () => {
    const model = getModel("729-ii");
    expect(rewindSeconds(2400 * 12, model)).toBeCloseTo(1.2 * 60, 6);
  });

  it("spins a smaller pack faster at the same tape speed", () => {
    const full = reelRpm(112.5, 2400 * 12);
    const leader = reelRpm(112.5, 40 * 12);
    expect(leader).toBeGreaterThan(full);
    expect(packRadiusInches(2400 * 12)).toBeGreaterThan(packRadiusInches(40 * 12));
    expect(packRadiusInches(2400 * 12)).toBeLessThan(5.25);
  });

  it("moves tape from the file reel onto the machine reel", () => {
    expect(fileReelInches(0, 2400)).toBe(2400 * 12);
    expect(fileReelInches(100, 2400)).toBe(2400 * 12 - 100);
    expect(machineReelInches(0)).toBeLessThan(machineReelInches(100));
  });
});
