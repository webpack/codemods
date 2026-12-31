const cdn = "https://cdn.example.com";
const isProd = process.env.NODE_ENV === "production";

module.exports = {
  module: {
    rules: [
      { test: /\.a$/, type: "asset/resource", generator: { filename: "img/[contenthash][ext]" } },
      { test: /\.b$/, type: "asset/resource", generator: { publicPath: "/static/" } },
      { test: /\.c$/, type: "asset/resource", generator: { filename: "[name][ext]", outputPath: "img", publicPath: "/static/img/" } },
      { test: /\.d$/, type: "asset/resource", generator: { publicPath: isProd ? "https://cdn.example.com/" : "/" } },
      { test: /\.e$/, type: "asset/resource", generator: { publicPath: `${cdn}/img/` } },
      { test: /\.f$/, type: "asset/resource" },
      { test: /\.g$/, type: "asset/resource", generator: { filename: "../shared/[name][ext]" } },
      { test: /\.h$/, type: "asset/resource", generator: { emit: false } },
      { test: /\.i$/, type: "asset/resource", generator: { emit: isProd } },
      { test: /\.j$/, type: "asset/resource", generator: { filename: "[name][ext]" } },
    ],
  },
};
