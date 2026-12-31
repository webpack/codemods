module.exports = {
  module: {
    rules: [
      { test: /\.a$/, loader: "file-loader", options: { name: "[folder]/[name].[ext]" } },
      { test: /\.b$/, loader: "file-loader", options: { name: "[folder]-[name].[ext]", outputPath: "img" } },
      { test: /\.c$/, loader: "file-loader", options: { name: "[md5:hash:base64:8].[ext]" } },
      { test: /\.d$/, loader: "file-loader", options: { name: "[sha512:contenthash:hex:8].[ext]" } },
      { test: /\.e$/, loader: "file-loader", options: { name: "[hash:base62].[ext]" } },
      { test: /\.f$/, loader: "file-loader", options: { name: "[1]-[name].[ext]", regExp: /\/([a-z0-9]+)\/[a-z0-9]+\.png$/i } },
      { test: /\.g$/, loader: "file-loader", options: { name: "[1].[ext]", regExp: "/(\\w+)/" } },
    ],
  },
};
