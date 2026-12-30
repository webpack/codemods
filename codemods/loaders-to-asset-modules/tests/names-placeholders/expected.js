module.exports = {
  module: {
    rules: [
      { test: /\.a$/, type: "asset/resource", generator: { filename: ({ module }) => `${module.nameForCondition().split(/[\\/]/).at(-2)}/[name][ext]` } },
      { test: /\.b$/, type: "asset/resource", generator: { filename: ({ module }) => `img/${module.nameForCondition().split(/[\\/]/).at(-2)}-[name][ext]` } },
      { test: /\.c$/, type: "asset/resource", generator: { filename: "[hash:base64:8][ext]" } },
      { test: /\.d$/, type: "asset/resource", generator: { filename: "[contenthash:8][ext]" } },
      { test: /\.e$/, type: "asset/resource", generator: { filename: "[hash:base62][ext]" } },
      { test: /\.f$/, type: "asset/resource", generator: { filename: ({ module }) => `${module.nameForCondition().match(/\/([a-z0-9]+)\/[a-z0-9]+\.png$/i)?.[1] ?? "[1]"}-[name][ext]` } },
      { test: /\.g$/, type: "asset/resource", generator: { filename: ({ module }) => `${module.nameForCondition().match(new RegExp("/(\\w+)/"))?.[1] ?? "[1]"}[ext]` } },
    ],
  },
};
