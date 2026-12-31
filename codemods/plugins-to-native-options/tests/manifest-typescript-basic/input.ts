import webpack from "webpack";
import { WebpackManifestPlugin } from "webpack-manifest-plugin";

const config: webpack.Configuration = {
  output: { publicPath: "/" },
  plugins: [new WebpackManifestPlugin()],
};

export default config;
