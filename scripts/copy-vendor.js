// Copies the third-party files the site uses from node_modules into vendor/,
// because GitHub Pages serves the repo as-is with no build step.
// Self-hosting them means visitors' browsers never contact Google Fonts or a CDN.
const fs = require("fs");
const path = require("path");
const root = path.join(__dirname, "..");
const nm = (p) => path.join(root, "node_modules", p);
const copy = (from, to) => {
  const dest = path.join(root, "vendor", to);
  fs.mkdirSync(path.dirname(dest), { recursive: true });
  fs.copyFileSync(nm(from), dest);
  console.log("vendor/" + to);
};

// Animation (GSAP standard no-charge license: https://gsap.com/standard-license)
for (const f of ["gsap.min.js", "ScrollTrigger.min.js", "TextPlugin.min.js"]) copy("gsap/dist/" + f, f);

// QR codes (MIT, licence header kept inside the file)
copy("qrcode-generator/dist/qrcode.js", "qrcode.js");

// Manrope font (SIL Open Font License 1.1)
for (const w of [400, 600, 700, 800]) copy(`@fontsource/manrope/files/manrope-latin-${w}-normal.woff2`, `fonts/manrope-latin-${w}-normal.woff2`);
copy("@fontsource/manrope/LICENSE", "fonts/OFL-LICENSE.txt");
