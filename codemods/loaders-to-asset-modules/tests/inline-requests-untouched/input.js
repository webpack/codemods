import * as text from "!!raw-loader!./file.txt";
import file from "!!file-loader!./file.pdf";
import inlined from "!!url-loader!./file.png";
import normal from "raw-loader!./file.txt";
import pre from "-!raw-loader!./file.txt";
import query from "!!raw-loader!./file.txt?x";
import limited from "!!url-loader?limit=10!./file.png";
import other from "!!raw-loader!url-loader!./file.png";

// Older versions of the loader returned the text here.
const readme = require("!!raw-loader!./README.md");
const dynamic = (name) => import(`!!raw-loader!./${name}.txt`);
const label = "!!raw-loader!./file.txt";
