module.exports = (env) => ({
  mode: env.mode,
  externalsPresets: { nodeModules: true },
});
