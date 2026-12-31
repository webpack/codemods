module.exports = {
  module: {
    rules: [
      { test: /\.png$/, type: 'asset', parser: { dataUrlCondition: { maxSize: 10000 } }, generator: { filename: 'img/[name].[hash:6][ext]' } },
      { test: /\.jpg$/, type: 'asset/resource', generator: { filename: 'img/[name][ext]' } },
      { test: /\.gif$/, type: 'asset', parser: { dataUrlCondition: { maxSize: 2048 } } },
      { test: /\.svg$/, type: 'asset/resource' },
      { test: /\.ttf$/, use: 'file-loader?-esModule' },
    ],
  },
};
