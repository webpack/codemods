const inlineLimit = parseInt(process.env.IMAGE_INLINE_SIZE_LIMIT || "10000");
const isProd = process.env.NODE_ENV === "production";

module.exports = {
  module: {
    rules: [
      { test: /\.a$/, use: { loader: "url-loader", options: { limit: inlineLimit } } },
      { test: /\.b$/, use: { loader: "url-loader", options: { limit: "8192" } } },
      { test: /\.c$/, use: { loader: "url-loader", options: { limit: 10 * 1024 } } },
      { test: /\.d$/, use: { loader: "url-loader", options: { limit: isProd ? 8192 : 1 } } },
      { test: /\.e$/, use: { loader: "url-loader", options: { limit: true, name: "[name].[ext]" } } },
      { test: /\.f$/, use: { loader: "url-loader", options: { limit: false, name: "[name].[ext]" } } },
      { test: /\.g$/, use: { loader: "url-loader", options: { limit: Infinity } } },
      { test: /\.h$/, use: { loader: "url-loader", options: { limit: 0 } } },
    ],
  },
};
