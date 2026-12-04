import { CARD_IMAGE_CHARS, recordInches, recordSeconds } from "./physics";
import type { DriveModel, LogicEvent, MotionEvent, PayrollRecord, PhaseMark } from "./types";

export class Scheduler {
  readonly events: MotionEvent[] = [];
  readonly logic: LogicEvent[] = [];
  readonly phases: PhaseMark[] = [];
  readonly cursor: number[];
  readonly pos: number[];
  private open: { name: string; caption: string; start: number } | null = null;
  phaseIndex = -1;
  readCount = 0;
  writeCount = 0;
  motionSeconds = 0;
  rewindSeconds = 0;
  inchesMoved = 0;

  constructor(
    readonly model: DriveModel,
    drives: number,
  ) {
    this.cursor = Array(drives).fill(0);
    this.pos = Array(drives).fill(0);
  }

  now(): number {
    return this.cursor.reduce((max, value) => Math.max(max, value), 0);
  }

  begin(name: string, caption: string): void {
    this.close();
    this.phaseIndex = this.phases.length;
    this.open = { name, caption, start: this.now() };
  }

  close(): void {
    if (!this.open) return;
    this.phases.push({
      name: this.open.name,
      caption: this.open.caption,
      start: this.open.start,
      end: Math.max(this.now(), this.open.start),
    });
    this.open = null;
  }

  finish(): void {
    this.close();
  }

  /** A read or write that occupies only this drive. Returns the start time. */
  solo(
    drive: number,
    kind: "read" | "write",
    record: PayrollRecord,
    runId: number,
  ): number {
    const start = this.cursor[drive];
    this.emitMove(drive, kind, start, record, runId);
    return start;
  }

  /** Read-while-write: every listed move shares one start time. */
  parallel(
    moves: { drive: number; kind: "read" | "write"; record: PayrollRecord; runId: number }[],
  ): number {
    if (moves.length === 0) return this.now();
    const start = Math.max(...moves.map((move) => this.cursor[move.drive]));
    for (const move of moves) {
      this.emitMove(move.drive, move.kind, start, move.record, move.runId);
    }
    return start;
  }

  rewind(drive: number): number {
    const distance = this.pos[drive];
    if (distance <= 1e-6) {
      this.pos[drive] = 0;
      return 0;
    }
    const duration = distance / this.model.rewindIps;
    const start = this.cursor[drive];
    this.events.push({
      drive,
      kind: "rewind",
      start,
      duration,
      inches: distance,
      fromInches: distance,
      toInches: 0,
      runId: -1,
      phase: this.phaseIndex,
    });
    this.cursor[drive] = start + duration;
    this.pos[drive] = 0;
    this.rewindSeconds += duration;
    this.inchesMoved += distance;
    return duration;
  }

  mark(
    time: number,
    drive: number,
    op: LogicEvent["op"],
    runId: number,
    emp: number,
    dummy = false,
  ): void {
    this.logic.push({ time, drive, op, runId, emp, dummy });
  }

  private emitMove(
    drive: number,
    kind: "read" | "write",
    start: number,
    record: PayrollRecord,
    runId: number,
  ): void {
    const inches = recordInches(CARD_IMAGE_CHARS, this.model);
    const duration = recordSeconds(CARD_IMAGE_CHARS, this.model);
    const from = this.pos[drive];
    const to = from + inches;
    this.events.push({
      drive,
      kind,
      start,
      duration,
      inches,
      fromInches: from,
      toInches: to,
      record,
      runId,
      phase: this.phaseIndex,
    });
    this.cursor[drive] = start + duration;
    this.pos[drive] = to;
    this.motionSeconds += duration;
    this.inchesMoved += inches;
    if (kind === "read") this.readCount += 1;
    else this.writeCount += 1;
  }
}
