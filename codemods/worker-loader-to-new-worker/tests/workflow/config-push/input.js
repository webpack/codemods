module.exports = {
  webpack: (config, { isServer }) => {
    config.module.rules.push({
      test: /\.worker\.js$/,
      loader: "worker-loader",
    });

    return config;
  },
};
