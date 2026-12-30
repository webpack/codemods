module.exports = {
  target: "node",
  externalsPresets: { nodeModules: true, node: true }, // in order to ignore built-in modules like path, fs, etc.
  // in order to ignore all modules in node_modules folder
  mode: "production",
};
