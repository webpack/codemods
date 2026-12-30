export default {
  module: {
    rules: [
      { test: /\.a$/, type: "asset/resource", generator: { filename: ({ module }) => ((file: string) => (file.includes("x") ? "x/[name][ext]" : "[name][ext]"))(module!.nameForCondition()!) } },
      { test: /\.b$/, type: "asset/resource", generator: { filename: ({ module }) => `${module!.nameForCondition()!.split(/[\\/]/).at(-2)}/[name][ext]` } },
      { test: /\.c$/, loader: "file-loader", options: { name: (file: string, query: string) => file + query } },
    ],
  },
};
