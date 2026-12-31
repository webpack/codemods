import file from "./file.pdf.webpack[asset/resource]!=!!!./file.pdf";
import icon from '../icon.png.webpack[asset/inline]!=!!!../icon.png?v=1';
import small from "./photo.png.webpack[asset/resource]!=!!!image-webpack-loader!./photo.png";

const logo = require("./logo.svg.webpack[asset/inline]!=!!!./logo.svg");

show(file, icon, small, logo);
