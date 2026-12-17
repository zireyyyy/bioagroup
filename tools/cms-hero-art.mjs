import sharp from "sharp";

const SAMPLE = 128;
const RESERVED_GROUND = 0.25;

function quantile(values, fraction){
  const sorted = [...values].sort((a, b) => a - b);
  return sorted[Math.floor((sorted.length - 1) * fraction)];
}

function pixelFeatures(r, g, b){
  const sum = Math.max(1, r + g + b);
  return [r / sum, g / sum, sum / 3];
}

function sceneEdges(pixels){
  const rows = Array.from({length: SAMPLE}, (_, y) => Array.from({length: SAMPLE}, (_, x) => {
    const i = (y * SAMPLE + x) * 3;
    return [pixels[i], pixels[i + 1], pixels[i + 2]];
  }));
  const model = rows.slice(-4).flat().map(pixel => pixelFeatures(...pixel));
  const bounds = [0, 1, 2].map(channel => {
    const values = model.map(pixel => pixel[channel]);
    return [quantile(values, .02), quantile(values, .98)];
  });
  const resemblesGround = pixel => {
    const [r, g, luma] = pixelFeatures(...pixel);
    return r >= bounds[0][0] - .065 && r <= bounds[0][1] + .065
      && g >= bounds[1][0] - .045 && g <= bounds[1][1] + .045 && luma <= bounds[2][1] + 25;
  };
  // The CTA spans most of the stage, so check the center, not just its corners.
  const centers = rows.map(row => row.slice(15, 113));
  let lower = SAMPLE;
  while (lower > 0 && centers[lower - 1].filter(resemblesGround).length / centers[lower - 1].length >= .94) lower--;
  lower = Math.min(SAMPLE, lower + 1);

  const detailed = centers.map(row => row.filter((pixel, x) =>
    x > 0 && pixel.some((channel, i) => Math.abs(channel - row[x - 1][i]) > 20)).length >= 3);
  const firstDetail = detailed.findIndex((row, y) => row && detailed[y + 1] && detailed[y + 2]);
  return {upper: Math.max(0, firstDetail - 2) / SAMPLE, lower: lower / SAMPLE};
}

// Use a real upper backdrop and real foreground from one photo. Only resize
// those quiet bands. The intervening picture, including the products, is copied.
export async function reserveHeroGround(body){
  const {width, height, hasAlpha} = await sharp(body).metadata();
  if (hasAlpha || width < SAMPLE || height < SAMPLE) return null;
  const sample = await sharp(body).resize(SAMPLE, SAMPLE, {fit: "fill"})
    .toColourspace("srgb").removeAlpha().raw().toBuffer();
  const {upper, lower} = sceneEdges(sample);
  const ground = 1 - lower;
  if (ground >= RESERVED_GROUND && lower >= .55) return {body, ground};
  if (upper < .12 || upper > .42 || ground < .07 || ground > .25) return null;

  const skyEnd = Math.floor(upper * height);
  const groundStart = Math.ceil(lower * height);
  const middleHeight = groundStart - skyEnd;
  const groundHeight = Math.ceil(RESERVED_GROUND * height);
  const skyHeight = height - middleHeight - groundHeight;
  if (skyHeight < Math.ceil(height * .025)) return null;

  const band = (top, size, outHeight) => sharp(body)
    .extract({left: 0, top, width, height: size}).resize(width, outHeight, {fit: "fill"}).png().toBuffer();
  const [sky, scene, terrain] = await Promise.all([
    band(0, skyEnd, skyHeight),
    band(skyEnd, middleHeight, middleHeight),
    band(groundStart, height - groundStart, groundHeight),
  ]);
  const image = await sharp({create: {width, height, channels: 3, background: "#f2efe3"}}).composite([
    {input: sky, left: 0, top: 0},
    {input: scene, left: 0, top: skyHeight},
    {input: terrain, left: 0, top: height - groundHeight},
  ]).webp({quality: 86}).toBuffer();
  return {body: image, ground: groundHeight / height};
}
