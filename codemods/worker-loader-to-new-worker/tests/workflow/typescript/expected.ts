let current: Worker | null = null;

export function start(): Worker {
  current ??= new Worker(new URL("./image.worker", import.meta.url));
  return current;
}
