module.exports = {
  externals: [{ fsevents: "commonjs fsevents" }, /^aws-sdk/],
  externalsPresets: { nodeModules: { allowlist: ["a"] } },
  externalsType: "commonjs",
};
