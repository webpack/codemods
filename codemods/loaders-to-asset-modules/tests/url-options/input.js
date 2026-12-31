module.exports = {
  module: {
    rules: [
      { test: /\.a$/, use: [{ loader: "url-loader", options: { mimetype: "image/png", encoding: "base64" } }] },
      { test: /\.b$/, use: [{ loader: "url-loader", options: { limit: 100, mimetype: "font/woff", encoding: false, name: "[name].[ext]" } }] },
      { test: /\.c$/, use: [{ loader: "url-loader", options: { limit: 100, fallback: "file-loader" } }] },
      { test: /\.d$/, use: [{ loader: "url-loader", options: { limit: 100, name: "a/[name].[ext]", fallback: { loader: require.resolve("file-loader"), options: { name: "b/[name].[ext]" } } } }] },
    ],
  },
};
