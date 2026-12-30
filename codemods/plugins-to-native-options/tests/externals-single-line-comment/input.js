const nodeExternals = require("webpack-node-externals");

module.exports = { externals: [nodeExternals({ modulesDir: "../node_modules" })] };
