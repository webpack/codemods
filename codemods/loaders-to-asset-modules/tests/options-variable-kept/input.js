export const options = { limit: 100 };
const shared = { name: "[name].[ext]" };

export default {
  module: {
    rules: [
      { test: /\.a$/, loader: "url-loader", options },
      { test: /\.b$/, loader: "file-loader", options: shared },
      { test: /\.c$/, loader: "responsive-loader", options: shared },
    ],
  },
};
