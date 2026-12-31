export default {
  module: {
    rules: [
      { test: /\.a$/, loader: "file-loader", options: { name: (file: string) => (file.includes("x") ? "x/[name].[ext]" : "[name].[ext]") } },
      { test: /\.b$/, loader: "file-loader", options: { name: "[folder]/[name].[ext]" } },
      { test: /\.c$/, loader: "file-loader", options: { name: (file: string, query: string) => file + query } },
    ],
  },
};
