module.exports = {
  output: { assetModuleFilename: "assets/[name][ext]" },
  module: {
    rules: [
      { test: /\.png$/, type: "asset/resource", generator: { filename: "[contenthash][ext]" } },
      { test: /\.jpg$/, type: "asset", parser: { dataUrlCondition: { maxSize: 100 } }, generator: { filename: "[contenthash][ext]" } },
      { test: /\.gif$/, type: "asset/resource", generator: { filename: "[name][ext]" } },
    ],
  },
};
