import fs from 'fs';
import path from 'path';

const iconsDir = path.join(process.cwd(), 'src-tauri', 'icons');
fs.mkdirSync(iconsDir, { recursive: true });

// Minimal 32x32 red-orange PNG icon
const pngBase64 = 'iVBORw0KGgoAAAANSUhEUgAAACAAAAAgCAYAAABzenr0AAAACXBIWXMAAAsTAAALEwEAmpwYAAAAMklEQVR4nO3PMRIAIAwEsT7s/3/uDg1l4jS02MkWgWfF3v9j4fQ1v70HAAAAAECFAJ92Ak1tWfM+AAAAAElFTkSuQmCC';
const pngBuffer = Buffer.from(pngBase64, 'base64');

// Minimal valid Windows ICO file containing one 16x16 / 32x32 PNG or BMP image
// A standard ICO header with 1 entry
const icoHeader = Buffer.from([
  0x00, 0x00,             // Reserved (must be 0)
  0x01, 0x00,             // Image type (1 = ICO)
  0x01, 0x00,             // Number of images (1)
  0x20,                   // Width (32)
  0x20,                   // Height (32)
  0x00,                   // Color palette (0 = no palette)
  0x00,                   // Reserved
  0x01, 0x00,             // Color planes (1)
  0x20, 0x00,             // Bits per pixel (32)
  0x00, 0x00, 0x00, 0x00, // Size of image data (will fill)
  0x16, 0x00, 0x00, 0x00  // Offset of image data (22 bytes)
]);

icoHeader.writeUInt32LE(pngBuffer.length, 14);
const icoBuffer = Buffer.concat([icoHeader, pngBuffer]);

fs.writeFileSync(path.join(iconsDir, '32x32.png'), pngBuffer);
fs.writeFileSync(path.join(iconsDir, '128x128.png'), pngBuffer);
fs.writeFileSync(path.join(iconsDir, '128x128@2x.png'), pngBuffer);
fs.writeFileSync(path.join(iconsDir, 'icon.png'), pngBuffer);
fs.writeFileSync(path.join(iconsDir, 'icon.ico'), icoBuffer);
fs.writeFileSync(path.join(iconsDir, 'icon.icns'), pngBuffer);

console.log('Tauri icons successfully generated in src-tauri/icons');
