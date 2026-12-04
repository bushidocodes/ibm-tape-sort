import type { DriveModel } from "../sim/types";
import type { LogicEvent, MotionEvent, SortResult } from "../sim/types";
import { fileReelInches, machineReelInches, packRadiusInches, reelRpm } from "../sim/physics";

export interface ChartRun {
  id: number;
  n: number;
  dummy: boolean;
  emp: number;
}

export interface DriveAnim {
  position: number;
  fileAngle: number;
  machineAngle: number;
  capstanAngle: number;
  leftIn: number;
  rightIn: number;
  fileClutch: boolean;
  machineClutch: boolean;
  capstanIps: number;
  filePay: number;
  machineTake: number;
  select: number;
  ready: number;
  protect: number;
  read: number;
  write: number;
  rewind: number;
  taut: number;
}

export interface ScopeSample {
  wall: number;
  ips: number;
}

const NOMINAL = 8.5;

export class Player {
  machineTime = 0;
  playing = false;
  /** Machine seconds advanced per wall second. */
  rate = 0.1;
  chart: ChartRun[][];
  inputLeft: number;
  logicIndex = 0;
  anim: DriveAnim[];
  scope: ScopeSample[] = [];
  selected = -1;
  private eventsByDrive: MotionEvent[][];
  private cursor: number[];
  private wall = 0;

  constructor(
    readonly result: SortResult,
    readonly model: DriveModel,
    readonly recordCount: number,
  ) {
    this.chart = Array.from({ length: result.stats.drives }, () => []);
    this.inputLeft = recordCount;
    this.anim = Array.from({ length: result.stats.drives }, () => freshAnim());
    this.eventsByDrive = Array.from({ length: result.stats.drives }, (_, drive) =>
      result.events.filter((event) => event.drive === drive),
    );
    this.cursor = Array(result.stats.drives).fill(0);
  }

  get duration(): number {
    return Math.max(this.result.stats.machineSeconds, 0.001);
  }

  reset(): void {
    this.seek(0);
    this.playing = false;
  }

  seek(time: number): void {
    this.machineTime = clamp(time, 0, this.duration);
    this.logicIndex = 0;
    this.chart = Array.from({ length: this.result.stats.drives }, () => []);
    this.inputLeft = this.recordCount;
    this.cursor = Array(this.result.stats.drives).fill(0);
    this.applyLogic();
    for (let drive = 0; drive < this.anim.length; drive++) {
      const anim = this.anim[drive];
      anim.position = this.positionOf(drive, this.machineTime);
      anim.leftIn = NOMINAL;
      anim.rightIn = NOMINAL;
      anim.fileClutch = false;
      anim.machineClutch = false;
      anim.capstanIps = 0;
      anim.filePay = 0;
      anim.machineTake = 0;
      anim.taut = 0;
    }
    this.pose();
  }

  /** Park loops, lamps, and reel speed on the event under the playhead. */
  pose(): void {
    this.scope = [];
    if (this.machineTime <= 1e-6) {
      for (let i = 0; i < 40; i++) this.scope.push({ wall: i / 10, ips: 0 });
      this.wall = 4;
      return;
    }
    let watched = 0;
    for (let drive = 0; drive < this.anim.length; drive++) {
      const anim = this.anim[drive];
      const event = this.eventAt(drive);
      const moving = event && event.kind !== "rewind" ? this.model.speedIps : event ? this.model.rewindIps : 0;
      if (event?.kind === "rewind") {
        anim.taut = 1;
        anim.capstanIps = -moving;
        anim.filePay = -moving;
        anim.machineTake = -moving;
        anim.fileClutch = true;
        anim.machineClutch = true;
      } else if (event) {
        anim.taut = 0;
        anim.capstanIps = moving * 0.9;
        anim.leftIn = 5.3;
        anim.rightIn = 12.1;
        anim.filePay = this.model.speedIps;
        anim.machineTake = this.model.speedIps;
        anim.fileClutch = true;
        anim.machineClutch = true;
        watched = Math.abs(anim.capstanIps);
      } else {
        anim.taut = 0;
        anim.capstanIps = 0;
        anim.filePay = 0;
        anim.machineTake = 0;
      }
      anim.read = event?.kind === "read" ? 1 : 0;
      anim.write = event?.kind === "write" ? 1 : 0;
      anim.rewind = event?.kind === "rewind" ? 1 : 0;
      anim.select = event && event.kind !== "rewind" ? 1 : 0;
      anim.protect = event?.kind === "rewind" || (drive === 0 && this.inputLeft > 0) ? 1 : 0;
      anim.ready = 1;
    }
    for (let i = 0; i < 90; i++) {
      const u = i / 90;
      const pulse = Math.sin(u * Math.PI * 5);
      const shaped = pulse > 0 ? pulse : 0;
      this.scope.push({ wall: i / 18, ips: shaped * (watched || this.model.speedIps * 0.15) });
    }
    this.wall = 5;
  }

