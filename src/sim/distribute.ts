/**
 * Perfect initial distributions.
 * Polyphase level n+1 from a descending level n = (a1+a2, a1+a3, …, a1+aP, a1).
 * Cascade level n+1 = (sum of all, sum of all but last, …, first alone).
 * Both recurrences are the ones traced in docs/HISTORY.md.
 */

export function polyphaseCounts(runCount: number, driveCount: number): number[] {
  const p = driveCount - 1;
  if (p < 1) return [];
  let a = [1, ...Array(p - 1).fill(0)];
  if (runCount <= 1) return a;
  while (sum(a) < runCount) {
    const next: number[] = [];
    for (let i = 1; i < p; i++) next.push(a[0] + a[i]);
    next.push(a[0]);
    a = next;
  }
  return a;
}

export function cascadeCounts(runCount: number, driveCount: number): number[] {
  const p = driveCount - 1;
  if (p < 1) return [];
  let a = [1, ...Array(p - 1).fill(0)];
  if (runCount <= 1) return a;
  while (sum(a) < runCount) {
    const next: number[] = [];
    for (let take = p; take >= 1; take--) {
      let partial = 0;
      for (let i = 0; i < take; i++) partial += a[i];
      next.push(partial);
    }
    a = next;
  }
  return a;
}

export function sum(values: number[]): number {
  return values.reduce((total, value) => total + value, 0);
}
