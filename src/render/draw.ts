import { characterRate, fileReelInches, machineReelInches } from "../sim/physics";
import type { DriveModel, MotionEvent, PhaseMark, SortStats } from "../sim/types";
import type { ChartRun, DriveAnim, ScopeSample } from "./player";

export interface DrivePaint {
  index: number;
  anim: DriveAnim;
  runs: ChartRun[];
  inputLeft: number;
  fileRpm: number;
  machineRpm: number;
  spare: boolean;
  selected: boolean;
}

export interface Scene {
  model: DriveModel;
  drives: DrivePaint[];
  events: MotionEvent[];
  phases: PhaseMark[];
  stats: SortStats;
  machineTime: number;
  axisMax: number;
  marks: { label: string; time: number; active: boolean }[];
  scope: ScopeSample[];
  lampTest: number;
  square: boolean;
  /** Empty strip between the drives and the chart, for the demo caption. */
  captionBand: number;
}

interface Rect { x: number; y: number; w: number; h: number }

export function render(ctx: CanvasRenderingContext2D, width: number, height: number, scene: Scene): number {
  ctx.clearRect(0, 0, width, height);
  const sky = ctx.createLinearGradient(0, 0, 0, height);
  sky.addColorStop(0, "#1a1e24");
  sky.addColorStop(0.45, "#12161a");
  sky.addColorStop(1, "#0a0c0e");
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, width, height);

  const layout = place(width, height, scene.drives.length, scene.square, scene.captionBand);
  drawCeiling(ctx, width, layout.drives);
  for (let i = 0; i < scene.drives.length; i++) {
    drawDrive(ctx, layout.drives[i], scene.drives[i], scene.model, scene.lampTest);
  }
  drawFloor(ctx, layout.drives);
  drawChart(ctx, layout.chart, scene);
  drawScope(ctx, layout.scope, scene);
  vignette(ctx, width, height);
  return layout.chart.y;
}

export function driveRects(
  width: number,
  height: number,
  count: number,
  square: boolean,
  captionBand = 0,
): Rect[] {
  return place(width, height, count, square, captionBand).drives;
}

function place(
  width: number,
  height: number,
  count: number,
  square: boolean,
  captionBand = 0,
): { drives: Rect[]; chart: Rect; scope: Rect } {
  const margin = Math.max(12, width * 0.012);
  const band = Math.max(0, captionBand);
  if (square) {
    const cols = count > 3 ? 3 : count;
    const rows = Math.ceil(count / cols);
    const chartH = Math.max(132, height * 0.2);
    const gridH = height - chartH - margin - band;
    const dw = (width - margin * 2) / cols;
    const dh = gridH / rows;
    const drives: Rect[] = [];
    for (let i = 0; i < count; i++) {
      const col = i % cols;
      const row = Math.floor(i / cols);
      drives.push({ x: margin + col * dw, y: 6 + row * dh, w: dw - 8, h: dh - 8 });
    }
    return {
      drives,
      chart: { x: margin, y: height - chartH + 4, w: width * 0.66 - margin, h: chartH - 16 },
      scope: { x: width * 0.66, y: height - chartH + 4, w: width * 0.34 - margin, h: chartH - 16 },
    };
  }
  const chartH = clamp(height * 0.28, 160, 300);
  const driveH = height - chartH - band - 8;
  const innerW = width - margin * 2;
  const scopeW = clamp(width * 0.2, 200, 320);
  const dw = innerW / count;
  const drives = Array.from({ length: count }, (_, i) => ({
    x: margin + i * dw,
    y: 8,
    w: dw - 8,
    h: driveH,
  }));
  return {
    drives,
    chart: { x: margin, y: height - chartH + 6, w: innerW - scopeW - 10, h: chartH - 16 },
    scope: { x: width - margin - scopeW, y: height - chartH + 6, w: scopeW, h: chartH - 16 },
  };
}

