import { RoomTone } from "./audio";
import { driveRects, formatSeconds, render, type DrivePaint, type Scene } from "./render/draw";
import { Player } from "./render/player";
import { grossCents, makePayroll } from "./sim/payroll";
import { CARD_IMAGE_CHARS, characterRate, gapFraction } from "./sim/physics";
import { getModel, MODEL_LIST } from "./sim/models";
import { compareAll } from "./sim/sort";
import type { AlgorithmId, ModelId, PayrollRecord, SortResult } from "./sim/types";

const params = new URLSearchParams(location.search);
const demo = params.get("demo") === "1";
const square = params.get("aspect") === "square";
const still = params.get("still");

const canvas = document.querySelector("#stage") as HTMLCanvasElement;
const stageWrap = document.querySelector("#stage-wrap") as HTMLElement;
const ctx = canvas.getContext("2d")!;
const captionEl = document.querySelector("#caption") as HTMLElement;
const printEl = document.querySelector("#printout") as HTMLElement;
const endEl = document.querySelector("#endcard") as HTMLElement;
const clockEl = document.querySelector("#clock") as HTMLElement;
const specEl = document.querySelector("#spec-line") as HTMLElement;
const modelNameEl = document.querySelector("#model-name") as HTMLElement;

if (demo) document.body.classList.add("demo");
if (square) document.body.classList.add("square");
document.body.dataset.phase = demo ? "intro" : "interactive";

const modelSelect = document.querySelector("#model") as HTMLSelectElement;
const algorithmSelect = document.querySelector("#algorithm") as HTMLSelectElement;
const recordsInput = document.querySelector("#records") as HTMLInputElement;
const memoryInput = document.querySelector("#memory") as HTMLInputElement;
const drivesInput = document.querySelector("#drives") as HTMLInputElement;
const rateSelect = document.querySelector("#rate") as HTMLSelectElement;
const playButton = document.querySelector("#play") as HTMLButtonElement;
const recordsOut = document.querySelector("#records-out") as HTMLOutputElement;
const memoryOut = document.querySelector("#memory-out") as HTMLOutputElement;
const drivesOut = document.querySelector("#drives-out") as HTMLOutputElement;
const gapNote = document.querySelector("#gap-note") as HTMLElement;
const compareEl = document.querySelector("#compare") as HTMLElement;

for (const model of MODEL_LIST) {
  const option = document.createElement("option");
  option.value = model.id;
  option.textContent = `${model.name} · ${model.speedIps} in/s`;
  modelSelect.append(option);
}

let algorithm: AlgorithmId = (params.get("algo") as AlgorithmId) || "balanced";
let modelId: ModelId = (params.get("model") as ModelId) || "729-iv";
let recordCount = Number(params.get("records") || 36);
let memory = Number(params.get("memory") || 6);
let drives = Number(params.get("drives") || 6);
if (demo) {
  algorithm = "balanced";
  modelId = "729-iv";
  recordCount = 36;
  memory = 6;
  drives = 6;
}
if (!["balanced", "polyphase", "cascade"].includes(algorithm)) algorithm = "balanced";
if (!["726", "727", "729-ii", "729-iv"].includes(modelId)) modelId = "729-iv";

modelSelect.value = modelId;
algorithmSelect.value = algorithm;
recordsInput.value = String(recordCount);
memoryInput.value = String(memory);
drivesInput.value = String(drives);

const tone = new RoomTone();
let records: PayrollRecord[] = [];
let compared: Record<AlgorithmId, SortResult> | null = null;
let player: Player | null = null;
let showPrint = false;
let printProgress = 0;
let demoWall = 0;
let lampTest = 0;
let captionBand = 0;
const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
let squareLayout = square;

