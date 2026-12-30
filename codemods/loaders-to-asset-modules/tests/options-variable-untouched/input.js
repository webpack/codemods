const changed = { name: "[name].[ext]" };
changed.name = "x.[ext]";

const shared = { name: "[name].[ext]" };
if (isProd) Object.assign(shared, { publicPath: "/cdn/" });

let replaced = { name: "[name].[ext]" };
replaced = {};

module.exports = {
  module: {
    rules: [
      { test: /\.a$/, loader: "file-loader", options: changed },
      { test: /\.b$/, loader: "file-loader", options: { ...shared } },
      { test: /\.c$/, loader: "file-loader", options: replaced },
      { test: /\.d$/, loader: "file-loader", options: importedOptions },
      { test: /\.e$/, loader: "file-loader", options: { ...getOptions() } },
    ],
  },
};
