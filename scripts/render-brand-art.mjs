// Rasterises the landing artwork: animating the source vectors is needlessly heavy on phones.
import sharp from 'sharp';
for (const [name, width] of [['botanical-hang', 900], ['botanical-rise', 900], ['curtain', 600]]) {
  const info = await sharp(`public/brand/${name}.svg`, { density: 150 }).resize({ width }).webp({ quality: 84, alphaQuality: 90 }).toFile(`public/brand/${name}.webp`);
  console.log(name, `${info.width}x${info.height}`, `${Math.round(info.size / 1024)} KB`);
}
