import type { Configuration } from "webpack";
import webpack from "webpack";

const config: Configuration = {
  entry: "./src/index.ts",
  output: { publicPath: "auto" },
  plugins: [
    new webpack.ManifestPlugin({
      prefix: "",
      // Review: images and other assets are now named by their path in the sources
      serialize: ({ assets, entrypoints }) => {
        const files = Object.entries(assets).map(([name, { file }]) => ({ name, path: file }));
        const entryFiles = Object.fromEntries(
          Object.entries(entrypoints).map(([name, { imports }]) => [name, imports.map((key) => assets[key].file)]),
        );
        const manifest = ((seed, files, entries) => ({
          files: files.reduce((all, { name, path }) => Object.assign(all, { [name]: path }), seed),
          entries: entries.main,
        }))({} as Record<string, any>, files, entryFiles);
        return JSON.stringify(manifest, null, 2);
      },
    }),
  ],
};

export default config;
