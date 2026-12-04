import { cascadeCounts, polyphaseCounts } from "./distribute";
import { getModel } from "./models";
import { CARD_IMAGE_CHARS, gapFraction, recordSeconds } from "./physics";
import { compareRecords } from "./payroll";
import { Scheduler } from "./schedule";
import type {
  AlgorithmId,
  ModelId,
  PayrollRecord,
  Run,
  SortResult,
  SortStats,
} from "./types";

interface Tape {
  runs: Run[];
  /** Head is sitting at the end of the current contents. */
  atEnd: boolean;
}

export interface SimulateOptions {
  algorithm: AlgorithmId;
  modelId: ModelId;
  drives: number;
  records: PayrollRecord[];
  memory: number;
}

interface Ops {
  readInputBatch: () => PayrollRecord[];
  writeRun: (drive: number, run: Run) => void;
  makeRun: (records: PayrollRecord[], dummy?: boolean) => Run;
  rewindIfAtEnd: (drive: number) => void;
  rewindForWrite: (drive: number) => void;
  mergeOne: (inputs: number[], output: number) => void;
}

export function simulate(options: SimulateOptions): SortResult {
  const model = getModel(options.modelId);
  const drives = clamp(Math.round(options.drives), 3, 6);
  const memory = clamp(Math.round(options.memory), 1, 64);
  const records = options.records;
  const scheduler = new Scheduler(model, drives);
  const tapes: Tape[] = Array.from({ length: drives }, () => ({ runs: [], atEnd: false }));
  let nextRunId = 1;
  const input = records.slice();

  const makeRun = (batch: PayrollRecord[], dummy = false): Run => ({
    id: nextRunId++,
    records: batch,
    dummy,
  });

  const rewindIfAtEnd = (drive: number) => {
    if (!tapes[drive].atEnd) return;
    if (scheduler.pos[drive] > 1e-6) scheduler.rewind(drive);
    tapes[drive].atEnd = false;
  };

  const rewindForWrite = (drive: number) => {
    if (scheduler.pos[drive] > 1e-6) scheduler.rewind(drive);
    tapes[drive].atEnd = false;
    tapes[drive].runs = [];
  };

  const writeRun = (drive: number, run: Run) => {
    for (const record of run.records) {
      const at = scheduler.cursor[drive];
      scheduler.mark(at, drive, "write", run.id, record.emp, false);
      scheduler.solo(drive, "write", record, run.id);
    }
    tapes[drive].runs.push(run);
    tapes[drive].atEnd = true;
  };

  const readInputBatch = (): PayrollRecord[] => {
    const batch: PayrollRecord[] = [];
    const n = Math.min(memory, input.length);
    for (let i = 0; i < n; i++) {
      const record = input.shift()!;
      const at = scheduler.cursor[0];
      scheduler.mark(at, 0, "input-read", 0, record.emp, false);
      scheduler.solo(0, "read", record, 0);
      batch.push(record);
    }
    batch.sort(compareRecords);
    return batch;
  };

  const mergeOne = (inputs: number[], output: number) => {
    const heads = inputs.map((drive) => tapes[drive].runs[0]);
    const index = heads.map(() => 0);
    const merged: PayrollRecord[] = [];
    const outId = nextRunId++;
    while (true) {
      let best = -1;
      let bestKey = Number.POSITIVE_INFINITY;
      let bestName = "";
      for (let i = 0; i < heads.length; i++) {
        const run = heads[i];
        if (!run || run.dummy || index[i] >= run.records.length) continue;
        const record = run.records[index[i]];
        if (record.emp < bestKey || (record.emp === bestKey && record.name < bestName)) {
          best = i;
          bestKey = record.emp;
          bestName = record.name;
        }
      }
      if (best < 0) break;
      const record = heads[best].records[index[best]++];
      merged.push(record);
      const at = scheduler.parallel([
        { drive: inputs[best], kind: "read", record, runId: heads[best].id },
        { drive: output, kind: "write", record, runId: outId },
      ]);
      scheduler.mark(at, inputs[best], "read", heads[best].id, record.emp, false);
      scheduler.mark(at, output, "write", outId, record.emp, false);
    }
    for (const drive of inputs) {
      const consumed = tapes[drive].runs.shift();
      if (consumed?.dummy) {
        scheduler.mark(scheduler.now(), drive, "dummy-drop", consumed.id, 0, true);
      }
      tapes[drive].atEnd = tapes[drive].runs.length === 0;
    }
    const dummyOut = merged.length === 0;
    tapes[output].runs.push({ id: outId, records: merged, dummy: dummyOut });
    if (dummyOut) scheduler.mark(scheduler.now(), output, "dummy-add", outId, 0, true);
    tapes[output].atEnd = true;
  };

  const ops: Ops = { readInputBatch, writeRun, makeRun, rewindIfAtEnd, rewindForWrite, mergeOne };
  const initialRuns = records.length === 0 ? 0 : Math.ceil(records.length / memory);
  let dummyRuns = 0;
  let spare: number[] = [];
  let passes = 0;

  if (records.length > 0 && options.algorithm === "balanced") {
    const ran = runBalanced(drives, tapes, scheduler, ops);
    spare = ran.spare;
    passes = ran.passes;
  } else if (records.length > 0 && options.algorithm === "polyphase") {
    const ran = runFibonacci(drives, tapes, scheduler, ops, polyphaseCounts, initialRuns, (way, n) =>
      `Polyphase phase ${n}: ${way}-way merge. The reel that runs dry becomes the next output.`,
    );
    dummyRuns = ran.dummies;
    passes = ran.passes;
  } else if (records.length > 0) {
    const ran = runCascade(drives, tapes, scheduler, ops, initialRuns);
    dummyRuns = ran.dummies;
    passes = ran.passes;
  }

  scheduler.finish();
  const sorted = collectSorted(tapes);
  const gap = gapFraction(CARD_IMAGE_CHARS, model);
  const rec = recordSeconds(CARD_IMAGE_CHARS, model);
  const stats: SortStats = {
    algorithm: options.algorithm,
    modelId: model.id,
    drives,
    records: records.length,
    memory,
    initialRuns,
    dummyRuns,
    spareDrives: spare.length,
    machineSeconds: scheduler.now(),
    motionSeconds: scheduler.motionSeconds,
    rewindSeconds: scheduler.rewindSeconds,
    readCount: scheduler.readCount,
    writeCount: scheduler.writeCount,
    inches: scheduler.inchesMoved,
    passes,
    dataSeconds: rec * (1 - gap),
    gapSeconds: rec * gap,
    gapFraction: gap,
  };
  return { events: scheduler.events, logic: scheduler.logic, phases: scheduler.phases, stats, sorted, spare };
}

