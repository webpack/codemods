module.exports = {
  module: {
    rules: [
      { test: /\.png$/, loader: 'url-loader?limit=10000&name=img/[name].[hash:6].[ext]' },
      { test: /\.jpg$/, use: ['file-loader?name=[name].[ext]&outputPath=img/'] },
      { test: /\.gif$/, use: 'url-loader?{"limit":2048}' },
      { test: /\.svg$/, use: 'url-loader?limit=false' },
      { test: /\.ttf$/, use: 'file-loader?-esModule' },
    ],
  },
};
