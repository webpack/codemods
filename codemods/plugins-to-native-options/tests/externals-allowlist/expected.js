module.exports = {
  externalsPresets: { nodeModules: { allowlist: [
    "lodash/get",
    /^@acme\//,
    (request) => request.endsWith(".css"),
  ] } },
};
