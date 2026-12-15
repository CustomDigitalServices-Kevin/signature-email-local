// Crop the pixels before export for mail clients that ignore object-fit.
export async function squarePhoto(src: string): Promise<string> {
  const image = new Image();
  image.src = src;
  await image.decode();
  const { naturalWidth: width, naturalHeight: height } = image;
  if (width === height) return src;
  const side = Math.min(width, height);
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = side;
  const context = canvas.getContext("2d");
  if (!context) throw new Error("Missing canvas context");
  context.drawImage(image, (width - side) / 2, (height - side) / 2, side, side, 0, 0, side, side);
  const type = src.slice(5).split(/[;,]/, 1)[0];
  const cropped = canvas.toDataURL(type);
  if (cropped === "data:,") throw new Error("Photo exceeds canvas limits");
  return cropped;
}
