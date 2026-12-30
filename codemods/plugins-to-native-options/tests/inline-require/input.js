module.exports = {
  externals: [require("webpack-node-externals")()],
  resolve: {
    plugins: [new (require("tsconfig-paths-webpack-plugin").TsconfigPathsPlugin)()],
  },
};
