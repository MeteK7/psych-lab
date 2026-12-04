import { expect, test } from '@playwright/test';

import { isPng } from '../../src/app/shared/visual/assets/svg-safety';
import { jpegToPng } from './browser-png';

// The JPEG re-encoding, on a real JPEG made in the page: offline, no model.
test.use({ channel: 'msedge' });

test('re-encodes a JPEG as a PNG of the same size', async ({ page }) => {
  await page.setContent('<canvas width="120" height="80"></canvas>');
  const url = await page.evaluate(() => {
    const c = document.querySelector('canvas')!;
    const g = c.getContext('2d')!;
    g.fillStyle = '#ffffff';
    g.fillRect(0, 0, 120, 80);
    g.fillStyle = '#303030';
    g.fillRect(30, 10, 60, 60);
    return c.toDataURL('image/jpeg', 0.9);
  });
  const jpeg = Uint8Array.from(Buffer.from(url.slice(url.indexOf(',') + 1), 'base64'));
  expect([jpeg[0], jpeg[1]]).toEqual([0xff, 0xd8]);
  const png = await jpegToPng(page, jpeg);
  expect(isPng(png)).toBe(true);
  const v = new DataView(png.buffer, png.byteOffset, png.byteLength);
  expect([v.getUint32(16), v.getUint32(20)]).toEqual([120, 80]);
});
