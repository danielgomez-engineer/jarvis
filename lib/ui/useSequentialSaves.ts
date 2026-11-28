import { useCallback, useRef } from "react";

//=====JV-1 (U2.6.3): SAVES THAT MUST REACH THE SERVER IN THE ORDER THEY WERE MADE=====
// Each reorder sends the WHOLE new order. Two quick clicks send two requests, and if the second one reached the
// database first, the first would overwrite it with an older order. So they go one at a time, like a line at a counter.
// Every caller also learns whether a newer save OF THE SAME THING (`key`: a cell, the area list) came after its own:
// only the newest one decides what the screen shows. Two different cells never replace each other.
// A save that throws doesn't stop the line: the next ones still go out.
export function useSequentialSaves() {
  const line = useRef<Promise<unknown>>(Promise.resolve());
  const newest = useRef(new Map<string, number>());

  const run = useCallback(<T,>(key: string, send: () => Promise<T>) => {
    const id = (newest.current.get(key) ?? 0) + 1;
    newest.current.set(key, id);
    const sent = line.current.then(send);
    line.current = sent.catch(() => undefined);
    return sent.then((result) => ({ result, isNewest: id === newest.current.get(key) }));
  }, []);

  // Resolves once every save sent so far has its answer (a page load waits for it, so it never reads an old order)
  const settled = useCallback(() => line.current, []);

  return { run, settled };
}
