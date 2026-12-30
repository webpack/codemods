const nodeExternals = require('webpack-node-externals');
const TsconfigPathsPlugin = require('tsconfig-paths-webpack-plugin');

module.exports = [
  { "externals": [nodeExternals()], 'resolve': { 'plugins': [new TsconfigPathsPlugin()] } },
  { 'externals': [require('webpack-node-externals')()] },
];
