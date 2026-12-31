import file from "!!file-loader!./file.pdf";
import inlined from "!!url-loader!./file.png";
import limited from "!!url-loader?limit=10!./file.png";
import other from "!!raw-loader!url-loader!./file.png";
import * as space from "!!raw-loader!./file.txt";
import done from "raw.webpack[asset/source]!=!!!./file.txt";

const { default: readme } = require("!!raw-loader!./README.md");
const mixed = require("!!raw-loader!./mixed.md");
const dynamic = (name) => import(`!!raw-loader!./${name}.txt`);
const label = "!!raw-loader!./file.txt";

show(space, mixed, mixed.default);
