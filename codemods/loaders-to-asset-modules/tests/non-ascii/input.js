// Configuración de producción 🎉 — añadida
const isProd = process.env.NODE_ENV === "production";

module.exports = {
  module: {
    rules: [
      {
        test: /\.png$/,
        use: {
          loader: "url-loader",
          options: { limit: 1, name: isProd ? "ñandú/[name].[ext]" : "ñ/[name].[ext]" },
        },
      },
    ],
  },
  chainWebpack: (config) => {
    config.module
      .rule("señal 🎉")
      .test(/\.gif$/)
      .use("ñ")
      .loader("file-loader")
      .options({ name: "[name].[ext]" });
  },
};
