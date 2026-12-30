module.exports = {
  target: "node",
  externalsPresets: { nodeModules: true },
  resolve: {
    extensions: [".ts", ".js"],
    tsconfig: true,
  },
};
