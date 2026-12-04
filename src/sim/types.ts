export type AlgorithmId = "balanced" | "polyphase" | "cascade";
export type ModelId = "726" | "727" | "729-ii" | "729-iv";

export interface PayrollRecord {
  emp: number;
  name: string;
  dept: string;
  /** Hours in tenths, stored as a number of hours. */
  hours: number;
  rateCents: number;
}

export interface DriveModel {
  id: ModelId;
  name: string;
  yearLabel: string;
  speedIps: number;
  /** Recording density in characters (or 726 copy groups) per inch. */
  densityCpi: number;
  irgInches: number;
  /** Portion of the gap spent getting up to speed, before the record. */
  gapLeadInches: number;
  /** Portion of the gap spent stopping, after the record. */
  gapTailInches: number;
  startMs: number;
  stopMs: number;
  /** Average high-speed rewind, inches per second. 726 rewinds at read speed. */
  rewindIps: number;
  reelFeet: number;
  tracks: number;
  highDensity: boolean;
}

export interface Run {
  id: number;
  records: PayrollRecord[];
  dummy: boolean;
}

export interface MotionEvent {
  drive: number;
  kind: "read" | "write" | "rewind";
  start: number;
  duration: number;
  /** Tape distance traveled, inches, always positive. */
  inches: number;
  fromInches: number;
  toInches: number;
  record?: PayrollRecord;
  runId: number;
  phase: number;
}

export interface LogicEvent {
  /** Applied when machine time reaches this instant. */
  time: number;
  drive: number;
  op: "write" | "read" | "input-read" | "dummy-add" | "dummy-drop";
  runId: number;
  emp: number;
  dummy: boolean;
}

export interface PhaseMark {
  name: string;
  caption: string;
  start: number;
  end: number;
}

export interface SortStats {
  algorithm: AlgorithmId;
  modelId: ModelId;
  drives: number;
  records: number;
  memory: number;
  initialRuns: number;
  dummyRuns: number;
  spareDrives: number;
  machineSeconds: number;
  motionSeconds: number;
  rewindSeconds: number;
  readCount: number;
  writeCount: number;
  inches: number;
  /** Merge passes after the initial distribution. */
  passes: number;
  /** Data portion of a single record, seconds. */
  dataSeconds: number;
  /** Inter-record gap portion of a single record, seconds. */
  gapSeconds: number;
  /** Share of one record's tape time spent in the gap. */
  gapFraction: number;
}

export interface SortResult {
  events: MotionEvent[];
  logic: LogicEvent[];
  phases: PhaseMark[];
  stats: SortStats;
  sorted: PayrollRecord[];
  /** Which drives did not take part. */
  spare: number[];
}
