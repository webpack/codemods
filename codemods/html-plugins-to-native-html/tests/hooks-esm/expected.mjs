import webpack from "webpack";

class MyPlugin {
  apply(compiler) {
    compiler.hooks.compilation.tap("MyPlugin", (compilation) => {
      webpack.html.HtmlModulesPlugin.getCompilationHooks(compilation).htmlEmitted.tap("MyPlugin", () => {
        console.log("emitted");
      }); /* Review: htmlEmitted receives ({ outputName }); nothing to return */
    });
  }
}

export default {
  output: {
    html: true,
    htmlFilename: "index.html",
  },
  experiments: {
    html: true,
  },
  entry: "./src/index.js",
  plugins: [new MyPlugin()],
};
