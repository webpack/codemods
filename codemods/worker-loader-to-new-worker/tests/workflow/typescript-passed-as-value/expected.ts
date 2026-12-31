const ImageWorker = function () {
  return new Worker(new URL("./image.worker", import.meta.url));
} as unknown as new () => Worker;

export const pool = createPool(ImageWorker);
export const single: Worker = new ImageWorker();
