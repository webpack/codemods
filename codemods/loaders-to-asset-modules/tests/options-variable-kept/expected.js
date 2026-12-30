export const options = { limit: 100 };
const shared = { name: "[name].[ext]" };

export default {
  module: {
    rules: [
      { test: /\.a$/, type: "asset", parser: { dataUrlCondition: { maxSize: 100 } } },
      { test: /\.b$/, type: "asset/resource", generator: { filename: "[name][ext]" } },
      { test: /\.c$/, loader: "responsive-loader", options: shared },
    ],
  },
};
