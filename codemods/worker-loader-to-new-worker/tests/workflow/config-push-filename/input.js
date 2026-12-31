module.exports = {
  webpack(config) {
    config.module.rules.push({
      test: /\.worker\.js$/,
      use: { loader: "worker-loader", options: { inline: true, name: "static/[hash].worker.js" } },
    });
    return config;
  },
};
