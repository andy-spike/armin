const TASK_GAP_MS = 120;

export function runInSteps(tasks: (() => void)[], delayMs: number) {
  const queue = [...tasks];
  const next = () => {
    queue.shift()?.();
    if (queue.length > 0) timer = setTimeout(next, TASK_GAP_MS);
  };
  let timer = setTimeout(next, delayMs);
  return () => clearTimeout(timer);
}
