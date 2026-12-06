import { mkdir, access } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import sharp from 'sharp';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT_DIR = path.resolve(__dirname, '..');

const SOURCE_MASCOT = path.join(ROOT_DIR, 'public', 'mascot', 'base.png');
const ASSETS_DIR = path.join(ROOT_DIR, 'assets');
const PUBLIC_FAVICON = path.join(ROOT_DIR, 'public', 'favicon.png');

const COLOR_STONE_DARK = '#1C1917';
const COLOR_STONE_LIGHT = '#FAF8F5';

async function verificarArchivoFuente() {
  try {
    await access(SOURCE_MASCOT);
  } catch {
    throw new Error(
      `No se encontró la ilustración base en: ${SOURCE_MASCOT}`
    );
  }
}

async function prepararMascotaRecortada() {
  return sharp(SOURCE_MASCOT)
    .ensureAlpha()
    .trim()
    .png()
    .toBuffer();
}

async function generarIconoForeground(mascotTrimmedBuffer) {
  const canvasSize = 1024;
  const safeMascotSize = Math.round(canvasSize * 0.68); // 696px (~16% margen por lado)

  const mascotResized = await sharp(mascotTrimmedBuffer)
    .resize({
      width: safeMascotSize,
      height: safeMascotSize,
      fit: 'inside'
    })
    .png()
    .toBuffer();

  const outputPath = path.join(ASSETS_DIR, 'icon-foreground.png');
  await sharp({
    create: {
      width: canvasSize,
      height: canvasSize,
      channels: 4,
      background: { r: 0, g: 0, b: 0, alpha: 0 }
    }
  })
    .composite([{ input: mascotResized, gravity: 'center' }])
    .png()
    .toFile(outputPath);

  return outputPath;
}

async function generarIconoBackground() {
  const canvasSize = 1024;
  const outputPath = path.join(ASSETS_DIR, 'icon-background.png');

  await sharp({
    create: {
      width: canvasSize,
      height: canvasSize,
      channels: 4,
      background: COLOR_STONE_DARK
    }
  })
    .png()
    .toFile(outputPath);

  return outputPath;
}

async function generarIconoOnly(mascotTrimmedBuffer) {
  const canvasSize = 1024;
  const mascotSize = Math.round(canvasSize * 0.72); // 738px centrado sobre fondo sólido

  const mascotResized = await sharp(mascotTrimmedBuffer)
    .resize({
      width: mascotSize,
      height: mascotSize,
      fit: 'inside'
    })
    .png()
    .toBuffer();

  const outputPath = path.join(ASSETS_DIR, 'icon-only.png');
  await sharp({
    create: {
      width: canvasSize,
      height: canvasSize,
      channels: 4,
      background: COLOR_STONE_DARK
    }
  })
    .composite([{ input: mascotResized, gravity: 'center' }])
    .png()
    .toFile(outputPath);

  return outputPath;
}

async function generarSplash(mascotTrimmedBuffer, filename, backgroundColor) {
  const splashSize = 2732;
  const logoSize = 520;

  const mascotResized = await sharp(mascotTrimmedBuffer)
    .resize({
      width: logoSize,
      height: logoSize,
      fit: 'inside'
    })
    .png()
    .toBuffer();

  const outputPath = path.join(ASSETS_DIR, filename);
  await sharp({
    create: {
      width: splashSize,
      height: splashSize,
      channels: 4,
      background: backgroundColor
    }
  })
    .composite([{ input: mascotResized, gravity: 'center' }])
    .png()
    .toFile(outputPath);

  return outputPath;
}

async function generarFaviconWeb(mascotTrimmedBuffer) {
  const size = 512;
  const mascotSize = Math.round(size * 0.74);

  const roundedBackgroundSvg = Buffer.from(
    `<svg width="${size}" height="${size}" xmlns="http://www.w3.org/2000/svg">
      <rect x="0" y="0" width="${size}" height="${size}" rx="112" ry="112" fill="${COLOR_STONE_DARK}" />
    </svg>`
  );

  const mascotResized = await sharp(mascotTrimmedBuffer)
    .resize({
      width: mascotSize,
      height: mascotSize,
      fit: 'inside'
    })
    .png()
    .toBuffer();

  await sharp(roundedBackgroundSvg)
    .composite([{ input: mascotResized, gravity: 'center' }])
    .png()
    .toFile(PUBLIC_FAVICON);

  return PUBLIC_FAVICON;
}

async function main() {
  await verificarArchivoFuente();
  await mkdir(ASSETS_DIR, { recursive: true });

  const mascotTrimmed = await prepararMascotaRecortada();

  const generados = await Promise.all([
    generarIconoForeground(mascotTrimmed),
    generarIconoBackground(),
    generarIconoOnly(mascotTrimmed),
    generarSplash(mascotTrimmed, 'splash.png', COLOR_STONE_LIGHT),
    generarSplash(mascotTrimmed, 'splash-dark.png', COLOR_STONE_DARK),
    generarFaviconWeb(mascotTrimmed)
  ]);

  console.log('Recursos gráficos de MediTracker generados correctamente:');
  for (const archivo of generados) {
    const meta = await sharp(archivo).metadata();
    console.log(` - ${path.relative(ROOT_DIR, archivo)} (${meta.width}x${meta.height}px)`);
  }
}

main().catch((err) => {
  console.error('Error preparando los íconos de MediTracker:', err.message);
  process.exit(1);
});