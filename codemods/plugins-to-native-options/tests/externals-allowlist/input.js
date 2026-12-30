const nodeExternals = require("webpack-node-externals");

module.exports = {
  externals: [
    nodeExternals({
      allowlist: [
        "lodash/get",
        /^@acme\//,
        (request) => request.endsWith(".css"),
      ],
      importType: "commonjs",
    }),
  ],
};
