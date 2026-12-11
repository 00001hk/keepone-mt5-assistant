import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';

const codeDir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const previewBuildDir = path.join(codeDir, 'dist-preview');
const distDir = path.join(codeDir, 'dist');
const htmlPath = path.join(previewBuildDir, 'index.html');

if (!fs.existsSync(htmlPath)) {
  console.error('dist-preview/index.html not found; run npm run build:preview first');
  process.exit(1);
}

let html = fs.readFileSync(htmlPath, 'utf8');

// Inline CSS links
html = html.replace(/<link[^>]+rel="stylesheet"[^>]+href="([^"]+)"[^>]*>/g, (_m, href) => {
  const clean = href.replace(/^\.\//, '').replace(/^\//, '');
  const cssFile = path.join(previewBuildDir, clean);
  if (!fs.existsSync(cssFile)) return '';
  const css = fs.readFileSync(cssFile, 'utf8');
  return `<style>${css}</style>`;
});

// Inline module script tags (escape </script> safely)
html = html.replace(/<script[^>]+type="module"[^>]+src="([^"]+)"[^>]*><\/script>/g, (_m, src) => {
  const clean = src.replace(/^\.\//, '').replace(/^\//, '');
  const jsFile = path.join(previewBuildDir, clean);
  if (!fs.existsSync(jsFile)) return '';
  const js = fs.readFileSync(jsFile, 'utf8').replace(/<\/script>/gi, '<\\/script>');
  return `<script type="module">${js}</script>`;
});

fs.mkdirSync(distDir, {recursive: true});
const outPath = path.join(distDir, 'preview.html');
fs.writeFileSync(outPath, html, 'utf8');
fs.rmSync(previewBuildDir, {recursive: true, force: true});

console.log(`Generated standalone QA preview ${outPath} (${Math.round(Buffer.byteLength(html) / 1024)} KB)`);
