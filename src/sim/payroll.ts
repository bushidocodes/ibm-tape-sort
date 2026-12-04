import type { PayrollRecord } from "./types";

const FIRST = [
  "MARTHA", "EDWIN", "ROSA", "CARL", "HELEN", "FRANK", "ALICE", "GEORGE",
  "DORIS", "HAROLD", "RUTH", "LOUIS", "ANNA", "WALTER", "IRENE", "JOSEPH",
  "BETTY", "ARTHUR", "MARIE", "HENRY", "VIRGINIA", "RAYMOND", "FLORENCE", "EARL",
];

const LAST = [
  "ALDEN", "BAKER", "COLLINS", "DALY", "ENGEL", "FARRELL", "GRIMM", "HOYT",
  "IVERS", "KEANE", "LANG", "MORSE", "NOLAN", "ODELL", "PIKE", "QUINN",
  "REED", "SHAW", "TRASK", "UNDERWOOD", "VOSS", "WALSH", "YATES", "ZIMMER",
];

const DEPTS = ["PAYRL", "PLANT", "SALES", "ACCTG", "SHIPG", "MAINT"];

export function mulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function makePayroll(count: number, seed = 195705): PayrollRecord[] {
  const rng = mulberry32(seed);
  const nums = Array.from({ length: count }, (_, i) => 1001 + i);
  for (let i = nums.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    const tmp = nums[i];
    nums[i] = nums[j];
    nums[j] = tmp;
  }
  const records: PayrollRecord[] = [];
  for (let i = 0; i < count; i++) {
    const hours = Math.round((32 + rng() * 16) * 10) / 10;
    const rateCents = 145 + Math.floor(rng() * 220);
    records.push({
      emp: nums[i],
      name: `${LAST[i % LAST.length]}, ${FIRST[(i * 5) % FIRST.length]}`,
      dept: DEPTS[i % DEPTS.length],
      hours,
      rateCents,
    });
  }
  return records;
}

export function grossCents(record: PayrollRecord): number {
  return Math.round(record.hours * record.rateCents);
}

export function compareRecords(a: PayrollRecord, b: PayrollRecord): number {
  if (a.emp !== b.emp) return a.emp - b.emp;
  if (a.name !== b.name) return a.name < b.name ? -1 : 1;
  return 0;
}

export function isSorted(records: PayrollRecord[]): boolean {
  for (let i = 1; i < records.length; i++) {
    if (compareRecords(records[i - 1], records[i]) > 0) return false;
  }
  return true;
}

export function sameMultiset(a: PayrollRecord[], b: PayrollRecord[]): boolean {
  if (a.length !== b.length) return false;
  const key = (r: PayrollRecord) => `${r.emp}|${r.name}|${r.dept}|${r.hours}|${r.rateCents}`;
  const left = a.map(key).sort();
  const right = b.map(key).sort();
  return left.every((value, i) => value === right[i]);
}
