module.exports = (config) => {
  config.plugins.push(new (require("webpack").ManifestPlugin)({
    prefix: "",
    // Review: images and other assets are now named by their path in the sources
    serialize: ({ assets }) => JSON.stringify(assets, (key, value) => value.file ?? value, 2),
  }));
  return config;
};
