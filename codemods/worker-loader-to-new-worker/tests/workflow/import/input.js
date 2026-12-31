import React from "react";
import Worker from "./file.worker.js";

const worker = new Worker();
worker.postMessage({ a: 1 });

export const start = () => new Worker();
