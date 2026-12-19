import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import puppeteer from 'puppeteer';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT_DIR = path.resolve(__dirname, '..');

const HTML_PATH = path.join(__dirname, 'og-banner.html');
const OUTPUT_PATH = path.join(ROOT_DIR, 'public', 'og-image.jpg');
const FALLBACK_CHROME = 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe';

const TARGET_WIDTH = 1200;
const TARGET_HEIGHT = 630;
const MAX_BYTES = 290 * 1024;
const JPEG_QUALITY = 90;

function readJpegDimensions(buffer) {
  if (buffer.length < 4 || buffer[0] !== 0xff || buffer[1] !== 0xd8) {
    throw new Error('Output file is not a valid JPEG.');
  }
  let offset = 2;
  while (offset + 8 < buffer.length) {
    if (buffer[offset] !== 0xff) {
      offset += 1;
      continue;
    }
    const marker = buffer[offset + 1];
    // Standalone markers without length
    if (marker === 0xd8 || marker === 0xd9 || (marker >= 0xd0 && marker <= 0xd7)) {
      offset += 2;
      continue;
    }
    const segmentLength = buffer.readUInt16BE(offset + 2);
    const isSof =
      marker >= 0xc0 &&
      marker <= 0xcf &&
      marker !== 0xc4 &&
      marker !== 0xc8 &&
      marker !== 0xcc;
    if (isSof) {
      const height = buffer.readUInt16BE(offset + 5);
      const width = buffer.readUInt16BE(offset + 7);
      return { width, height };
    }
    if (segmentLength < 2) {
      break;
    }
    offset += 2 + segmentLength;
  }
  throw new Error('Could not read JPEG dimensions from output file.');
}

async function launchBrowser() {
  const baseOptions = {
    headless: true,
    args: ['--no-sandbox', '--disable-setuid-sandbox'],
  };
  try {
    return await puppeteer.launch(baseOptions);
  } catch (err) {
    if (fs.existsSync(FALLBACK_CHROME)) {
      return await puppeteer.launch({
        ...baseOptions,
        executablePath: FALLBACK_CHROME,
      });
    }
    throw err;
  }
}

async function main() {
  if (!fs.existsSync(HTML_PATH)) {
    throw new Error(`Missing HTML source: ${HTML_PATH}`);
  }

  let browser;
  try {
    browser = await launchBrowser();
    const page = await browser.newPage();
    await page.setViewport({
      width: TARGET_WIDTH,
      height: TARGET_HEIGHT,
      deviceScaleFactor: 1,
    });

    const pageUrl = pathToFileURL(HTML_PATH).href;
    await page.goto(pageUrl, { waitUntil: 'networkidle0', timeout: 30000 });

    // Wait for fonts and all images to settle
    const status = await page.evaluate(async () => {
      await document.fonts.ready;

      const imgs = Array.from(document.querySelectorAll('img'));
      await Promise.all(
        imgs.map((img) => {
          if (img.complete) return Promise.resolve();
          return new Promise((resolve) => {
            img.addEventListener('load', resolve, { once: true });
            img.addEventListener('error', resolve, { once: true });
          });
        })
      );

      const failedImages = imgs
        .filter((img) => !img.complete || img.naturalWidth === 0)
        .map((img) => img.getAttribute('src') || '(no src)');

      const interLoaded = document.fonts.check('800 64px Inter');
      return {
        imageCount: imgs.length,
        failedImages,
        interLoaded,
      };
    });

    if (status.failedImages.length > 0) {
      throw new Error(`Image(s) failed to load: ${status.failedImages.join(', ')}`);
    }

    fs.mkdirSync(path.dirname(OUTPUT_PATH), { recursive: true });
    await page.screenshot({
      path: OUTPUT_PATH,
      type: 'jpeg',
      quality: JPEG_QUALITY,
      clip: { x: 0, y: 0, width: TARGET_WIDTH, height: TARGET_HEIGHT },
    });

    const fileBuffer = fs.readFileSync(OUTPUT_PATH);
    const { width, height } = readJpegDimensions(fileBuffer);
    const sizeBytes = fileBuffer.length;
    const sizeKb = (sizeBytes / 1024).toFixed(1);

    console.log(
      `Saved ${path.relative(ROOT_DIR, OUTPUT_PATH)}: ${width} x ${height}, ${sizeBytes} bytes (${sizeKb} KB), images=${status.imageCount}, interLoaded=${status.interLoaded}`
    );

    if (width !== TARGET_WIDTH || height !== TARGET_HEIGHT) {
      throw new Error(`Unexpected dimensions: got ${width} x ${height}, expected ${TARGET_WIDTH} x ${TARGET_HEIGHT}`);
    }

    if (sizeBytes > MAX_BYTES) {
      throw new Error(`File size ${sizeKb} KB exceeds 290 KB limit.`);
    }
  } finally {
    if (browser) {
      await browser.close();
    }
  }
}

main().catch((err) => {
  console.error(err instanceof Error ? err.message : String(err));
  process.exit(1);
});
