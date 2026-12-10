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
      '<meta name="theme-color" content="#0A0E0C" />',
      '<link rel="preconnect" href="https://fonts.googleapis.com" />',
      '<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin />',
      '<link href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700;800&display=swap" rel="stylesheet" />',
      '<style>body{background:#0A0E0C}input::placeholder{opacity:1}</style>',
    ].join('\n    '),
  );
writeFileSync(file, html);
console.log('\nPreview ready in dist/ (open dist/index.html through any static server).');