export function compareAll(options: Omit<SimulateOptions, "algorithm">): Record<AlgorithmId, SortResult> {
  return {
    balanced: simulate({ ...options, algorithm: "balanced" }),
    polyphase: simulate({ ...options, algorithm: "polyphase" }),
    cascade: simulate({ ...options, algorithm: "cascade" }),
  };
}

function runBalanced(
  driveCount: number,
  tapes: Tape[],
  scheduler: Scheduler,
  ops: Ops,
): { spare: number[]; passes: number } {
  let passes = 0;
  if (driveCount === 3) {
    scheduler.begin(
      "distribute",
      "Three drives run a 2-way merge. Sorted blocks are written on two reels, and the input reel is freed.",
    );
    distribute(scheduler, ops, [1, 2]);
    tapes[0].atEnd = true;
    let guard = 0;
    while (totalRuns(tapes) > 1 && guard < 64) {
      guard += 1;
      scheduler.begin(
        `merge-${guard}`,
        "Merge the two work reels onto the third. A leftover run is copied across with them.",
      );
      passes += 1;
      ops.rewindForWrite(0);
      ops.rewindIfAtEnd(1);
      ops.rewindIfAtEnd(2);
      while (tapes[1].runs.length > 0 || tapes[2].runs.length > 0) {
        const active = [1, 2].filter((drive) => tapes[drive].runs.length > 0);
        ops.mergeOne(active, 0);
      }
      if (totalRuns(tapes) <= 1) break;
      scheduler.begin(
        `split-${guard}`,
        "The merged runs sit on one reel. They are copied back onto two reels for the next pass.",
      );
      passes += 1;
      ops.rewindIfAtEnd(0);
      ops.rewindForWrite(1);
      ops.rewindForWrite(2);
      let dest = 1;
      while (tapes[0].runs.length > 0) {
        ops.mergeOne([0], dest);
        dest = dest === 1 ? 2 : 1;
      }
    }
    return { spare: [], passes };
  }

  const usable = driveCount - (driveCount % 2);
  const half = usable / 2;
  const bankA = range(0, half);
  const bankB = range(half, usable);
  const spare = range(usable, driveCount);

  scheduler.begin(
    "distribute",
    `Memory sorts the file in blocks and writes the runs, round robin, onto ${half} drives.`,
  );
  distribute(scheduler, ops, bankB);
  tapes[0].atEnd = true;

  let src = bankB;
  let dst = bankA;
  let guard = 0;
  while (totalRuns(tapes) > 1 && guard < 64) {
    guard += 1;
    const activeSources = src.filter((drive) => tapes[drive].runs.length > 0).length;
    scheduler.begin(
      `merge-${guard}`,
      `Balanced pass ${guard}: up to ${Math.max(activeSources, 1)}-way merge, ${src.length} drives in and ${dst.length} out.`,
    );
    passes += 1;
    for (const drive of dst) ops.rewindForWrite(drive);
    for (const drive of src) ops.rewindIfAtEnd(drive);
    let destIndex = 0;
    let merges = 0;
    while (src.some((drive) => tapes[drive].runs.length > 0) && merges < 100000) {
      const active = src.filter((drive) => tapes[drive].runs.length > 0);
      ops.mergeOne(active, dst[destIndex % dst.length]);
      destIndex += 1;
      merges += 1;
    }
    const swap = src;
    src = dst;
    dst = swap;
  }
  return { spare, passes };
}

