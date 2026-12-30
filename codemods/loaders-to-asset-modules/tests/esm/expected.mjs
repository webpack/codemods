export default {
  module: {
    rules: [
      { test: /\.png$/, type: 'asset/resource' },
      { test: /\.svg$/, type: 'asset/inline' },
      { test: /\.md$/, type: 'asset/source' },
    ],
  },
};
