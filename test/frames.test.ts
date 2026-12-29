import assert from "node:assert/strict";
import test from "node:test";
import { setActive } from "../src/animals/frames";

test("visible animals share a frame and stop when hidden or removed", (t) => {
  const page = Object.assign(new EventTarget(), { hidden: false });
  const pending = new Map<number, FrameRequestCallback>();
  let id = 0;
  const errors: unknown[] = [];
  const clock = {
    reportError: (error: unknown) => errors.push(error),
    document: page,
    requestAnimationFrame(callback: FrameRequestCallback) {
      pending.set(++id, callback);
      return id;
    },
    cancelAnimationFrame(handle: number) {
      pending.delete(handle);
    },
  };
  for (const [key, value] of Object.entries(clock)) {
    const original = Object.getOwnPropertyDescriptor(globalThis, key);
    Object.defineProperty(globalThis, key, { configurable: true, value });
    t.after(() => {
      if (original) Object.defineProperty(globalThis, key, original);
      else Reflect.deleteProperty(globalThis, key);
    });
  }
  function frame(now: number) {
    assert.equal(pending.size, 1);
    const [[handle, callback]] = pending;
    pending.delete(handle);
    callback(now);
  }

  const owl: number[] = [],
    cat: number[] = [];
  const first = (now: number) => owl.push(now);
  const second = (now: number) => cat.push(now);
  setActive(first, true);
  setActive(second, true);
  setActive(first, true);
  frame(10);
  frame(18);
  page.hidden = true;
  page.dispatchEvent(new Event("visibilitychange"));
  assert.equal(pending.size, 0);
  setActive(first, false);
  page.hidden = false;
  page.dispatchEvent(new Event("visibilitychange"));
  frame(600);
  assert.deepEqual(owl, [10, 18]);
  assert.deepEqual(cat, [10, 18, 600]);
  const failure = new Error("failed pose");
  const broken = () => {
    throw failure;
  };
  setActive(broken, true);
  setActive(first, true);
  frame(608);
  assert.deepEqual(errors, [failure]);
  assert.equal(owl.at(-1), 608);
  setActive(broken, false);
  setActive(first, false);
  setActive(second, false);
  assert.equal(pending.size, 0);
});
