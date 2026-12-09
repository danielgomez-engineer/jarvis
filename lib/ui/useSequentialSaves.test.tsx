// JV-2: reorder saves go out one at a time, and only the newest one of each thing decides the screen (ORD-08)
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { useSequentialSaves } from "@/lib/ui/useSequentialSaves";

// A hook only runs inside a component: render one once, on the server, and keep what the hook returned.
// Enough here because the hook keeps everything in refs and its functions never change between renders.
function renderHookOnce<T>(hook: () => T): T {
  let value: T | undefined;
  function Probe() {
    value = hook();
    return null;
  }
  renderToStaticMarkup(<Probe />);
  return value as T;
}

// A request whose answer the test decides when to give
function deferred<T = string>() {
  let resolve!: (value: T) => void;
  let reject!: (error: Error) => void;
  const promise = new Promise<T>((res, rej) => {
    resolve = res;
    reject = rej;
  });
  return { promise, resolve, reject };
}

// Lets every promise that is already able to move on do it
const flush = () => new Promise((resolve) => setTimeout(resolve, 0));

describe("useSequentialSaves", () => {
  it("sends the next save only after the previous one has its answer", async () => {
    const { run } = renderHookOnce(useSequentialSaves);
    const first = deferred();
    const sent: string[] = [];

    run("cell", () => (sent.push("first"), first.promise));
    run("cell", () => (sent.push("second"), Promise.resolve("ok")));
    await flush();

    expect(sent).toEqual(["first"]);

    first.resolve("ok");
    await flush();

    expect(sent).toEqual(["first", "second"]);
  });

  it("gives each caller its own answer", async () => {
    const { run } = renderHookOnce(useSequentialSaves);

    const saved = await run("cell", () => Promise.resolve({ ids: [2, 1] }));

    expect(saved.result).toEqual({ ids: [2, 1] });
  });

  // Two quick clicks on "Bajar": the first answer must not put back an older order on the screen
  it("tells only the newest save of the same thing that it is the newest", async () => {
    const { run } = renderHookOnce(useSequentialSaves);

    const older = run("cell-1", () => Promise.resolve("old"));
    const newer = run("cell-1", () => Promise.resolve("new"));

    expect((await older).isNewest).toBe(false);
    expect((await newer).isNewest).toBe(true);
  });

  it("never lets two different things replace each other", async () => {
    const { run } = renderHookOnce(useSequentialSaves);

    const cell = run("cell-1", () => Promise.resolve("ok"));
    const areas = run("areas", () => Promise.resolve("ok"));

    expect((await cell).isNewest).toBe(true);
    expect((await areas).isNewest).toBe(true);
  });

  it("keeps the line moving after a save that fails", async () => {
    const { run } = renderHookOnce(useSequentialSaves);

    const failed = run("cell", () => Promise.reject(new Error("offline")));
    const next = run("cell", () => Promise.resolve("ok"));

    await expect(failed).rejects.toThrow("offline");
    expect((await next).result).toBe("ok");
  });

  // A page load waits for it, so it never reads an order that is still being saved
  it("settled waits for every save sent so far, even a failed one", async () => {
    const { run, settled } = renderHookOnce(useSequentialSaves);
    const slow = deferred();
    let done = false;

    run("cell", () => slow.promise).catch(() => undefined);
    run("cell", () => Promise.reject(new Error("offline"))).catch(() => undefined);
    settled().then(() => (done = true));
    await flush();

    expect(done).toBe(false);

    slow.resolve("ok");
    await flush();

    expect(done).toBe(true);
  });

  // JV-3: logout waits again while this changes, so it must change only when a save joins the line
  it("settled gives the same promise until a new save joins the line", () => {
    const { run, settled } = renderHookOnce(useSequentialSaves);
    const before = settled();

    expect(settled()).toBe(before);

    run("cell", () => Promise.resolve("ok"));

    expect(settled()).not.toBe(before);
  });
});
