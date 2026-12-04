import type { DriveModel } from "./types";

/** From the 729 CE manual, total tape thickness 0.0022 inch. */
export const TAPE_THICKNESS_IN = 0.0022;

/** 10.5 inch flange diameter, from the 727 manual and later 729 descriptions. */
export const FLANGE_DIAMETER_IN = 10.5;
export const FLANGE_RADIUS_IN = FLANGE_DIAMETER_IN / 2;

/**
 * Display assumption, not a figure from the manuals consulted.
 * Chosen so 2,400 ft of 0.0022 in tape winds inside a 10.5 in flange.
 */
export const HUB_RADIUS_IN = 2.25;

/** Short wrap so the machine reel is not drawn as a bare hub. Display assumption. */
export const MACHINE_LEADER_IN = 40 * 12;

export const CARD_IMAGE_CHARS = 80;

export function recordInches(chars: number, model: DriveModel): number {
  return chars / model.densityCpi + model.irgInches;
}

export function recordSeconds(chars: number, model: DriveModel): number {
  return recordInches(chars, model) / model.speedIps;
}

export function dataInches(chars: number, model: DriveModel): number {
  return chars / model.densityCpi;
}

export function gapFraction(chars: number, model: DriveModel): number {
  const total = recordInches(chars, model);
  return model.irgInches / total;
}

export function characterRate(model: DriveModel): number {
  return model.densityCpi * model.speedIps;
}

export function rewindSeconds(inches: number, model: DriveModel): number {
  if (inches <= 0) return 0;
  return inches / model.rewindIps;
}

/** Outer radius of the tape pack, inches. */
export function packRadiusInches(tapeInches: number): number {
  const length = Math.max(0, tapeInches);
  const area = length * TAPE_THICKNESS_IN;
  const radius = Math.sqrt(HUB_RADIUS_IN * HUB_RADIUS_IN + area / Math.PI);
  return Math.min(radius, FLANGE_RADIUS_IN - 0.12);
}

/** Reel revolutions per minute at a given linear tape speed. */
export function reelRpm(speedIps: number, tapeInches: number): number {
  const radius = packRadiusInches(tapeInches);
  const circumference = 2 * Math.PI * radius;
  return (Math.abs(speedIps) / circumference) * 60;
}

export function fileReelInches(positionInches: number, reelFeet: number): number {
  return Math.max(0, reelFeet * 12 - positionInches);
}

export function machineReelInches(positionInches: number): number {
  return MACHINE_LEADER_IN + Math.max(0, positionInches);
}
