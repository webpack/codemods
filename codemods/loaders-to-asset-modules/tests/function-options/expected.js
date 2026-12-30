const path = require("path");
const cdn = "https://cdn.example.com";

function fileName(file) {
  return file.includes("legacy") ? "old/[name].[ext]" : "[name].[contenthash:8].[ext]";
}

module.exports = {
  module: {
    rules: [
      {
        test: /\.a$/,
        type: "asset/resource",
        generator: { filename: ({ module }) => "static/" + ((function (file) {
            if (file.includes("icons")) return "icons/[name][ext]";
            return "[contenthash][ext]";
          })(module.nameForCondition())) },
      },
      { test: /\.b$/, type: "asset/resource", generator: { filename: ({ module }) => fileName(module.nameForCondition()).replaceAll(".[ext]", "[ext]") } },
      { test: /\.c$/, type: "asset/resource", generator: { filename: ({ module }) => ((file, query) => (query ? "q/[name][ext]" : "[name][ext]"))(undefined, module.resourceResolveData.query || undefined) } },
      { test: /\.d$/, type: "asset/resource", generator: { filename: ({ module }) => ((url, resourcePath) => (/icons/.test(resourcePath) ? `icons/${url}` : path.join("img", url)))("[name][ext]", module.nameForCondition()) } },
      { test: /\.e$/, type: "asset/resource", generator: { publicPath: () => ((url) => `${cdn}/${url}`)("") } },
      { test: /\.f$/, type: "asset/resource", generator: { outputPath: () => ((url) => path.join("img", url))(""), publicPath: ({ module }) => ((url, resourcePath) => (resourcePath.includes("x") ? "/x/" + url : "/y/" + url))("", module.nameForCondition()) } },
      { test: /\.g$/, type: "asset/resource", generator: { filename: ({ module }) => ((url, file, context) => `${path.relative(context, path.dirname(file))}/${url}`)("[contenthash][ext]", module.nameForCondition(), __dirname) } },
      { test: /\.h$/, type: "asset/inline", generator: { dataUrl: (content) => toDataUri(content.toString()) } },
      { test: /\.i$/, type: "asset", parser: { dataUrlCondition: { maxSize: 100 } }, generator: { dataUrl: (content, { module }) => ((content, mimetype, encoding, resourcePath) => `data:${mimetype};${encoding},${resourcePath}`)(undefined, "image/png", "base64", module.nameForCondition()) } },
    ],
  },
};
