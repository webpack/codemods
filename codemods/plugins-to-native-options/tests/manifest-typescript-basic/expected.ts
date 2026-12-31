import webpack from "webpack";

const config: webpack.Configuration = {
  output: { publicPath: "/" },
  plugins: [new webpack.ManifestPlugin({
    // Review: images and other assets are now named by their path in the sources
    serialize: ({ assets }) => JSON.stringify(assets, (key, value) => value.file ?? value, 2),
  })],
};

export default config;
