# slotline
## Third-party code and fonts

All are installed with `npm install` (see `package.json`). `npm run build` copies them into `vendor/` and bundles the 3D hero, so the site never loads files from other servers.

- [GSAP](https://gsap.com) 3.15.1, used under the [GSAP Standard "No Charge" License](https://gsap.com/standard-license)
- [qrcode-generator](https://github.com/kazuhikoarase/qrcode-generator) 2.0.4 by Kazuhiko Arase, MIT License (licence header kept in `vendor/qrcode.js`)
- [three.js](https://threejs.org) 0.187.0, MIT License, bundled with [esbuild](https://esbuild.github.io) 0.28.2 into `vendor/scene.min.js` (licence notice kept at the end of the file). Source: `src/scene.js`
- [Manrope](https://github.com/sharanda/manrope) via @fontsource/manrope 5.3.2, SIL Open Font License 1.1 (`vendor/fonts/OFL-LICENSE.txt`)

WhatsApp is a trademark of WhatsApp LLC. QR Code is a registered trademark of DENSO WAVE INCORPORATED. Slotline is not affiliated with either company.
