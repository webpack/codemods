const limit = process.env.INLINE_LIMIT || 10000;

module.exports = {
  module: {
    rules: [
      { test: /\.a$/, type: "asset", parser: { dataUrlCondition: { maxSize: Number(limit) } } },
      { test: /\.b$/, type: "asset", parser: { dataUrlCondition: { maxSize: Number(limit) } } },
      { test: /\.c$/, type: "asset", parser: { dataUrlCondition: { maxSize: Number(process.env.LIMIT || "8192") } } },
      { test: /\.d$/, type: "asset", parser: { dataUrlCondition: { maxSize: isProd ? 8192 : -1 } } },
      { test: /\.e$/, type: "asset", parser: { dataUrlCondition: { maxSize: isProd ? Infinity : 1000 } } },
    ],
  },
};
