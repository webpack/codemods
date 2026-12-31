const first = { default: function () { return new Worker(new URL("./first.worker.js", import.meta.url)); } }, other = require("./other.js");

module.exports = {
  HashWorker: function () { return new Worker(new URL("./hash.worker.js", import.meta.url)); },
  first: new first.default(),
  mixed: { default: function () { return new Worker(new URL("./mixed.worker.js", import.meta.url)); } },
  other,
};