  /** Advance to the end of the next motion, so a single record can be watched. */
  step(): void {
    const ends: number[] = [];
    for (const event of this.result.events) {
      const end = event.start + event.duration;
      if (end > this.machineTime + 1e-6) ends.push(end);
    }
    ends.sort((a, b) => a - b);
    const target = ends[0] ?? this.duration;
    this.playTo(target);
  }

  update(wallDt: number): void {
    this.wall += wallDt;
    const dt = Math.min(Math.max(wallDt, 0), 0.05);
    for (const anim of this.anim) anim.capstanAngle += dt * 14;
    if (!this.playing) {
      this.sampleScope(0);
      return;
    }
    const target = Math.min(this.duration, this.machineTime + dt * this.rate);
    this.playTo(target);
    if (this.machineTime >= this.duration - 1e-6) this.playing = false;
  }

  private playTo(target: number): void {
    let guard = 0;
    while (this.machineTime < target - 1e-8 && guard < 4000) {
      guard += 1;
      const step = Math.min(0.004, target - this.machineTime);
      this.machineTime += step;
      this.applyLogic();
      this.integrate(step);
    }
  }

  private applyLogic(): void {
    const logic = this.result.logic;
    while (this.logicIndex < logic.length && due(logic[this.logicIndex], this.machineTime)) {
      this.applyOne(logic[this.logicIndex]);
      this.logicIndex += 1;
    }
  }

  private applyOne(event: LogicEvent): void {
    const list = this.chart[event.drive];
    if (event.op === "input-read") {
      this.inputLeft = Math.max(0, this.inputLeft - 1);
      return;
    }
    if (event.op === "dummy-add") {
      list.unshift({ id: event.runId, n: 0, dummy: true, emp: 0 });
      return;
    }
    if (event.op === "dummy-drop") {
      if (list[0]?.dummy) list.shift();
      return;
    }
    if (event.op === "write") {
      const last = list[list.length - 1];
      if (last && last.id === event.runId && !last.dummy) last.n += 1;
      else list.push({ id: event.runId, n: 1, dummy: false, emp: event.emp });
      return;
    }
    if (event.op === "read") {
      const head = list[0];
      if (!head || head.dummy) return;
      head.n -= 1;
      if (head.n <= 0) list.shift();
    }
  }

  private integrate(machineDt: number): void {
    for (let drive = 0; drive < this.anim.length; drive++) {
      const anim = this.anim[drive];
      const event = this.eventAt(drive);
      const forward = !event || event.kind !== "rewind";
      const peak = !event ? 0 : event.kind === "rewind" ? this.model.rewindIps : this.model.speedIps;
      const shaped = event ? peak * shape(event, this.machineTime) : 0;
      anim.capstanIps = forward ? shaped : -shaped;
      anim.position = this.positionOf(drive, this.machineTime);

      const highRewind = event?.kind === "rewind";
      const tautTarget = highRewind ? 1 : 0;
      anim.taut += (tautTarget - anim.taut) * Math.min(1, machineDt * 8);

      if (anim.taut > 0.65 && event?.kind === "rewind") {
        anim.filePay = -this.model.rewindIps * anim.taut;
        anim.machineTake = -this.model.rewindIps * anim.taut;
        anim.fileClutch = true;
        anim.machineClutch = true;
        anim.leftIn += (NOMINAL - anim.leftIn) * Math.min(1, machineDt * 6);
        anim.rightIn += (NOMINAL - anim.rightIn) * Math.min(1, machineDt * 6);
      } else {
        anim.leftIn -= anim.capstanIps * machineDt;
        anim.rightIn += anim.capstanIps * machineDt;
        this.clutch(anim, machineDt);
      }

      const fileIn = fileReelInches(anim.position, this.model.reelFeet);
      const machIn = machineReelInches(anim.position);
      const fileRadius = Math.max(0.4, packRadiusInches(fileIn));
      const machRadius = Math.max(0.4, packRadiusInches(machIn));
      anim.fileAngle += (anim.filePay / fileRadius) * machineDt;
      anim.machineAngle -= (anim.machineTake / machRadius) * machineDt;

      ease(anim, "select", event && event.kind !== "rewind" ? 1 : 0, machineDt);
      ease(anim, "read", event?.kind === "read" ? 1 : 0, machineDt);
      ease(anim, "write", event?.kind === "write" ? 1 : 0, machineDt);
      ease(anim, "rewind", event?.kind === "rewind" ? 1 : 0, machineDt);
      ease(anim, "protect", event?.kind === "rewind" || (drive === 0 && this.inputLeft > 0) ? 1 : 0, machineDt);
      ease(anim, "ready", 1, machineDt);
    }
    const active = this.anim.findIndex((anim) => Math.abs(anim.capstanIps) > 1);
    const idx = this.selected >= 0 ? this.selected : Math.max(0, active);
    this.sampleScope(this.anim[idx]?.capstanIps ?? 0);
  }

