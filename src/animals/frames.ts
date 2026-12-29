// Share one display callback without sharing clocks or reducing the frame rate.
const active = new Set<FrameRequestCallback>();
let pending: number | undefined;

function draw(now: number) {
  pending = requestAnimationFrame(draw);
  for (const tick of active) {
    try {
      tick(now);
    } catch (error) {
      // Keep the same error isolation as independent browser callbacks.
      reportError(error);
    }
  }
}

function schedule() {
  if (active.size && !document.hidden) {
    pending ??= requestAnimationFrame(draw);
  } else if (pending !== undefined) {
    cancelAnimationFrame(pending);
    pending = undefined;
  }
}

export function setActive(tick: FrameRequestCallback, running: boolean) {
  if (active.has(tick) === running) return;
  if (running) {
    if (!active.size) document.addEventListener("visibilitychange", schedule);
    active.add(tick);
  } else {
    active.delete(tick);
    if (!active.size)
      document.removeEventListener("visibilitychange", schedule);
  }
  schedule();
}
