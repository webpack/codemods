module.exports = (config) => {
  config.plugins.push(new (require("webpack-manifest-plugin").WebpackManifestPlugin)({ publicPath: "" }));
  return config;
};
