import ImageWorker from "./image.worker";

export const pool = createPool(ImageWorker);
export const single: ImageWorker = new ImageWorker();