function runFibonacci(
  driveCount: number,
  tapes: Tape[],
  scheduler: Scheduler,
  ops: Ops,
  countsFor: (runs: number, drives: number) => number[],
  initialRuns: number,
  caption: (way: number, phase: number) => string,
): { dummies: number; passes: number } {
  const targets = range(1, driveCount);
  const counts = countsFor(initialRuns, driveCount);
  scheduler.begin(
    "distribute",
    `Runs are placed in a ${counts.join(" / ")} distribution. Dummy runs pad the pattern and never move tape.`,
  );
  const dummies = placePerfect(tapes, targets, counts, scheduler, ops);
  tapes[0].atEnd = true;
  let phase = 0;
  let guard = 0;
  while (totalRuns(tapes) > 1 && guard < 64) {
    guard += 1;
    const output = tapes.findIndex((tape) => tape.runs.length === 0);
    if (output < 0) break;
    const inputs = range(0, driveCount).filter((drive) => drive !== output && tapes[drive].runs.length > 0);
    if (inputs.length < 2) break;
    phase += 1;
    scheduler.begin(`phase-${phase}`, caption(inputs.length, phase));
    ops.rewindForWrite(output);
    for (const drive of inputs) ops.rewindIfAtEnd(drive);
    const k = Math.min(...inputs.map((drive) => tapes[drive].runs.length));
    for (let n = 0; n < k; n++) ops.mergeOne(inputs, output);
  }
  return { dummies, passes: phase };
}

