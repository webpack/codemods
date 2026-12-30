export default {
  module: {
    rules: [
      { test: /\.png$/, use: ['file-loader'] },
      { test: /\.svg$/, use: [{ loader: import.meta.resolve('url-loader') }] },
      { test: /\.md$/, loader: 'raw-loader', options: { esModule: false } },
    ],
  },
};
