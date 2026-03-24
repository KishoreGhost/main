/**
 * Post-install script: copies pdfjs-dist build files into /libs/
 * so the Chrome extension can reference them directly.
 */
const fs = require('fs');
const path = require('path');

const root = path.join(__dirname, '..');
const srcDir = path.join(root, 'node_modules', 'pdfjs-dist', 'build');
const destDir = path.join(root, 'libs');

if (!fs.existsSync(destDir)) {
  fs.mkdirSync(destDir, { recursive: true });
}

const files = [
  ['pdf.min.js', 'pdf.min.js'],
  ['pdf.worker.min.js', 'pdf.worker.min.js'],
];

let allOk = true;
for (const [src, dest] of files) {
  const srcPath = path.join(srcDir, src);
  const destPath = path.join(destDir, dest);
  if (fs.existsSync(srcPath)) {
    fs.copyFileSync(srcPath, destPath);
    console.log(`✅  Copied: ${src} → libs/${dest}`);
  } else {
    console.warn(`⚠️  Not found: ${srcPath}`);
    allOk = false;
  }
}

if (allOk) {
  console.log('\n✨ libs/ ready. Load the extension from Chrome: chrome://extensions/\n');
} else {
  console.error('\n❌ Some files were not copied. Run: npm install pdfjs-dist@2.16.105\n');
  process.exit(1);
}
