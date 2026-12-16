// Copies the GSAP files the site uses from node_modules into vendor/,
// because GitHub Pages serves the repo as-is with no build step.
const fs = require("fs");
const path = require("path");
const root = path.join(__dirname, "..");
const out = path.join(root, "vendor");
fs.mkdirSync(out, { recursive: true });
for (const f of ["gsap.min.js", "ScrollTrigger.min.js", "TextPlugin.min.js"]) {
  fs.copyFileSync(path.join(root, "node_modules/gsap/dist", f), path.join(out, f));
  console.log("vendor/" + f);
}
