const nodeExternals = require("webpack-node-externals");

module.exports = [
  { name: "client" },
  { name: "server", target: "node", externals: [nodeExternals()] },
];
