import Worker from "./file.worker.js";

createPool(Worker);
export const workers = { Worker, first: new Worker() };
export { Worker };
