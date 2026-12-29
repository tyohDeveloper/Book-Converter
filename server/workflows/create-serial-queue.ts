export type SerialQueue = <T>(task: () => Promise<T>) => Promise<T>;

/** Runs tasks in order, each after the previous one has settled. */
export function createSerialQueue(): SerialQueue {
  let tail: Promise<unknown> = Promise.resolve();
  return (task) => {
    const run = tail.then(task);
    tail = run.catch(() => null);
    return run;
  };
}
