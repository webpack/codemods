import file from "!!file-loader!./file.pdf";
import icon from '!!url-loader?esModule=false!../icon.png?v=1';
import small from "-!file-loader!image-webpack-loader!./photo.png";

const logo = require("!!url-loader!./logo.svg").default;

show(file, icon, small, logo);
