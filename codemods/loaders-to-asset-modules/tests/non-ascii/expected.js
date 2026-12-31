// Configuración de producción 🎉 — añadida
const isProd = process.env.NODE_ENV === "production";

module.exports = {
  module: {
    rules: [
      {
        test: /\.png$/,
        type: "asset",
        parser: { dataUrlCondition: { maxSize: 1 } },
        generator: { filename: isProd ? "ñandú/[name][ext]" : "ñ/[name][ext]" },
      },
    ],
  },
  chainWebpack: (config) => {
    config.module
      .rule("señal 🎉")
      .test(/\.gif$/)
      .set("type", "asset/resource")
      .set("generator", { filename: "[name][ext]" });
  },
};
