const workers = { default: function () { return new Worker(new URL("./file.worker.js", import.meta.url)); } };

export default new workers.default();
