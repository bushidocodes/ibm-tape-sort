/**
 * Record the demo reel and a few stills.
 *
 *   npm run build
 *   npm run record
 *
 * Writes artifacts/demo-16x9.webm and, when ffmpeg is on PATH, artifacts/demo-16x9.mp4.
 * Stills: artifacts/still-hero.png, still-rewind.png, still-printout.png.
 * ASPECT=square records 1080×1080 instead (artifacts/demo-square.webm).
 */
import { spawn } from "node:child_process";
import { mkdir, rename } from "node:fs/promises";
import { execFileSync } from "node:child_process";
import { chromium } from "playwright";

const square = process.env.ASPECT === "square";
const width = square ? 1080 : 1920;
const height = square ? 1080 : 1080;
const port = Number(process.env.PORT || 4173);
const base = `http://127.0.0.1:${port}`;
const aspectQuery = square ? "&aspect=square" : "";

await mkdir("artifacts", { recursive: true });

const preview = spawn(
  "npx",
  ["vite", "preview", "--host", "127.0.0.1", "--port", String(port), "--strictPort"],
  { stdio: ["ignore", "pipe", "pipe"] },
);

let previewLog = "";
preview.stdout.on("data", (chunk) => {
  previewLog += chunk.toString();
});
preview.stderr.on("data", (chunk) => {
  previewLog += chunk.toString();
});

try {
  await waitFor(`${base}/`);
  const browser = await chromium.launch();

  const stills = [
    ["still-hero.png", `/?demo=1&still=hero${aspectQuery}`],
    ["still-rewind.png", `/?demo=1&still=rewind${aspectQuery}`],
    ["still-printout.png", `/?demo=1&still=print${aspectQuery}`],
  ];
  const stillPage = await browser.newPage({ viewport: { width, height }, deviceScaleFactor: 1 });
  for (const [name, path] of stills) {
    await stillPage.goto(base + path, { waitUntil: "networkidle" });
    await stillPage.waitForSelector("body[data-ready='1']");
    await stillPage.waitForTimeout(400);
    await stillPage.screenshot({ path: `artifacts/${name}` });
    console.log("wrote artifacts/" + name);
  }
  await stillPage.setViewportSize({ width: 1080, height: 1080 });
  await stillPage.goto(`${base}/?demo=1&aspect=square&still=hero`, { waitUntil: "networkidle" });
  await stillPage.waitForSelector("body[data-ready='1']");
  await stillPage.waitForTimeout(300);
  await stillPage.screenshot({ path: "artifacts/still-square.png" });
  console.log("wrote artifacts/still-square.png");
  await stillPage.close();

  const context = await browser.newContext({
    viewport: { width, height },
    recordVideo: { dir: "artifacts", size: { width, height } },
  });
  const page = await context.newPage();
  await page.goto(`${base}/?demo=1${aspectQuery}`, { waitUntil: "networkidle" });
  await page.waitForSelector("body[data-phase='done']", { timeout: 120_000 });
  await page.waitForTimeout(400);
  const video = page.video();
  await context.close();
  const rawPath = await video.path();
  const webmName = square ? "artifacts/demo-square.webm" : "artifacts/demo-16x9.webm";
  await rename(rawPath, webmName);
  console.log("wrote " + webmName);

  const mp4Name = webmName.replace(/\.webm$/, ".mp4");
  if (hasFfmpeg()) {
    execFileSync(
      "ffmpeg",
      ["-y", "-i", webmName, "-an", "-c:v", "libx264", "-pix_fmt", "yuv420p", "-crf", "23", "-movflags", "+faststart", mp4Name],
      { stdio: "inherit" },
    );
    console.log("wrote " + mp4Name);
  } else {
    console.log("ffmpeg not found; left the webm only");
  }

  await Promise.race([
    browser.close(),
    new Promise((resolve) => setTimeout(resolve, 4000)),
  ]);
} finally {
  preview.kill("SIGKILL");
}
process.exit(0);

function hasFfmpeg() {
  try {
    execFileSync("ffmpeg", ["-version"], { stdio: "ignore" });
    return true;
  } catch {
    return false;
  }
}

async function waitFor(url) {
  const deadline = Date.now() + 30_000;
  while (Date.now() < deadline) {
    try {
      const response = await fetch(url);
      if (response.ok) return;
    } catch {
      // preview still booting
    }
    await new Promise((resolve) => setTimeout(resolve, 300));
  }
  throw new Error("vite preview did not start\n" + previewLog);
}