function runCascade(
  driveCount: number,
  tapes: Tape[],
  scheduler: Scheduler,
  ops: Ops,
  initialRuns: number,
): { dummies: number; passes: number } {
  const targets = range(1, driveCount);
  const counts = cascadeCounts(initialRuns, driveCount);
  scheduler.begin(
    "distribute",
    `Cascade distribution ${counts.join(" / ")}. Each pass merges ${driveCount - 1}-way, then one fewer, down to a 2-way merge.`,
  );
  const dummies = placePerfect(tapes, targets, counts, scheduler, ops);
  tapes[0].atEnd = true;
  let pass = 0;
  let guard = 0;
  while (totalRuns(tapes) > 1 && guard < 64) {
    guard += 1;
    const output0 = tapes.findIndex((tape) => tape.runs.length === 0);
    if (output0 < 0) break;
    pass += 1;
    scheduler.begin(
      `cascade-${pass}`,
      `Cascade pass ${pass}. As each input reel empties, the merge loses a way. Runs left on the last reel stay put.`,
    );
    let output = output0;
    const written = new Set<number>();
    ops.rewindForWrite(output);
    let stages = 0;
    while (stages < 16) {
      const active = range(0, driveCount).filter(
        (drive) => drive !== output && !written.has(drive) && tapes[drive].runs.length > 0,
      );
      if (active.length < 2) break;
      stages += 1;
      for (const drive of active) ops.rewindIfAtEnd(drive);
      const k = Math.min(...active.map((drive) => tapes[drive].runs.length));
      for (let n = 0; n < k; n++) ops.mergeOne(active, output);
      written.add(output);
      const emptied = active.filter((drive) => tapes[drive].runs.length === 0);
      if (emptied.length === 0) break;
      output = emptied[0];
      ops.rewindForWrite(output);
    }
    if (stages === 0) break;
  }
  return { dummies, passes: pass };
}

function distribute(scheduler: Scheduler, ops: Ops, targets: number[]): void {
  let i = 0;
  while (true) {
    const batch = ops.readInputBatch();
    if (batch.length === 0) break;
    const drive = targets[i % targets.length];
    scheduler.cursor[drive] = Math.max(scheduler.cursor[drive], scheduler.cursor[0]);
    ops.writeRun(drive, ops.makeRun(batch));
    i += 1;
  }
}

function placePerfect(
  tapes: Tape[],
  targets: number[],
  counts: number[],
  scheduler: Scheduler,
  ops: Ops,
): number {
  const placed = targets.map(() => 0);
  while (true) {
    const batch = ops.readInputBatch();
    if (batch.length === 0) break;
    let best = 0;
    let missing = -1;
    for (let i = 0; i < targets.length; i++) {
      const need = counts[i] - placed[i];
      if (need > missing) {
        missing = need;
        best = i;
      }
    }
    const drive = targets[best];
    scheduler.cursor[drive] = Math.max(scheduler.cursor[drive], scheduler.cursor[0]);
    ops.writeRun(drive, ops.makeRun(batch));
    placed[best] += 1;
  }
  let dummies = 0;
  const at = scheduler.now();
  for (let i = 0; i < targets.length; i++) {
    const drive = targets[i];
    const extra = counts[i] - placed[i];
    const pads: Run[] = [];
    for (let d = 0; d < extra; d++) {
      const run = ops.makeRun([], true);
      pads.push(run);
      scheduler.mark(at, drive, "dummy-add", run.id, 0, true);
      dummies += 1;
    }
    tapes[drive].runs = pads.concat(tapes[drive].runs);
  }
  return dummies;
}

function collectSorted(tapes: Tape[]): PayrollRecord[] {
  const out: PayrollRecord[] = [];
  for (const tape of tapes) {
    for (const run of tape.runs) {
      if (!run.dummy) out.push(...run.records);
    }
  }
  return out;
}

function totalRuns(tapes: Tape[]): number {
  return tapes.reduce((total, tape) => total + tape.runs.length, 0);
}

function range(start: number, end: number): number[] {
  const values: number[] = [];
  for (let i = start; i < end; i++) values.push(i);
  return values;
}

function clamp(value: number, lo: number, hi: number): number {
  return Math.max(lo, Math.min(hi, value));
}
