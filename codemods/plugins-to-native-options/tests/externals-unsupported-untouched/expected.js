const nodeExternals = require("webpack-node-externals");

module.exports = [
  { externals: [nodeExternals({ modulesFromFile: true })] },
  { externals: [nodeExternals({ importType: "module" })] },
  { output: { module: true }, externals: [nodeExternals({ importType: "commonjs" })] },
  { externals: [nodeExternals({ includeAbsolutePaths: true })] },
  { externals: [nodeExternals({ allowlist })] },
  { externals: [nodeExternals({ allowlist: getAllowlist() })] },
  { externals: [nodeExternals({ ...shared })] },
  { externals: [nodeExternals(options)] },
  { externals: [isServer && nodeExternals()] },
  { externals: [nodeExternals(), nodeExternals({ allowlist: ["a"] })] },
  { ...common, externals: [nodeExternals()] },
  { externalsPresets, externals: [nodeExternals()] },
  { externalsPresets: { nodeModules: false }, externals: [nodeExternals()] },
];