function rebuild(): void {
  recordCount = clamp(Number(recordsInput.value), 12, 144);
  memory = clamp(Number(memoryInput.value), 2, 16);
  drives = clamp(Number(drivesInput.value), 3, 6);
  modelId = modelSelect.value as ModelId;
  algorithm = algorithmSelect.value as AlgorithmId;
  recordsOut.textContent = String(recordCount);
  memoryOut.textContent = String(memory);
  drivesOut.textContent = String(drives);
  records = makePayroll(recordCount, 195705);
  compared = compareAll({ modelId, drives, records, memory });
  const result = compared[algorithm];
  player = new Player(result, getModel(modelId), recordCount);
  player.rate = Number(rateSelect.value);
  player.selected = -1;
  showPrint = false;
  printEl.hidden = true;
  endEl.hidden = true;
  paintCompare();
  paintSpec();
  if (still) applyStill();
}

function paintSpec(): void {
  const model = getModel(modelId);
  const rate = Math.round(characterRate(model)).toLocaleString("en-US");
  modelNameEl.textContent = model.name;
  specEl.textContent = `${model.speedIps} in/s · ${model.densityCpi} / in · ${rate} char/s · gap ${model.irgInches} in`;
  const gap = Math.round(gapFraction(CARD_IMAGE_CHARS, model) * 100);
  gapNote.textContent = `Unblocked ${CARD_IMAGE_CHARS}-character card images. The inter-record gap is ${gap}% of each block.`;
}

function paintCompare(): void {
  if (!compared) return;
  const rows: AlgorithmId[] = ["balanced", "polyphase", "cascade"];
  const max = Math.max(...rows.map((id) => compared![id].stats.machineSeconds), 0.001);
  const labels: Record<AlgorithmId, string> = {
    balanced: "Balanced",
    polyphase: "Polyphase",
    cascade: "Cascade",
  };
  compareEl.replaceChildren();
  for (const id of rows) {
    const stats = compared[id].stats;
    const button = document.createElement("button");
    button.type = "button";
    button.className = "compare-row" + (id === algorithm ? " active" : "");
    const name = document.createElement("span");
    name.textContent = labels[id];
    const bar = document.createElement("span");
    bar.className = "compare-bar";
    const fill = document.createElement("span");
    fill.style.width = `${(stats.machineSeconds / max) * 100}%`;
    bar.append(fill);
    const time = document.createElement("span");
    time.className = "compare-time";
    time.textContent = `${stats.machineSeconds.toFixed(2)}s`;
    button.append(name, bar, time);
    button.addEventListener("click", () => {
      algorithmSelect.value = id;
      rebuild();
    });
    compareEl.append(button);
  }
}

function applyStill(): void {
  if (!player || !compared) return;
  const result = compared[algorithm];
  if (still === "print") {
    player.seek(player.duration);
    showPrint = true;
    printProgress = 0.42;
    document.body.dataset.phase = "print";
    return;
  }
  if (still === "rewind") {
    const rewind = result.events.find((event) => event.kind === "rewind");
    player.seek(rewind ? rewind.start + rewind.duration * 0.45 : player.duration * 0.2);
    document.body.dataset.phase = "rewind";
    return;
  }
  if (still === "title") {
    player.seek(0);
    lampTest = 0.8;
    document.body.dataset.phase = "title";
    return;
  }
  const phase = result.phases.find((item) => /merge|phase|cascade/.test(item.name));
  const t = phase ? phase.start + (phase.end - phase.start) * 0.45 : player.duration * 0.45;
  player.seek(t);
  document.body.dataset.phase = "hero";
}

function currentCaption(): string {
  if (!player || !compared) return "";
  if (!demo) {
    const phase = phaseAt(player.machineTime);
    return phase?.caption ?? "";
  }
  if (demoWall < 3.1) {
    const keys = records.slice(0, 4).map((record) => String(record.emp).padStart(4, "0")).join(", ");
    return `A payroll file lands out of order. The first employee numbers on the reel are ${keys}.`;
  }
  if (demoWall < 6.2) {
    return "Six IBM 729 IV drives. Tape moves at 112.5 inches per second, 556 characters to the inch, with a three-quarter-inch gap between records.";
  }
  if (document.body.dataset.phase === "print") {
    return "The sorted reel is listed as a payroll register, employee number by employee number.";
  }
  if (document.body.dataset.phase === "compare") return "";
  const phase = phaseAt(player.machineTime);
  return phase?.caption ?? "The drives exchange runs until one reel holds the file in order.";
}

