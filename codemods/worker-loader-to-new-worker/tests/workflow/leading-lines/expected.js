// @ts-check

import "./b.css";
export default new Worker(new URL("./a.worker.js", import.meta.url));
