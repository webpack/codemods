const nodeExternals = require("webpack-node-externals");

module.exports = {
  externals: [
    nodeExternals(),
    nodeExternals({ modulesDir: "../../node_modules", additionalModuleDirs: ["../node_modules"] }),
  ],
};
