import type { Configuration } from "webpack";
import { WebpackManifestPlugin as Manifest } from "webpack-manifest-plugin";

const config: Configuration = {
  entry: "./src/index.ts",
  output: { publicPath: "auto" },
  plugins: [
    new Manifest({
      generate: (seed, files, entries) => ({
        files: files.reduce((all, { name, path }) => Object.assign(all, { [name]: path }), seed),
        entries: entries.main,
      }),
    }),
  ],
};

export default config;
