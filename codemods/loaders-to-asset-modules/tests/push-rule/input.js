module.exports = {
  webpack(config, { isServer }) {
    config.module.rules.push({
      test: /\.png$/,
      use: {
        loader: 'file-loader',
        options: {
          publicPath: '/_next/static/images/',
          outputPath: 'static/images/',
          name: '[name]-[hash].[ext]',
          emitFile: !isServer,
        },
      },
    });
    return config;
  },
};
