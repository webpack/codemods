module.exports = {
  module: {
    rules: [
      { test: /\.a$/, type: "asset/inline", generator: { dataUrl: { mimetype: "image/png" } } },
      { test: /\.b$/, type: "asset", parser: { dataUrlCondition: { maxSize: 100 } }, generator: { dataUrl: { mimetype: "font/woff", encoding: false }, filename: "[name][ext]" } },
      { test: /\.c$/, type: "asset", parser: { dataUrlCondition: { maxSize: 100 } } },
      { test: /\.d$/, type: "asset", parser: { dataUrlCondition: { maxSize: 100 } }, generator: { filename: "b/[name][ext]" } },
    ],
  },
};
