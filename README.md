# IBM tape sort

Six vacuum-column tape drives sort a payroll file. The drives are IBM 726, 727, and 729 units, timed from the customer-engineering manuals: tape speed, recording density, the gap between records, and rewind. Reels turn at `speed / circumference`, so a full file reel and a nearly empty machine reel do not match. Vacuum-column loops drift and then jump as the reel clutches catch up. A clock in the corner counts machine seconds, not the time on your watch.

The sort itself is separate from the drawing. Balanced, polyphase, and cascade merges are plain TypeScript, checked with Vitest, and the picture only plays the trace.

![Six 729 IV drives mid-merge](docs/images/hero.png)

## Run it

```bash
npm install
npm run dev
```

Open the URL Vite prints. Choose the transport (726, 727, 729 II, 729 IV), the number of drives (3–6), the record count, how many records fit in memory, and the algorithm. **Run** plays the machine clock, **Step** advances one tape motion, and the bars under Compare are the same file timed three ways.

The demo reel, about fifty seconds, with captions:

```text
http://localhost:5173/?demo=1
```

Square framing, 1080×1080, for a different crop:

```text
http://localhost:5173/?demo=1&aspect=square
```

Sound is off until you turn it on. It is a filtered noise bed, not a recording of a tape unit.

## What the demo does

1. Lamp test, then the payroll file: employee numbers out of order on tape unit 1.
2. The 729 IV numbers: 112.5 inches per second, 556 characters per inch, a ¾-inch gap. An 80-character card image is shorter than that gap, so most of each block is start and stop.
3. Memory sorts six records at a time and writes runs across three of the six drives.
4. A balanced merge. Three drives read, three write, then they swap. The drive that holds the lowest employee number is the one that moves.
5. The sorted reel is listed as a payroll register.
6. The same file, timed as a balanced merge, a polyphase merge, and a cascade merge.

## Record

```bash
npm run build
npm run record
```

That serves the production build, writes `artifacts/still-hero.png`, `artifacts/still-rewind.png`, `artifacts/still-printout.png`, and `artifacts/still-square.png`, and records `artifacts/demo-16x9.webm`. If `ffmpeg` is installed it also writes `artifacts/demo-16x9.mp4`. Playwright downloads Chromium on first use (`npx playwright install chromium` if the browser is missing).

```bash
ASPECT=square npm run record
```

records 1080×1080 to `artifacts/demo-square.webm`.

## Tests

```bash
npm test
npm run typecheck
npm run build
```

GitHub Actions runs those three on every push.

## History, in one screen

The 726 (announced 1952) moved half-inch tape at 75 inches per second and 100 characters per inch. The 727, the tape unit of the 702 and 705, doubled the density to 200 and kept 75 inches per second: 15,000 characters per second, with a ¾-inch gap so the tape could start and stop. The 729 IV kept the half-inch tape and the ¾-inch gap and raised the speed to 112.5 inches per second, at 200 or 556 characters per inch. A payroll file — the kind of job the 705 booklet walks through — is what the drives are sorting.

Sources, the arithmetic, and the things that are only a display assumption (hub radius, column length on screen) are in [docs/HISTORY.md](docs/HISTORY.md).
