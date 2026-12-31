const HashWorker = require("./hash.worker.js").default;
const Other = require('./other.worker.js');

module.exports = () => [new HashWorker(), new Other(), new (require("./third.worker.js"))()];
