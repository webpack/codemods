module.exports = {
  target: "node",
  externalsPresets: { nodeModules: { allowlist: [
    "a",
  ] } },
  resolve: {
    extensions: [".ts", ".js"],
    tsconfig: true,
  },
};
