import HtmlWebpackPlugin from "html-webpack-plugin";

class MyPlugin {
  apply(compiler) {
    compiler.hooks.compilation.tap("MyPlugin", (compilation) => {
      HtmlWebpackPlugin.getHooks(compilation).afterEmit.tap("MyPlugin", () => {
        console.log("emitted");
      });
    });
  }
}

export default {
  entry: "./src/index.js",
  plugins: [new HtmlWebpackPlugin(), new MyPlugin()],
};
