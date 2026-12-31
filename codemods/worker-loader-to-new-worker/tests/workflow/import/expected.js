import React from "react";

const worker = new Worker(new URL("./file.worker.js", import.meta.url));
worker.postMessage({ a: 1 });

export const start = () => new Worker(new URL("./file.worker.js", import.meta.url));
