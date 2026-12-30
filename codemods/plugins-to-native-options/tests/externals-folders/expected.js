module.exports = {
  // Review: removed modulesDir, additionalModuleDirs, webpack now externalizes every package it resolves inside a node_modules folder
  externalsPresets: { nodeModules: true },
};
