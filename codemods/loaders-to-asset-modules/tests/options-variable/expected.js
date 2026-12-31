const base = { esModule: false };


const fontName = "fonts/[name].[ext]";


module.exports = {
  module: {
    rules: [
      { test: /\.png$/, type: "asset", parser: { dataUrlCondition: { maxSize: 8192 } }, generator: { filename: "images/[name][ext]" } },
      { test: /\.gif$/, type: "asset", parser: { dataUrlCondition: { maxSize: 100 } }, generator: { filename: "images/[name][ext]" } },
      { test: /\.woff$/, type: "asset/resource", generator: { filename: "[name][ext]" } },
      { test: /\.eot$/, type: "asset/resource", generator: { filename: "fonts/[name][ext]" } },
      { test: /\.ttf$/, type: "asset/resource", generator: { filename: "[name][ext]" } },
    ],
  },
};
