const cdn = "https://cdn.example.com";
const isProd = process.env.NODE_ENV === "production";

module.exports = {
  module: {
    rules: [
      { test: /\.a$/, loader: "file-loader", options: { outputPath: "./img" } },
      { test: /\.b$/, loader: "file-loader", options: { publicPath: "/static" } },
      { test: /\.c$/, loader: "file-loader", options: { name: "[name].[ext]", outputPath: "img", publicPath: "/static/img/" } },
      { test: /\.d$/, loader: "file-loader", options: { publicPath: isProd ? "https://cdn.example.com" : "/" } },
      { test: /\.e$/, loader: "file-loader", options: { publicPath: `${cdn}/img` } },
      { test: /\.f$/, loader: "file-loader", options: { publicPath: "", outputPath: "" } },
      { test: /\.g$/, loader: "file-loader", options: { name: "[name].[ext]", outputPath: "../shared" } },
      { test: /\.h$/, loader: "file-loader", options: { emitFile: false } },
      { test: /\.i$/, loader: "file-loader", options: { emitFile: isProd, esModule: false } },
      { test: /\.j$/, loader: "file-loader", options: { context: "src", name: "[name].[ext]" } },
    ],
  },
};
