import type { DriveModel, ModelId } from "./types";

/**
 * Figures and where they come from are written up in docs/HISTORY.md.
 * Rewind rates for the 729 are averages: 2,400 ft in the published rewind time.
 */
const REEL_729_FT = 2400;
const REWIND_729_II = (REEL_729_FT * 12) / (1.2 * 60);
const REWIND_729_IV = (REEL_729_FT * 12) / (0.9 * 60);

export const MODELS: Record<ModelId, DriveModel> = {
  "726": {
    id: "726",
    name: "IBM 726",
    yearLabel: "1952",
    speedIps: 75,
    densityCpi: 100,
    irgInches: 1,
    gapLeadInches: 0.5,
    gapTailInches: 0.5,
    startMs: 10,
    stopMs: 10,
    rewindIps: 75,
    reelFeet: 1200,
    tracks: 7,
    highDensity: false,
  },
  "727": {
    id: "727",
    name: "IBM 727",
    yearLabel: "1953",
    speedIps: 75,
    densityCpi: 200,
    irgInches: 0.75,
    gapLeadInches: 0.5,
    gapTailInches: 0.25,
    startMs: 5,
    stopMs: 5,
    rewindIps: 500,
    reelFeet: 2400,
    tracks: 7,
    highDensity: false,
  },
  "729-ii": {
    id: "729-ii",
    name: "IBM 729 II",
    yearLabel: "1957",
    speedIps: 75,
    densityCpi: 556,
    irgInches: 0.75,
    gapLeadInches: 0.5,
    gapTailInches: 0.25,
    startMs: 5,
    stopMs: 5,
    rewindIps: REWIND_729_II,
    reelFeet: 2400,
    tracks: 7,
    highDensity: true,
  },
  "729-iv": {
    id: "729-iv",
    name: "IBM 729 IV",
    yearLabel: "1957",
    speedIps: 112.5,
    densityCpi: 556,
    irgInches: 0.75,
    gapLeadInches: 0.5,
    gapTailInches: 0.25,
    startMs: 5,
    stopMs: 5,
    rewindIps: REWIND_729_IV,
    reelFeet: 2400,
    tracks: 7,
    highDensity: true,
  },
};

export const MODEL_LIST: DriveModel[] = [
  MODELS["729-iv"],
  MODELS["729-ii"],
  MODELS["727"],
  MODELS["726"],
];

export function getModel(id: ModelId): DriveModel {
  return MODELS[id];
}