function drawCeiling(ctx: CanvasRenderingContext2D, width: number, drives: Rect[]): void {
  if (drives.length === 0) return;
  const y = drives[0].y + 10;
  const glow = ctx.createLinearGradient(0, y, 0, y + 80);
  glow.addColorStop(0, "rgba(255, 236, 200, 0.07)");
  glow.addColorStop(1, "rgba(255, 236, 200, 0)");
  ctx.fillStyle = glow;
  ctx.fillRect(0, y, width, 90);
}

function drawFloor(ctx: CanvasRenderingContext2D, drives: Rect[]): void {
  if (drives.length === 0) return;
  const bottom = Math.max(...drives.map((d) => d.y + d.h));
  ctx.fillStyle = "rgba(0,0,0,0.35)";
  for (const box of drives) {
    ctx.beginPath();
    ctx.ellipse(box.x + box.w / 2, bottom - 6, box.w * 0.36, 8, 0, 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawDrive(
  ctx: CanvasRenderingContext2D,
  box: Rect,
  drive: DrivePaint,
  model: DriveModel,
  lampTest: number,
): void {
  const { x, y, w, h } = box;
  ctx.save();
  roundRect(ctx, x + 4, y + 4, w - 8, h - 8, 8);
  const body = ctx.createLinearGradient(x, y, x, y + h);
  body.addColorStop(0, "#d4d6d0");
  body.addColorStop(0.18, "#b7bab4");
  body.addColorStop(0.72, "#8f938c");
  body.addColorStop(1, "#6e726c");
  ctx.fillStyle = body;
  ctx.fill();
  ctx.strokeStyle = "rgba(255,255,255,0.35)";
  ctx.lineWidth = 1;
  ctx.stroke();

  // brushed grain
  ctx.save();
  roundRect(ctx, x + 4, y + 4, w - 8, h - 8, 8);
  ctx.clip();
  ctx.globalAlpha = 0.18;
  ctx.strokeStyle = "#f4f5f2";
  for (let i = 0; i < 18; i++) {
    ctx.beginPath();
    ctx.moveTo(x + 8, y + 16 + i * (h / 18));
    ctx.lineTo(x + w - 8, y + 12 + i * (h / 18));
    ctx.stroke();
  }
  ctx.restore();

  const wellX = x + w * 0.08;
  const wellY = y + h * 0.1;
  const wellW = w * 0.84;
  const wellH = h * 0.78;
  roundRect(ctx, wellX, wellY, wellW, wellH, 4);
  const well = ctx.createLinearGradient(wellX, wellY, wellX, wellY + wellH);
  well.addColorStop(0, "#14171a");
  well.addColorStop(1, "#07080a");
  ctx.fillStyle = well;
  ctx.fill();

  ctx.fillStyle = "#2b2418";
  ctx.fillRect(x + w * 0.1, y + h * 0.045, w * 0.8, h * 0.042);
  ctx.fillStyle = "#e6d7b0";
  ctx.font = `500 ${Math.max(10, w * 0.042)}px "IBM Plex Sans", sans-serif`;
  ctx.textAlign = "left";
  ctx.textBaseline = "middle";
  ctx.fillText(model.name.toUpperCase(), x + w * 0.12, y + h * 0.066);
  ctx.textAlign = "right";
  ctx.fillStyle = "#f3e6c4";
  ctx.fillText(`TU ${drive.index + 1}`, x + w * 0.86, y + h * 0.066);

  const reelR = Math.min(w * 0.155, h * 0.145);
  const ly = wellY + wellH * 0.3;
  const lx = wellX + wellW * 0.26;
  const rx = wellX + wellW * 0.74;
  const fileIn = fileReelInches(drive.anim.position, model.reelFeet);
  const machIn = machineReelInches(drive.anim.position);
  const filePack = visualPack(fileIn, reelR);
  const machPack = visualPack(machIn, reelR);

  const colTop = ly + reelR * 0.72;
  const colBot = wellY + wellH * 0.9;
  const colW = Math.max(10, w * 0.085);
  const leftCol = lx + reelR * 0.72;
  const rightCol = rx - reelR * 0.72;

  drawColumn(ctx, leftCol, colTop, colW, colBot - colTop);
  drawColumn(ctx, rightCol, colTop, colW, colBot - colTop);

  if (drive.anim.taut < 0.55) {
    drawLoop(ctx, leftCol, colTop, colW, colBot, drive.anim.leftIn, true);
    drawLoop(ctx, rightCol, colTop, colW, colBot, drive.anim.rightIn, false);
    drawHeadSpan(ctx, leftCol + colW * 0.5, rightCol - colW * 0.5, colTop + 8, drive);
    ctx.strokeStyle = "#5c4030";
    ctx.lineWidth = Math.max(2.5, w * 0.012);
    ctx.beginPath();
    ctx.moveTo(lx + reelR * 0.05, ly + reelR * 0.78);
    ctx.quadraticCurveTo(leftCol - colW * 0.2, ly + reelR * 0.2, leftCol - colW * 0.18, colTop + 4);
    ctx.moveTo(rx - reelR * 0.05, ly + reelR * 0.78);
    ctx.quadraticCurveTo(rightCol + colW * 0.2, ly + reelR * 0.2, rightCol + colW * 0.18, colTop + 4);
    ctx.stroke();
  } else {
    drawTaut(ctx, lx, ly, rx, reelR, drive.anim.taut);
  }

  drawHead(ctx, (leftCol + rightCol) / 2, colTop + 4, w, drive);

  drawReel(ctx, lx, ly, reelR, filePack, drive.anim.fileAngle);
  drawReel(ctx, rx, ly, reelR, machPack, drive.anim.machineAngle);
  drawCapstan(ctx, lx + reelR * 0.95, ly + reelR * 0.15, reelR * 0.16, drive.anim.capstanAngle);
  drawCapstan(ctx, rx - reelR * 0.95, ly + reelR * 0.15, reelR * 0.16, -drive.anim.capstanAngle);

  // glass door
  ctx.save();
  roundRect(ctx, wellX, wellY, wellW, wellH, 4);
  ctx.clip();
  const glass = ctx.createLinearGradient(wellX, wellY, wellX + wellW, wellY + wellH);
  glass.addColorStop(0, "rgba(255,255,255,0.14)");
  glass.addColorStop(0.35, "rgba(255,255,255,0.02)");
  glass.addColorStop(0.7, "rgba(180,210,220,0.04)");
  glass.addColorStop(1, "rgba(255,255,255,0.08)");
  ctx.fillStyle = glass;
  ctx.fillRect(wellX, wellY, wellW, wellH);
  ctx.restore();

  const jewels = [
    { label: "SEL", glow: Math.max(drive.anim.select, lampTest), color: "#ffd15a" },
    { label: "RDY", glow: Math.max(drive.anim.ready * 0.85, lampTest), color: "#f4f7f2" },
    { label: model.highDensity ? "HI" : "LO", glow: Math.max(0.75, lampTest), color: model.highDensity ? "#9dff7a" : "#ffb25a" },
    { label: "PRT", glow: Math.max(drive.anim.protect, lampTest), color: "#ff5a4a" },
    { label: "RWD", glow: Math.max(drive.anim.rewind, lampTest), color: "#9ec8ff" },
  ];
  const jy = y + h * 0.905;
  const jr = Math.max(4, w * 0.018);
  jewels.forEach((jewel, i) => {
    const jx = x + w * (0.18 + i * 0.16);
    drawJewel(ctx, jx, jy, jr, jewel.color, jewel.glow);
    ctx.fillStyle = "#1c1e1a";
    ctx.font = `500 ${Math.max(8, w * 0.028)}px "IBM Plex Sans", sans-serif`;
    ctx.textAlign = "center";
    ctx.textBaseline = "top";
    ctx.fillText(jewel.label, jx, jy + jr + 2);
  });

  ctx.fillStyle = "#1a1c18";
  ctx.font = `500 ${Math.max(9, w * 0.03)}px "IBM Plex Mono", monospace`;
  ctx.textAlign = "left";
  ctx.textBaseline = "alphabetic";
  const inches = Math.max(0, Math.round(drive.anim.position));
  ctx.fillText(String(inches).padStart(5, "0") + " IN", x + w * 0.08, y + h * 0.975);
  ctx.textAlign = "center";
  ctx.font = `500 ${Math.max(8, w * 0.025)}px "IBM Plex Mono", monospace`;
  ctx.fillText(`${Math.round(drive.fileRpm)}/${Math.round(drive.machineRpm)}`, x + w * 0.48, y + h * 0.975);

  const role = roleOf(drive);
  ctx.textAlign = "right";
  ctx.fillStyle = role === "SPARE" ? "#6a6458" : "#e6d3a4";
  ctx.font = `500 ${Math.max(9, w * 0.032)}px "IBM Plex Sans", sans-serif`;
  ctx.fillText(role, x + w * 0.9, y + h * 0.975);

  drawRunStrip(ctx, x + w * 0.08, wellY + wellH - Math.max(10, h * 0.035), wellW * 0.84, Math.max(8, h * 0.028), drive);

  if (drive.selected) {
    ctx.strokeStyle = "rgba(215,181,106,0.9)";
    ctx.lineWidth = 2;
    ctx.strokeRect(x + 2, y + 2, w - 4, h - 4);
  }
  if (drive.spare) {
    ctx.fillStyle = "rgba(8,10,12,0.28)";
    ctx.fillRect(x + 4, y + 4, w - 8, h - 8);
  }
  ctx.restore();
}

function roleOf(drive: DrivePaint): string {
  if (drive.spare) return "SPARE";
  if (drive.anim.rewind > 0.45) return "REWIND";
  if (drive.anim.write > 0.45) return "WRITE";
  if (drive.anim.read > 0.45) return "READ";
  if (drive.inputLeft > 0 && drive.index === 0) return "INPUT";
  if (drive.runs.some((run) => !run.dummy && run.n > 0)) return "HOLD";
  return "IDLE";
}

function visualPack(tapeInches: number, reelR: number): number {
  const radius = Math.sqrt(2.25 * 2.25 + (Math.max(0, tapeInches) * 0.0022) / Math.PI);
  const t = clamp((radius - 2.25) / (5.05 - 2.25), 0, 1);
  return reelR * (0.34 + t * 0.32);
}

function drawReel(ctx: CanvasRenderingContext2D, cx: number, cy: number, r: number, pack: number, angle: number): void {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.beginPath();
  ctx.arc(0, 0, r, 0, Math.PI * 2);
  const flange = ctx.createRadialGradient(-r * 0.25, -r * 0.3, r * 0.1, 0, 0, r);
  flange.addColorStop(0, "#3a3a3a");
  flange.addColorStop(0.7, "#141414");
  flange.addColorStop(1, "#050505");
  ctx.fillStyle = flange;
  ctx.fill();

  ctx.save();
  ctx.rotate(angle);
  for (let i = 0; i < 3; i++) {
    ctx.rotate((Math.PI * 2) / 3);
    ctx.beginPath();
    ctx.arc(0, 0, r * 0.92, 0.22, (Math.PI * 2) / 3 - 0.22);
    ctx.arc(0, 0, r * 0.3, (Math.PI * 2) / 3 - 0.22, 0.22, true);
    ctx.closePath();
    ctx.fillStyle = "#07080a";
    ctx.fill();
    ctx.strokeStyle = "rgba(230, 214, 180, 0.28)";
    ctx.lineWidth = Math.max(1, r * 0.035);
    ctx.stroke();
  }
  ctx.restore();

  ctx.beginPath();
  ctx.arc(0, 0, pack, 0, Math.PI * 2);
  const oxide = ctx.createRadialGradient(-pack * 0.2, -pack * 0.2, pack * 0.2, 0, 0, pack);
  oxide.addColorStop(0, "#6d513c");
  oxide.addColorStop(0.7, "#3c2a1e");
  oxide.addColorStop(1, "#24160f");
  ctx.fillStyle = oxide;
  ctx.fill();

  const hubR = r * 0.28;
  ctx.beginPath();
  ctx.arc(0, 0, hubR, 0, Math.PI * 2);
  const hub = ctx.createLinearGradient(-hubR, -hubR, hubR, hubR);
  hub.addColorStop(0, "#f2f4f6");
  hub.addColorStop(0.5, "#b7bcc2");
  hub.addColorStop(1, "#6e747a");
  ctx.fillStyle = hub;
  ctx.fill();
  ctx.save();
  ctx.rotate(angle);
  ctx.fillStyle = "#2a2e32";
  for (let i = 0; i < 3; i++) {
    ctx.beginPath();
    ctx.arc(hubR * 0.48, 0, hubR * 0.12, 0, Math.PI * 2);
    ctx.fill();
    ctx.rotate((Math.PI * 2) / 3);
  }
  ctx.restore();
  ctx.beginPath();
  ctx.arc(0, 0, hubR * 0.18, 0, Math.PI * 2);
  ctx.fillStyle = "#1c1e20";
  ctx.fill();

  ctx.beginPath();
  ctx.arc(0, 0, r * 0.96, -2.4, -1.2);
  ctx.strokeStyle = "rgba(255,255,255,0.35)";
  ctx.lineWidth = r * 0.06;
  ctx.stroke();
  ctx.restore();
}

function drawCapstan(ctx: CanvasRenderingContext2D, cx: number, cy: number, r: number, angle: number): void {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate(angle);
  ctx.beginPath();
  ctx.arc(0, 0, r, 0, Math.PI * 2);
  ctx.fillStyle = "#8d9398";
  ctx.fill();
  ctx.strokeStyle = "#dfe4e8";
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(-r, 0);
  ctx.lineTo(r, 0);
  ctx.stroke();
  ctx.restore();
}

function drawColumn(ctx: CanvasRenderingContext2D, cx: number, top: number, width: number, height: number): void {
  const x = cx - width / 2;
  roundRect(ctx, x, top, width, height, width / 2);
  const g = ctx.createLinearGradient(x, top, x + width, top);
  g.addColorStop(0, "#0c1014");
  g.addColorStop(0.4, "#1c242c");
  g.addColorStop(1, "#080a0c");
  ctx.fillStyle = g;
  ctx.fill();
  ctx.strokeStyle = "rgba(180,200,210,0.25)";
  ctx.lineWidth = 1;
  ctx.stroke();
}

function drawLoop(
  ctx: CanvasRenderingContext2D,
  cx: number,
  top: number,
  width: number,
  bottom: number,
  inches: number,
  left: boolean,
): void {
  const sway = Math.sin(Date.now() / 520 + cx * 0.01) * Math.min(6, (bottom - top) * 0.03);
  const t = clamp((inches - 4) / 9, 0.06, 0.96);
  const loopY = top + 6 + t * (bottom - top - 18) + sway;
  const half = width * 0.3;
  const depth = Math.max(8, width * 0.72);
  ctx.save();
  ctx.beginPath();
  ctx.rect(cx - width / 2 + 2, top + 1, width - 4, bottom - top - 2);
  ctx.clip();
  ctx.beginPath();
  ctx.moveTo(cx - half, top - 2);
  ctx.lineTo(cx - half, loopY);
  ctx.quadraticCurveTo(cx, loopY + depth, cx + half, loopY);
  ctx.lineTo(cx + half, top - 2);
  ctx.strokeStyle = left ? "#6b4a34" : "#5c4030";
  ctx.lineWidth = Math.max(3, width * 0.22);
  ctx.lineJoin = "round";
  ctx.lineCap = "round";
  ctx.stroke();
  ctx.strokeStyle = "rgba(232, 206, 168, 0.55)";
  ctx.lineWidth = Math.max(1, width * 0.06);
  ctx.stroke();
  ctx.restore();
}

function drawHeadSpan(ctx: CanvasRenderingContext2D, x1: number, x2: number, y: number, drive: DrivePaint): void {
  ctx.strokeStyle = "#4a3428";
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(x1, y);
  ctx.lineTo(x2, y);
  ctx.stroke();
  if (Math.abs(drive.anim.capstanIps) > 1) {
    const offset = (drive.anim.position * 8) % 14;
    ctx.strokeStyle = "rgba(255, 220, 170, 0.55)";
    ctx.lineWidth = 1.5;
    ctx.setLineDash([4, 10]);
    ctx.lineDashOffset = -offset;
    ctx.beginPath();
    ctx.moveTo(x1, y);
    ctx.lineTo(x2, y);
    ctx.stroke();
    ctx.setLineDash([]);
  }
}

function drawTaut(ctx: CanvasRenderingContext2D, lx: number, ly: number, rx: number, r: number, taut: number): void {
  ctx.globalAlpha = Math.max(0.85, taut);
  ctx.strokeStyle = "#8a6248";
  ctx.lineWidth = 4.5;
  ctx.beginPath();
  ctx.moveTo(lx + r * 0.2, ly + r * 0.7);
  ctx.quadraticCurveTo((lx + rx) / 2, ly + r * 1.15, rx - r * 0.2, ly + r * 0.7);
  ctx.stroke();
  ctx.globalAlpha = 1;
}

function drawHead(ctx: CanvasRenderingContext2D, cx: number, cy: number, w: number, drive: DrivePaint): void {
  const hw = Math.max(14, w * 0.07);
  const hh = Math.max(10, w * 0.045);
  roundRect(ctx, cx - hw / 2, cy, hw, hh, 2);
  ctx.fillStyle = "#8e969c";
  ctx.fill();
  const hot = drive.anim.write > 0.2 ? "#ffbf3c" : drive.anim.read > 0.2 ? "#9dff7a" : "#1b1e20";
  ctx.fillStyle = hot;
  ctx.fillRect(cx - hw * 0.18, cy + hh * 0.35, hw * 0.36, Math.max(2, hh * 0.22));
}

function drawJewel(ctx: CanvasRenderingContext2D, x: number, y: number, r: number, color: string, glow: number): void {
  ctx.beginPath();
  ctx.arc(x, y, r * 1.45, 0, Math.PI * 2);
  ctx.fillStyle = "#14120e";
  ctx.fill();
  const g = ctx.createRadialGradient(x - r * 0.35, y - r * 0.4, r * 0.1, x, y, r);
  if (glow > 0.12) {
    g.addColorStop(0, "#fff");
    g.addColorStop(0.25, color);
    g.addColorStop(1, "#2a2116");
  } else {
    g.addColorStop(0, "#5c564c");
    g.addColorStop(1, "#241f18");
  }
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fillStyle = g;
  ctx.fill();
  if (glow > 0.15) {
    ctx.save();
    ctx.globalAlpha = 0.45 * glow;
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.arc(x, y, r * 2.4, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
}

function drawRunStrip(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, drive: DrivePaint): void {
  ctx.fillStyle = "#050607";
  ctx.fillRect(x, y, w, h);
  const runs = drive.runs.filter((run) => run.dummy || run.n > 0);
  const input = drive.index === 0 ? drive.inputLeft : 0;
  const total = input + runs.reduce((sum, run) => sum + Math.max(run.n, run.dummy ? 1 : 0), 0);
  if (total <= 0) return;
  let cursor = x;
  if (input > 0) {
    const seg = (input / total) * w;
    ctx.fillStyle = "#5c574c";
    ctx.fillRect(cursor, y, Math.max(1, seg - 1), h);
    cursor += seg;
  }
  for (const run of runs) {
    const weight = run.dummy ? 1 : run.n;
    const seg = (weight / total) * w;
    ctx.fillStyle = run.dummy ? "transparent" : runColor(run.id);
    if (run.dummy) {
      ctx.strokeStyle = "rgba(215,181,106,0.7)";
      ctx.strokeRect(cursor + 0.5, y + 0.5, Math.max(1, seg - 2), h - 1);
    } else {
      ctx.fillRect(cursor, y, Math.max(1, seg - 1), h);
    }
    cursor += seg;
  }
}

function drawChart(ctx: CanvasRenderingContext2D, box: Rect, scene: Scene): void {
  panel(ctx, box, "TAPE TIME");
  const left = box.x + 36;
  const top = box.y + 26;
  const width = box.w - 48;
  const height = box.h - 40;
  const lanes = scene.drives.length;
  const laneH = height / lanes;
  const axis = Math.max(scene.axisMax, 0.001);
  ctx.font = `400 ${Math.max(10, box.h * 0.07)}px "IBM Plex Sans", sans-serif`;
  ctx.textAlign = "right";
  ctx.textBaseline = "middle";
  ctx.fillStyle = "#b7b1a4";
  for (let i = 0; i < lanes; i++) {
    const y = top + i * laneH;
    ctx.fillStyle = i % 2 === 0 ? "rgba(255,255,255,0.03)" : "rgba(0,0,0,0.15)";
    ctx.fillRect(left, y, width, laneH - 2);
    ctx.fillStyle = "#b7b1a4";
    ctx.fillText(String(i + 1), left - 6, y + laneH / 2);
  }
  for (const event of scene.events) {
    const y = top + event.drive * laneH + 2;
    const x = left + (event.start / axis) * width;
    const w = Math.max(1.2, (event.duration / axis) * width);
    ctx.fillStyle = event.kind === "write" ? "#e0b15a" : event.kind === "read" ? "#7dcea0" : "#8eb4d6";
    ctx.globalAlpha = event.kind === "rewind" ? 0.85 : 0.95;
    ctx.fillRect(x, y, w, Math.max(2, laneH - 6));
    ctx.globalAlpha = 1;
  }
  for (const mark of scene.marks) {
    if (mark.active) continue;
    const x = left + (mark.time / axis) * width;
    ctx.strokeStyle = "rgba(215,181,106,0.55)";
    ctx.setLineDash([3, 4]);
    ctx.beginPath();
    ctx.moveTo(x, top);
    ctx.lineTo(x, top + height);
    ctx.stroke();
    ctx.setLineDash([]);
  }
  const play = left + (scene.machineTime / axis) * width;
  ctx.strokeStyle = "#f4efe4";
  ctx.lineWidth = 1.4;
  ctx.beginPath();
  ctx.moveTo(play, top - 2);
  ctx.lineTo(play, top + height);
  ctx.stroke();
  ctx.lineWidth = 1;

  ctx.font = `400 ${Math.max(10, box.h * 0.065)}px "IBM Plex Mono", monospace`;
  ctx.fillStyle = "#8d887e";
  ctx.textAlign = "left";
  ctx.textBaseline = "alphabetic";
  ctx.fillText("0", left, box.y + box.h - 6);
  ctx.textAlign = "right";
  ctx.fillText(formatSeconds(axis), left + width, box.y + box.h - 6);

  const gap = Math.round(scene.stats.gapFraction * 100);
  ctx.textAlign = "left";
  ctx.fillStyle = "#d7b56a";
  ctx.font = `500 ${Math.max(11, box.h * 0.07)}px "IBM Plex Sans", sans-serif`;
  ctx.fillText(`Gap is ${gap}% of each ${80}-character block`, left, box.y + 16);
}

function drawScope(ctx: CanvasRenderingContext2D, box: Rect, scene: Scene): void {
  panel(ctx, box, "CE SCOPE");
  const plot = { x: box.x + 12, y: box.y + 28, w: box.w - 24, h: box.h - 48 };
  ctx.fillStyle = "#071207";
  ctx.fillRect(plot.x, plot.y, plot.w, plot.h);
  ctx.strokeStyle = "rgba(150, 255, 140, 0.16)";
  ctx.lineWidth = 1;
  for (let i = 1; i < 4; i++) {
    ctx.beginPath();
    ctx.moveTo(plot.x, plot.y + (plot.h * i) / 4);
    ctx.lineTo(plot.x + plot.w, plot.y + (plot.h * i) / 4);
    ctx.stroke();
  }
  const samples = scene.scope;
  if (samples.length > 1) {
    const t0 = samples[0].wall;
    const t1 = samples[samples.length - 1].wall;
    const span = Math.max(0.001, t1 - t0);
    const max = Math.max(scene.model.rewindIps, scene.model.speedIps) * 1.05;
    ctx.beginPath();
    samples.forEach((sample, i) => {
      const x = plot.x + ((sample.wall - t0) / span) * plot.w;
      const y = plot.y + plot.h / 2 - (sample.ips / max) * (plot.h * 0.46);
      if (i === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    });
    ctx.strokeStyle = "#b6ff8a";
    ctx.lineWidth = 1.6;
    ctx.stroke();
    ctx.lineWidth = 1;
  }
  ctx.fillStyle = "#9fbf96";
  ctx.font = `400 ${Math.max(10, box.h * 0.07)}px "IBM Plex Sans", sans-serif`;
  ctx.textAlign = "left";
  ctx.textBaseline = "alphabetic";
  const rate = Math.round(characterRate(scene.model)).toLocaleString("en-US");
  ctx.fillText(`${rate} char/s rated`, plot.x, box.y + box.h - 8);
}

function panel(ctx: CanvasRenderingContext2D, box: Rect, title: string): void {
  roundRect(ctx, box.x, box.y, box.w, box.h, 6);
  ctx.fillStyle = "#12161a";
  ctx.fill();
  ctx.strokeStyle = "#3a3428";
  ctx.stroke();
  ctx.fillStyle = "#d7b56a";
  ctx.font = `500 ${Math.max(10, box.h * 0.07)}px "IBM Plex Sans", sans-serif`;
  ctx.textAlign = "right";
  ctx.textBaseline = "top";
  ctx.fillText(title, box.x + box.w - 10, box.y + 6);
}

function vignette(ctx: CanvasRenderingContext2D, width: number, height: number): void {
  const g = ctx.createRadialGradient(width / 2, height / 2, width * 0.3, width / 2, height / 2, width * 0.72);
  g.addColorStop(0, "rgba(0,0,0,0)");
  g.addColorStop(1, "rgba(0,0,0,0.45)");
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, width, height);
}

function roundRect(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number): void {
  const radius = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + radius, y);
  ctx.arcTo(x + w, y, x + w, y + h, radius);
  ctx.arcTo(x + w, y + h, x, y + h, radius);
  ctx.arcTo(x, y + h, x, y, radius);
  ctx.arcTo(x, y, x + w, y, radius);
  ctx.closePath();
}

function runColor(id: number): string {
  const hue = (id * 47) % 360;
  return `hsl(${hue} 38% 46%)`;
}

export function formatSeconds(seconds: number): string {
  const safe = Math.max(0, seconds);
  const min = Math.floor(safe / 60);
  const sec = safe - min * 60;
  return `${min}:${sec.toFixed(3).padStart(6, "0")}`;
}

function clamp(value: number, lo: number, hi: number): number {
  return Math.max(lo, Math.min(hi, value));
}
