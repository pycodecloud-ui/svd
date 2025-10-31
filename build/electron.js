// Bootstrap copied to `public` so react-scripts will copy it into `build/`.
// The final built `build/electron.js` is used by electron-builder (react-cra preset).

process.env.ELECTRON_DEV = process.env.ELECTRON_DEV || 'false';

require('../dist/main/main.js');