function phaseAt(time: number) {
  if (!compared) return undefined;
  return compared[algorithm].phases.find((phase) => time >= phase.start && time <= phase.end + 1e-6);
}

function frame(now: number): void {
  requestAnimationFrame(frame);
  const dt = last ? Math.min(0.05, (now - last) / 1000) : 0;
  last = now;
  if (!player || !compared) return;
  if (demo && !still) advanceDemo(dt);
  else player.update(dt);

  const rect = canvas.getBoundingClientRect();
  squareLayout = square || rect.width / Math.max(rect.height, 1) < 1.15;
  captionBand = demo && !still ? (squareLayout ? 78 : 96) : 0;
  const result = compared[algorithm];
  const scene: Scene = {
    model: player.model,
    drives: player.anim.map((anim, index): DrivePaint => ({
      index,
      anim,
      runs: player!.chart[index],
      inputLeft: index === 0 ? player!.inputLeft : 0,
      fileRpm: player!.fileRpm(index),
      machineRpm: player!.machineRpm(index),
      spare: result.spare.includes(index),
      selected: player!.selected === index,
    })),
    events: result.events,
    phases: result.phases,
    stats: result.stats,
    machineTime: player.machineTime,
    axisMax: Math.max(...Object.values(compared).map((item) => item.stats.machineSeconds)) * 1.06,
    marks: (["balanced", "polyphase", "cascade"] as AlgorithmId[]).map((id) => ({
      label: id,
      time: compared![id].stats.machineSeconds,
      active: id === algorithm,
    })),
    scope: player.scope,
    lampTest,
    square: squareLayout,
    captionBand,
  };
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  const w = Math.max(1, rect.width);
  const h = Math.max(1, rect.height);
  if (canvas.width !== Math.floor(w * dpr) || canvas.height !== Math.floor(h * dpr)) {
    canvas.width = Math.floor(w * dpr);
    canvas.height = Math.floor(h * dpr);
  }
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  const chartTop = render(ctx, w, h, scene);
  stageWrap.style.setProperty("--caption-bottom", `${Math.max(0, h - chartTop + 8)}px`);
  document.body.dataset.ready = "1";
  clockEl.textContent = formatSeconds(player.machineTime);
  const text = currentCaption();
  captionEl.hidden = !demo || Boolean(still) || text.length === 0;
  captionEl.textContent = text;
  if (showPrint) paintPrint(result.sorted);
  const motion = player.anim.reduce((max, anim) => Math.max(max, Math.abs(anim.capstanIps)), 0);
  const rewinding = player.anim.some((anim) => anim.rewind > 0.5);
  tone.setMotion(motion, rewinding);
  if (!demo) playButton.textContent = player.playing ? "Pause" : "Run";
  document.body.dataset.time = player.machineTime.toFixed(3);
}

let last = 0;

function advanceDemo(dt: number): void {
  if (!player || !compared) return;
  if (reduced) dt = Math.min(dt, 0.02);
  demoWall += dt;
  if (demoWall < 1.5) lampTest = 0.9;
  else lampTest += (0 - lampTest) * Math.min(1, dt * 3);
  if (demoWall < 6.2) {
    document.body.dataset.phase = "intro";
    player.playing = false;
    player.update(dt);
    return;
  }
  document.body.dataset.phase = "sort";
  const span = 30;
  player.rate = player.duration / span;
  player.playing = player.machineTime < player.duration - 1e-4;
  player.update(dt);
  const sortDoneAt = 6.2 + span;
  if (demoWall >= sortDoneAt && demoWall < sortDoneAt + 7) {
    document.body.dataset.phase = "print";
    showPrint = true;
    printProgress = clamp((demoWall - sortDoneAt) / 6.4, 0, 1);
    endEl.hidden = true;
  } else if (demoWall >= sortDoneAt + 7 && demoWall < sortDoneAt + 13) {
    document.body.dataset.phase = "compare";
    showPrint = false;
    printEl.hidden = true;
    paintEndCard();
    endEl.hidden = false;
  } else if (demoWall >= sortDoneAt + 13) {
    document.body.dataset.phase = "done";
    endEl.hidden = false;
  }
}

