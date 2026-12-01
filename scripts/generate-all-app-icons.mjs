import fs from 'fs';
import path from 'path';
import sharp from 'sharp';

const rootDir = process.cwd();
const srcImgPath = path.join(rootDir, 'src/assets/images/fire_extinguisher_app_icon_1790054656911.jpg');
const publicDir = path.join(rootDir, 'public');
const tauriIconsDir = path.join(rootDir, 'src-tauri', 'icons');

fs.mkdirSync(publicDir, { recursive: true });
fs.mkdirSync(tauriIconsDir, { recursive: true });

async function generateIcons() {
  console.log('Generating icons from:', srcImgPath);
  const baseImg = sharp(srcImgPath);

  // 1. Generate standard Web Public Icons
  await baseImg.clone().resize(512, 512).png().toFile(path.join(publicDir, 'app-icon.png'));
  await baseImg.clone().resize(512, 512).png().toFile(path.join(publicDir, 'icon.png'));
  await baseImg.clone().resize(512, 512).png().toFile(path.join(publicDir, 'icon-512.png'));
  await baseImg.clone().resize(192, 192).png().toFile(path.join(publicDir, 'icon-192.png'));
  await baseImg.clone().resize(180, 180).png().toFile(path.join(publicDir, 'apple-touch-icon.png'));

  // Generate 32x32 and 16x16 PNG buffers for ICO
  const buf16 = await baseImg.clone().resize(16, 16).png().toBuffer();
  const buf32 = await baseImg.clone().resize(32, 32).png().toBuffer();
  const buf48 = await baseImg.clone().resize(48, 48).png().toBuffer();
  const buf64 = await baseImg.clone().resize(64, 64).png().toBuffer();
  const buf128 = await baseImg.clone().resize(128, 128).png().toBuffer();
  const buf256 = await baseImg.clone().resize(256, 256).png().toBuffer();

  // Create a proper multi-image Windows ICO file
  function createIcoBuffer(images) {
    const numImages = images.length;
    const header = Buffer.alloc(6);
    header.writeUInt16LE(0, 0); // Reserved
    header.writeUInt16LE(1, 2); // ICO type
    header.writeUInt16LE(numImages, 4);

    const directoryEntries = [];
    let currentOffset = 6 + (numImages * 16);

    for (const img of images) {
      const entry = Buffer.alloc(16);
      entry.writeUInt8(img.width >= 256 ? 0 : img.width, 0);
      entry.writeUInt8(img.height >= 256 ? 0 : img.height, 1);
      entry.writeUInt8(0, 2); // Color palette
      entry.writeUInt8(0, 3); // Reserved
      entry.writeUInt16LE(1, 4); // Color planes
      entry.writeUInt16LE(32, 6); // Bits per pixel
      entry.writeUInt32LE(img.buffer.length, 8); // Image data size
      entry.writeUInt32LE(currentOffset, 12); // Offset
      directoryEntries.push(entry);
      currentOffset += img.buffer.length;
    }

    return Buffer.concat([header, ...directoryEntries, ...images.map(i => i.buffer)]);
  }

  const icoBuffer = createIcoBuffer([
    { width: 16, height: 16, buffer: buf16 },
    { width: 32, height: 32, buffer: buf32 },
    { width: 48, height: 48, buffer: buf48 },
    { width: 64, height: 64, buffer: buf64 },
    { width: 128, height: 128, buffer: buf128 },
    { width: 256, height: 256, buffer: buf256 },
  ]);

  fs.writeFileSync(path.join(publicDir, 'favicon.ico'), icoBuffer);

  // 2. Generate Tauri Desktop Icons
  await baseImg.clone().resize(32, 32).png().toFile(path.join(tauriIconsDir, '32x32.png'));
  await baseImg.clone().resize(128, 128).png().toFile(path.join(tauriIconsDir, '128x128.png'));
  await baseImg.clone().resize(256, 256).png().toFile(path.join(tauriIconsDir, '128x128@2x.png'));
  await baseImg.clone().resize(512, 512).png().toFile(path.join(tauriIconsDir, 'icon.png'));
  
  // Windows specific square sizes
  const winSquareSizes = [
    { name: 'Square30x30Logo.png', size: 30 },
    { name: 'Square44x44Logo.png', size: 44 },
    { name: 'Square71x71Logo.png', size: 71 },
    { name: 'Square89x89Logo.png', size: 89 },
    { name: 'Square107x107Logo.png', size: 107 },
    { name: 'Square142x142Logo.png', size: 142 },
    { name: 'Square150x150Logo.png', size: 150 },
    { name: 'Square284x284Logo.png', size: 284 },
    { name: 'Square310x310Logo.png', size: 310 },
    { name: 'StoreLogo.png', size: 50 },
  ];

  for (const item of winSquareSizes) {
    await baseImg.clone().resize(item.size, item.size).png().toFile(path.join(tauriIconsDir, item.name));
  }

  // Write multi-res icon.ico to src-tauri/icons/
  fs.writeFileSync(path.join(tauriIconsDir, 'icon.ico'), icoBuffer);
  // Also copy icon.icns as png-based fallback
  fs.writeFileSync(path.join(tauriIconsDir, 'icon.icns'), buf256);

  console.log('Successfully generated all application icons for Web, Mobile, and Tauri Desktop!');
}

generateIcons().catch(err => {
  console.error('Error generating icons:', err);
  process.exit(1);
});
