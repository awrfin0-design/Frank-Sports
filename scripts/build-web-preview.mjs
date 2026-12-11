/**
 * Builds the browser preview of the app (the same code as the native builds,
 * rendered with react-native-web inside a phone frame) and makes it portable:
 * relative asset paths so it can be hosted from any folder or static host.
 *
 *   npm run preview:build   ->  dist/
 */
import { execSync } from 'node:child_process';
import { readFileSync, writeFileSync } from 'node:fs';

execSync('npx expo export -p web --clear', { stdio: 'inherit' });

const file = 'dist/index.html';
let html = readFileSync(file, 'utf8');
html = html
  .replaceAll('src="/_expo/', 'src="./_expo/')
  .replaceAll('href="/favicon.ico"', 'href="./favicon.ico"')
  .replace('httpEquiv=', 'http-equiv=')
  .replace(
    '<title>Rally</title>',
    [
      '<title>Rally</title>',
      '<meta name="claude:search" content="Interactive prototype of Rally, a mobile app for finding tennis courts and playing partners. Shown inside a phone frame: browse a map of courts with a draggable sheet, open court and player profiles, request and confirm matches, and chat. Built with Expo and React Native." />',
      '<meta name="theme-color" content="#F1F1EE" />',
      '<link rel="preconnect" href="https://fonts.googleapis.com" />',
      '<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin />',
      '<link href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700;800&display=swap" rel="stylesheet" />',
      '<style>body{background:#F1F1EE}input::placeholder{opacity:1}</style>',
    ].join('\n    '),
  );
writeFileSync(file, html);
console.log('\nPreview ready in dist/ (open dist/index.html through any static server).');

// ---------------------------------------------------------------------------
// Standalone, single-file copy: everything (app code + Inter fonts) inlined into
// one HTML file that opens offline by double-clicking it.
import { readdirSync } from 'node:fs';
import { join } from 'node:path';

const js = readdirSync('dist/_expo/static/js/web').find((f) => f.endsWith('.js'));
const code = readFileSync(join('dist/_expo/static/js/web', js), 'utf8').replaceAll('</script', '<\\/script');
const weights = { '400Regular': 400, '500Medium': 500, '600SemiBold': 600, '700Bold': 700, '800ExtraBold': 800 };
const fontDir = 'node_modules/@expo-google-fonts/inter';
const faces = Object.entries(weights)
  .map(([dir, w]) => {
    const b64 = readFileSync(join(fontDir, dir, `Inter_${dir}.ttf`)).toString('base64');
    return `@font-face{font-family:Inter;font-weight:${w};font-style:normal;font-display:block;src:url(data:font/ttf;base64,${b64}) format("truetype")}`;
  })
  .join('\n');

// Opened from disk (file://) the browser refuses URL changes; keep navigation
// working by updating only the history state when the URL can't be set.
const HISTORY_SHIM = `(function(){if(location.protocol!=='file:')return;['pushState','replaceState'].forEach(function(k){var o=history[k].bind(history);history[k]=function(s,t,u){try{o(s,t,u)}catch(e){o(s,t)}}})})();`;

let single = html
  .replace(/<link rel="preconnect"[^>]*>\s*/g, '')
  .replace(/<link href="https:\/\/fonts\.googleapis\.com[^>]*>\s*/g, '')
  .replace(/<link rel="icon"[^>]*>\s*/g, '')
  .replace(/<script src="\.\/_expo[^>]*><\/script>/, '')
  .replace('</head>', () => `<style>${faces}</style>\n<script>${HISTORY_SHIM}</script>\n</head>`)
  .replace('</body>', () => `<script>${code}</script>\n</body>`);
writeFileSync('dist/rally-prototype.html', single);
console.log('Standalone file: dist/rally-prototype.html');
