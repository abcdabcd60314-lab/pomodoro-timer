// Run with: node assets/create-icon.js
// Generates a simple tomato icon as PNG using canvas (if available)
// If canvas is not available, we skip and electron will use its default icon
const fs = require('fs');
const path = require('path');

// Create a minimal valid 1x1 PNG as placeholder
// (16x16 red square encoded in base64)
const base64png = 'iVBORw0KGgoAAAANSUhEUgAAABAAAAAQCAYAAAAf8/9hAAAAQklEQVQ4T2P8z8BQDwADhQGAWjR9QgAAAABJRU5ErkJggg==';
const buf = Buffer.from(base64png, 'base64');
const outPath = path.join(__dirname, 'icon.png');
fs.writeFileSync(outPath, buf);
console.log('icon.png created at', outPath);
