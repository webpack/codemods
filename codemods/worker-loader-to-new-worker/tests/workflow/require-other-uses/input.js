const first = require("./first.worker.js"), other = require("./other.js");

module.exports = {
  HashWorker: require("./hash.worker.js").default,
  first: new first.default(),
  mixed: require("./mixed.worker.js"),
  other,
};
