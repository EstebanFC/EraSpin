import sharp from 'sharp';
import fs from 'fs';
import path from 'path';

const svgPath = path.resolve('public/eraspin-logo.svg');
const resDir = path.resolve('android/app/src/main/res');

const sizes = [
  { dir: 'mipmap-mdpi', size: 48 },
  { dir: 'mipmap-hdpi', size: 72 },
  { dir: 'mipmap-xhdpi', size: 96 },
  { dir: 'mipmap-xxhdpi', size: 144 },
  { dir: 'mipmap-xxxhdpi', size: 192 },
];

async function generate() {
  const svgBuffer = fs.readFileSync(svgPath);

  for (const { dir, size } of sizes) {
    const targetDir = path.join(resDir, dir);
    if (!fs.existsSync(targetDir)) fs.mkdirSync(targetDir, { recursive: true });

    // Square launcher
    await sharp(svgBuffer)
      .resize(size, size)
      .png()
      .toFile(path.join(targetDir, 'ic_launcher.png'));

    // Round launcher
    await sharp(svgBuffer)
      .resize(size, size)
      .png()
      .toFile(path.join(targetDir, 'ic_launcher_round.png'));

    // Foreground
    await sharp(svgBuffer)
      .resize(size, size)
      .png()
      .toFile(path.join(targetDir, 'ic_launcher_foreground.png'));

    console.log(`Generated ${dir} icons (${size}x${size})`);
  }

  // Generate 320x180 Android TV Leanback Banner
  const bannerDir = path.join(resDir, 'drawable');
  if (!fs.existsSync(bannerDir)) fs.mkdirSync(bannerDir, { recursive: true });

  // Create an elegant 320x180 banner with the logo centered
  const logoResized = await sharp(svgBuffer).resize(150, 150).png().toBuffer();
  
  await sharp({
    create: {
      width: 320,
      height: 180,
      channels: 4,
      background: { r: 11, g: 8, b: 22, alpha: 1 }
    }
  })
  .composite([
    {
      input: logoResized,
      gravity: 'center'
    }
  ])
  .png()
  .toFile(path.join(bannerDir, 'banner.png'));

  console.log('Generated Android TV Leanback banner (320x180)');
  console.log('✅ All Android icons and TV banners generated successfully!');
}

generate().catch(console.error);
