import ImageWorker from "./image.worker";

let current: ImageWorker | null = null;

export function start(): ImageWorker {
  current ??= new ImageWorker();
  return current;
}
