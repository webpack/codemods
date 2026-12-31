module.exports = {
  module: {
    rules: [
      // They look inside the name, which webpack passes before filling it in.
      { test: /\.a$/, loader: "file-loader", options: { outputPath: (url) => (url.endsWith(".png") ? `img/${url}` : url) } },
      { test: /\.b$/, loader: "file-loader", options: { outputPath: (url) => { const parts = url.split("."); return parts[0]; } } },
      // webpack adds the name after the public path.
      { test: /\.c$/, loader: "file-loader", options: { publicPath: (url) => `/x/${url}?v=1` } },
      { test: /\.d$/, loader: "file-loader", options: { publicPath: (url) => path.join("/x", url) } },
      { test: /\.e$/, loader: "file-loader", options: { publicPath: () => "/fixed.png" } },
      // The context isn't available.
      { test: /\.f$/, loader: "file-loader", options: { outputPath: (url, file, context) => `${path.relative(context, file)}/${url}` } },
      // Nor the type.
      { test: /\.g$/, loader: "url-loader", options: { generator: (content, mimetype) => `data:${mimetype},${content}` } },
      { test: /\.h$/, loader: "file-loader", options: { name() { return this.prefix; } } },
      { test: /\.i$/, loader: "file-loader", options: { name: async () => "x" } },
      { test: /\.j$/, loader: "file-loader", options: { postTransformPublicPath: (p) => p } },
    ],
  },
};
