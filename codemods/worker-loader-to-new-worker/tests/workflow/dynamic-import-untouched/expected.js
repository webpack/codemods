export const load = () => import("./file.worker.js").then(({ default: Worker }) => new Worker());
