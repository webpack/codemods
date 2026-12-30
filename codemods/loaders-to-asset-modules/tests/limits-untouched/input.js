let changing = 1000;
changing = false;

module.exports = {
  module: {
    rules: [
      { test: /\.a$/, use: { loader: "url-loader", options: { limit: changing } } },
      { test: /\.b$/, use: { loader: "url-loader", options: { limit: process.env.LIMIT || 1000 } } },
      { test: /\.c$/, use: { loader: "url-loader", options: { limit: isProd ? 8192 : false } } },
      { test: /\.d$/, use: { loader: "url-loader", options: { limit: getLimit() } } },
    ],
  },
};
