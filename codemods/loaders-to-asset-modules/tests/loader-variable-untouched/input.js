const changed = { loader: "url-loader", options: { limit: 8192 } };
changed.options.limit = 1;

const passed = { loader: "url-loader" };
register(passed);

const first = { loader: "file-loader" };
const second = { loader: "url-loader" };

module.exports = {
  module: {
    rules: [
      { test: /\.a$/, use: changed },
      { test: /\.b$/, use: [passed] },
      { test: /\.c$/, use: [importedLoader] },
      { test: /\.d$/, use: [first, second] },
      { test: /\.e$/, use: getLoader() },
    ],
  },
};
