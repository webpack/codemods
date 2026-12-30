const CopyPlugin = require("copy-webpack-plugin");
const path = require("path");

module.exports = [
  {
    output: { path: path.resolve(__dirname, "dist") },
    plugins: [new CopyPlugin({ patterns: [{ from: "public", to: "static" }] })],
  },
  {
    output: { path: path.resolve(__dirname, "dist") },
    plugins: [new CopyPlugin({ patterns: [{ from: "public", to: "static/v1.0/" }] })],
  },
  {
    output: { path: path.resolve(__dirname, "dist") },
    plugins: [new CopyPlugin({ patterns: [{ from: "public", to: "static/v1.0", toType: "dir" }] })],
  },
  {
    output: { path: path.resolve(__dirname, "dist") },
    plugins: [new CopyPlugin({ patterns: [{ from: "public/robots.txt", to: "robots.copy.txt" }] })],
  },
  {
    output: { path: path.resolve(__dirname, "dist") },
    plugins: [new CopyPlugin({ patterns: [{ from: "public/robots.txt", to: "./meta/robots" , toType: "file" }] })],
  },
  {
    output: { path: path.resolve(__dirname, "dist") },
    plugins: [new CopyPlugin({ patterns: [{ from: "public/robots.txt", to: "./meta/r.txt" }] })],
  },
  {
    output: { path: path.resolve(__dirname, "dist") },
    plugins: [new CopyPlugin({ patterns: [{ from: "public", to: "static/[path][name].[contenthash][ext]" }] })],
  },
  {
    output: { path: path.resolve(__dirname, "dist") },
    plugins: [new CopyPlugin({ patterns: [{ from: "src/**/*.txt", to: "[name][ext]" }] })],
  },
  {
    output: { path: path.resolve(__dirname, "dist") },
    plugins: [new CopyPlugin({ patterns: [{ from: "public", to: path.resolve(__dirname, "dist") }] })],
  },
  {
    output: { path: path.resolve(__dirname, "dist") },
    plugins: [new CopyPlugin({ patterns: [{ from: "public", to: path.resolve(__dirname, "dist", "static") }] })],
  },
  {
    output: { path: path.resolve(__dirname, "dist") },
    plugins: [new CopyPlugin({ patterns: [{ from: "public/robots.txt", to: path.join(__dirname, "dist/r.txt") }] })],
  },
];
