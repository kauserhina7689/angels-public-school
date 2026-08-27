import sharp from "sharp";
import fs from "fs";
import path from "path";

async function generateFavicons() {
  const logoPath = path.resolve(process.cwd(), "public/logo.png");
  if (!fs.existsSync(logoPath)) {
    throw new Error(`Logo file not found at ${logoPath}`);
  }

  console.log("Generating favicons and brand icon assets from public/logo.png...");

  // Generate PNG sizes
  const sizes = [
    { name: "public/favicon-16x16.png", size: 16 },
    { name: "public/favicon-32x32.png", size: 32 },
    { name: "public/favicon-48x48.png", size: 48 },
    { name: "public/apple-touch-icon.png", size: 180 },
    { name: "public/android-chrome-192x192.png", size: 192 },
    { name: "public/android-chrome-512x512.png", size: 512 },
    { name: "src/app/icon.png", size: 32 },
  ];

  for (const { name, size } of sizes) {
    const outPath = path.resolve(process.cwd(), name);
    const dir = path.dirname(outPath);
    if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });

    await sharp(logoPath)
      .resize(size, size, { fit: "contain", background: { r: 0, g: 0, b: 0, alpha: 0 } })
      .png()
      .toFile(outPath);
    console.log(`✓ Generated ${name} (${size}x${size})`);
  }

  // Generate 32x32 / 48x48 ICO files for standard browser support
  // A clean 32x32 PNG can be saved as favicon.ico or bundled
  const icon32Buffer = await sharp(logoPath)
    .resize(32, 32, { fit: "contain", background: { r: 0, g: 0, b: 0, alpha: 0 } })
    .png()
    .toBuffer();

  fs.writeFileSync(path.resolve(process.cwd(), "public/favicon.ico"), icon32Buffer);
  console.log("✓ Generated public/favicon.ico");

  fs.writeFileSync(path.resolve(process.cwd(), "src/app/favicon.ico"), icon32Buffer);
  console.log("✓ Generated src/app/favicon.ico");

  console.log("All favicons and app icons generated successfully!");
}

generateFavicons().catch((err) => {
  console.error("Error generating favicons:", err);
  process.exit(1);
});
