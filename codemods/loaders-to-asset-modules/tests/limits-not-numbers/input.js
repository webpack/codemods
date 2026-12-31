const limit = process.env.INLINE_LIMIT || 10000;

module.exports = {
  module: {
    rules: [
      { test: /\.a$/, use: { loader: "url-loader", options: { limit } } },
      { test: /\.b$/, use: { loader: "url-loader", options: { limit: limit } } },
      { test: /\.c$/, use: { loader: "url-loader", options: { limit: process.env.LIMIT || "8192" } } },
      { test: /\.d$/, use: { loader: "url-loader", options: { limit: isProd ? 8192 : false } } },
      { test: /\.e$/, use: { loader: "url-loader", options: { limit: isProd ? true : 1000 } } },
    ],
  },
};