function paintPrint(sorted: PayrollRecord[]): void {
  printEl.hidden = false;
  const windowSize = 11;
  const maxStart = Math.max(0, sorted.length - windowSize);
  const start = Math.floor(printProgress * maxStart);
  const rows = sorted.slice(start, start + windowSize);
  const body = rows
    .map((record) => {
      const gross = (grossCents(record) / 100).toFixed(2);
      const rate = (record.rateCents / 100).toFixed(2);
      return `<tr><td>${String(record.emp).padStart(4, "0")}</td><td>${escapeHtml(record.name)}</td><td>${record.dept}</td><td class="num">${record.hours.toFixed(1)}</td><td class="num">${rate}</td><td class="num">${gross}</td></tr>`;
    })
    .join("");
  printEl.innerHTML = `<h3>PAYROLL REGISTER</h3><div class="sub">SORTED BY EMPLOYEE · ${sorted.length} RECORDS</div><table><tbody>${body}</tbody></table>`;
}

function paintEndCard(): void {
  if (!compared) return;
  const rows: AlgorithmId[] = ["balanced", "polyphase", "cascade"];
  const times = rows.map((id) => compared![id].stats.machineSeconds);
  const best = Math.min(...times);
  const max = Math.max(...times, 0.001);
  const labels: Record<AlgorithmId, string> = { balanced: "Balanced", polyphase: "Polyphase", cascade: "Cascade" };
  const lines = rows
    .map((id) => {
      const seconds = compared![id].stats.machineSeconds;
      const cls = seconds === best ? "line best" : "line";
      return `<div class="${cls}"><b>${labels[id]}</b><div class="track"><span style="width:${(seconds / max) * 100}%"></span></div><span class="secs">${seconds.toFixed(2)} s</span></div>`;
    })
    .join("");
  endEl.innerHTML = `<h3>Same file, three tape sorts</h3><p>36 records · 6 drives · IBM 729 IV · machine time, not stopwatch time.</p>${lines}`;
}

function escapeHtml(value: string): string {
  return value.replace(/[&<>]/g, (ch) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;" })[ch]!);
}

playButton.addEventListener("click", () => {
  if (!player) return;
  if (player.machineTime >= player.duration - 1e-4) player.seek(0);
  player.playing = !player.playing;
});
document.querySelector("#step")!.addEventListener("click", () => player?.step());
document.querySelector("#restart")!.addEventListener("click", () => player?.reset());
document.querySelector("#print")!.addEventListener("click", () => {
  if (!player || !compared) return;
  showPrint = !showPrint;
  printProgress = player.machineTime / player.duration;
  if (!showPrint) printEl.hidden = true;
});
document.querySelector("#sound")!.addEventListener("click", (event) => {
  const on = tone.toggle();
  (event.currentTarget as HTMLButtonElement).textContent = on ? "Sound on" : "Sound off";
});
rateSelect.addEventListener("change", () => {
  if (player) player.rate = Number(rateSelect.value);
});
for (const el of [modelSelect, algorithmSelect, recordsInput, memoryInput, drivesInput]) {
  el.addEventListener("input", () => rebuild());
}

window.addEventListener("keydown", (event) => {
  if (event.key === " " && !demo) {
    event.preventDefault();
    playButton.click();
  } else if (event.key === "ArrowRight" && !demo) {
    player?.step();
  }
});

canvas.addEventListener("click", (event) => {
  if (!player) return;
  const rect = canvas.getBoundingClientRect();
  const x = event.clientX - rect.left;
  const y = event.clientY - rect.top;
  const boxes = driveRects(rect.width, rect.height, player.anim.length, squareLayout, captionBand);
  const hit = boxes.findIndex((box) => x >= box.x && x <= box.x + box.w && y >= box.y && y <= box.y + box.h);
  if (hit >= 0) player.selected = hit;
});

function clamp(value: number, lo: number, hi: number): number {
  return Math.max(lo, Math.min(hi, value));
}

rebuild();
requestAnimationFrame(frame);
