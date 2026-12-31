const include = "/src";

module.exports = {
  module: { rules: [{ include, type: "asset/resource" }, { "test": /\.png$/, type: "asset/resource" }] },
};
