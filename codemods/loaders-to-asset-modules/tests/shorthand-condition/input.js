const include = "/src";

module.exports = {
  module: { rules: [{ include, loader: "file-loader" }, { "test": /\.png$/, "use": { "loader": "file-loader" } }] },
};
