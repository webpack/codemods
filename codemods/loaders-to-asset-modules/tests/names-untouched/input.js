module.exports = {
  module: {
    rules: [
      { test: /\.a$/, loader: "file-loader", options: { name: "[folder]/[name].[ext]" } },
      { test: /\.b$/, loader: "file-loader", options: { name: "[sha512:hash:base64:7].[ext]" } },
      { test: /\.c$/, loader: "file-loader", options: { name: "[name]-[ext]" } },
      { test: /\.d$/, loader: "file-loader", options: { name: "[1].[ext]", regExp: /(\w+)$/ } },
      { test: /\.e$/, loader: "file-loader", options: { name: (file) => file } },
      { test: /\.f$/, loader: "file-loader", options: { name: getName() } },
      { test: /\.g$/, loader: "file-loader", options: { name() { return "x"; } } },
      { test: /\.h$/, loader: "file-loader", options: { name: "/[name].[ext]" } },
      { test: /\.i$/, loader: "file-loader", options: { name: "[emoji].[ext]" } },
    ],
  },
};
