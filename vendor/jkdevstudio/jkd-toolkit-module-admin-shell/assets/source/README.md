# Admin app sources

The original sources of `../dist/` (the "lite" build), with the build config.
Third-party libraries and their licenses are listed in `../dist/THIRD-PARTY.txt`.

To rebuild:

    npm ci
    node tools/build-spa.mjs --bundle lite --out <dir>
