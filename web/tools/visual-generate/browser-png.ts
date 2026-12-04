import type { Page } from '@playwright/test';

// Re-encodes a JPEG as a PNG in a browser page (canvas decode, then PNG encode): the same pixels,
// losslessly stored. The Gemini image provider needs it because the generate-content endpoint can't
// be asked for a format and may answer in JPEG (2026-12-01). Authoring tools only.
export async function jpegToPng(page: Page, jpeg: Uint8Array): Promise<Uint8Array> {
  await page.setContent('<canvas></canvas>');
  const url = await page.evaluate(async (src) => {
    const img = new Image();
    img.src = src;
    await img.decode();
    const canvas = document.querySelector('canvas')!;
    [canvas.width, canvas.height] = [img.naturalWidth, img.naturalHeight];
    canvas.getContext('2d')!.drawImage(img, 0, 0);
    return canvas.toDataURL('image/png');
  }, `data:image/jpeg;base64,${Buffer.from(jpeg).toString('base64')}`);
  return Uint8Array.from(Buffer.from(url.slice(url.indexOf(',') + 1), 'base64'));
}
