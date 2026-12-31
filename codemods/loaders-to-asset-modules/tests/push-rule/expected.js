module.exports = {
  webpack(config, { isServer }) {
    config.module.rules.push({
      test: /\.png$/,
      type: 'asset/resource',
      generator: { filename: '[name]-[hash][ext]', outputPath: 'static/images/', publicPath: '/_next/static/images/', emit: !isServer },
    });
    return config;
  },
};
