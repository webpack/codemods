let changing = 1000;
changing = false;

module.exports = {
  module: {
    rules: [
      { test: /\.a$/, use: { loader: "url-loader", options: { limit: changing } } },
      { test: /\.b$/, use: { loader: "url-loader", options: { limit: process.env.LIMIT } } },
      { test: /\.c$/, use: { loader: "url-loader", options: { limit: isProd && 8192 } } },
      { test: /\.d$/, use: { loader: "url-loader", options: { limit: getLimit() } } },
      { test: /\.e$/, use: { loader: "url-loader", options: { limit: config.limit || 1000 } } },
    ],
  },
};