  private clutch(anim: DriveAnim, dt: number): void {
    const low = 6.4;
    const high = 10.6;
    const cap = anim.capstanIps;
    if (cap >= 0) {
      if (anim.leftIn < low) anim.fileClutch = true;
      if (anim.leftIn > high) anim.fileClutch = false;
      if (anim.rightIn > high) anim.machineClutch = true;
      if (anim.rightIn < low) anim.machineClutch = false;
    } else {
      if (anim.leftIn > high) anim.fileClutch = true;
      if (anim.leftIn < low) anim.fileClutch = false;
      if (anim.rightIn < low) anim.machineClutch = true;
      if (anim.rightIn > high) anim.machineClutch = false;
    }
    const catchUp = this.model.speedIps * 1.65;
    if (anim.fileClutch) {
      const want = cap >= 0 ? catchUp : -catchUp;
      anim.filePay += (want - anim.filePay) * Math.min(1, dt * 14);
      anim.leftIn += anim.filePay * dt;
    } else {
      anim.filePay += (0 - anim.filePay) * Math.min(1, dt * 10);
    }
    if (anim.machineClutch) {
      const want = cap >= 0 ? catchUp : -catchUp;
      anim.machineTake += (want - anim.machineTake) * Math.min(1, dt * 14);
      anim.rightIn -= anim.machineTake * dt;
    } else {
      anim.machineTake += (0 - anim.machineTake) * Math.min(1, dt * 10);
    }
    anim.leftIn = clamp(anim.leftIn, 3.2, 14);
    anim.rightIn = clamp(anim.rightIn, 3.2, 14);
  }

  private eventAt(drive: number): MotionEvent | null {
    const list = this.eventsByDrive[drive];
    let i = this.cursor[drive];
    while (i < list.length && list[i].start + list[i].duration < this.machineTime - 1e-8) i += 1;
    this.cursor[drive] = i;
    const event = list[i];
    if (!event || event.start > this.machineTime) return null;
    return event;
  }

  private positionOf(drive: number, time: number): number {
    const list = this.eventsByDrive[drive];
    let pos = 0;
    for (const event of list) {
      if (event.start > time) break;
      if (time >= event.start + event.duration) pos = event.toInches;
      else {
        const u = (time - event.start) / event.duration;
        pos = event.fromInches + (event.toInches - event.fromInches) * u;
        break;
      }
    }
    return pos;
  }

  private sampleScope(ips: number): void {
    this.scope.push({ wall: this.wall, ips });
    const cutoff = this.wall - 6;
    while (this.scope.length > 2 && this.scope[0].wall < cutoff) this.scope.shift();
  }

  fileRpm(drive: number): number {
    return reelRpm(this.anim[drive].filePay, fileReelInches(this.anim[drive].position, this.model.reelFeet));
  }

  machineRpm(drive: number): number {
    return reelRpm(this.anim[drive].machineTake, machineReelInches(this.anim[drive].position));
  }
}

function freshAnim(): DriveAnim {
  return {
    position: 0,
    fileAngle: 0,
    machineAngle: 0,
    capstanAngle: 0,
    leftIn: NOMINAL,
    rightIn: NOMINAL,
    fileClutch: false,
    machineClutch: false,
    capstanIps: 0,
    filePay: 0,
    machineTake: 0,
    select: 0,
    ready: 1,
    protect: 1,
    read: 0,
    write: 0,
    rewind: 0,
    taut: 0,
  };
}

function shape(event: MotionEvent, time: number): number {
  const u = clamp((time - event.start) / Math.max(event.duration, 1e-6), 0, 1);
  if (event.kind === "rewind") {
    if (u < 0.12) return Math.sin((u / 0.12) * Math.PI * 0.5);
    if (u > 0.82) return Math.sin(((1 - u) / 0.18) * Math.PI * 0.5);
    return 1;
  }
  if (u < 0.34) return Math.sin((u / 0.34) * Math.PI * 0.5);
  if (u > 0.68) return Math.sin(((1 - u) / 0.32) * Math.PI * 0.5);
  return 1;
}

function due(event: LogicEvent, now: number): boolean {
  if (now <= 0) return false;
  return event.time <= now;
}

function ease(anim: DriveAnim, key: "select" | "ready" | "protect" | "read" | "write" | "rewind", target: number, dt: number): void {
  anim[key] += (target - anim[key]) * Math.min(1, dt * 24);
}

function clamp(value: number, lo: number, hi: number): number {
  return Math.max(lo, Math.min(hi, value));
}
