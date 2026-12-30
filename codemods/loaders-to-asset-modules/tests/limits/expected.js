const inlineLimit = parseInt(process.env.IMAGE_INLINE_SIZE_LIMIT || "10000");
const isProd = process.env.NODE_ENV === "production";

module.exports = {
  module: {
    rules: [
      { test: /\.a$/, type: "asset", parser: { dataUrlCondition: { maxSize: inlineLimit } } },
      { test: /\.b$/, type: "asset", parser: { dataUrlCondition: { maxSize: 8192 } } },
      { test: /\.c$/, type: "asset", parser: { dataUrlCondition: { maxSize: 10 * 1024 } } },
      { test: /\.d$/, type: "asset", parser: { dataUrlCondition: { maxSize: isProd ? 8192 : 1 } } },
      { test: /\.e$/, type: "asset/inline" },
      { test: /\.f$/, type: "asset/resource", generator: { filename: "[name][ext]" } },
      { test: /\.g$/, type: "asset", parser: { dataUrlCondition: { maxSize: Infinity } } },
      { test: /\.h$/, type: "asset", parser: { dataUrlCondition: { maxSize: 0 } } },
    ],
  },
};
