module.exports = {
  module: {
    rules: [
      { test: /\.a$/, loader: "file-loader", options: { name: "[name]-[ext]" } },
      { test: /\.b$/, loader: "file-loader", options: { name: "[emoji].[ext]" } },
      { test: /\.c$/, loader: "file-loader", options: { name: getName() } },
      { test: /\.d$/, loader: "file-loader", options: { name: importedName } },
      { test: /\.e$/, loader: "file-loader", options: { name: "/[name].[ext]" } },
      { test: /\.f$/, loader: "file-loader", options: { name: "[md5:hash:latin1:8].[ext]" } },
      { test: /\.g$/, loader: "file-loader", options: { name: "[1].[ext]" } },
      { test: /\.h$/, loader: "file-loader", options: { name: "[folder]/[name].[ext]", context: "src" } },
      { test: /\.i$/, loader: "file-loader", options: { name: (file) => `[emoji]-${file}` } },
    ],
  },
};
