// A visitor's clock can be wrong by more than a phase; the round's deadlines are network time. The
// offset is taken from the mirror node and only applied when the gap is large.

const toleranceSec = 30;
const resyncMs = 60_000;

let offsetSec = 0;
let syncedAt = 0;

export function offsetFor(networkSec: number, localSec: number) {
  const skew = Math.round(networkSec - localSec);
  return Math.abs(skew) > toleranceSec ? skew : 0;
}

export const nowSec = () => Date.now() / 1000 + offsetSec;

export async function syncClock(readNetworkSec: () => Promise<number>) {
  if (Date.now() - syncedAt < resyncMs) return;
  syncedAt = Date.now();
  try {
    const networkSec = await readNetworkSec();
    if (!Number.isFinite(networkSec)) throw new Error("no network time");
    offsetSec = offsetFor(networkSec, Date.now() / 1000);
  } catch {
    syncedAt = 0;
  }
}
