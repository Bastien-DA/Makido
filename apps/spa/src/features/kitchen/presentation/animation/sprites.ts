/** Twice the largest size on screen, to stay sharp on dense screens */
const SUSHI_SPRITE_SIZE = 160;
const STAR_SPRITE_SIZE = 40;

function createSprite(
  size: number,
  draw: (context: CanvasRenderingContext2D) => void,
): HTMLCanvasElement {
  const sprite = document.createElement('canvas');
  sprite.width = size;
  sprite.height = size;
  const context = sprite.getContext('2d');
  if (context) {
    draw(context);
  }

  return sprite;
}

/** Four-pointed star */
function createStarSprite(color: string): HTMLCanvasElement {
  return createSprite(STAR_SPRITE_SIZE, (context) => {
    const center = STAR_SPRITE_SIZE / 2;
    context.translate(center, center);
    context.fillStyle = color;
    context.beginPath();
    for (let point = 0; point < 8; point += 1) {
      const radius = point % 2 === 0 ? center : center * 0.28;
      const angle = (point * Math.PI) / 4;
      context.lineTo(Math.cos(angle) * radius, Math.sin(angle) * radius);
    }
    context.fill();
  });
}

/** Resized once here rather than at each frame. Empty until the image is loaded */
function createSushiSprite(src: string): HTMLCanvasElement {
  return createSprite(SUSHI_SPRITE_SIZE, (context) => {
    const image = new Image();
    image.addEventListener('load', () => {
      const scale =
        SUSHI_SPRITE_SIZE / Math.max(image.naturalWidth, image.naturalHeight);
      const width = image.naturalWidth * scale;
      const height = image.naturalHeight * scale;
      context.imageSmoothingQuality = 'high';
      context.drawImage(
        image,
        (SUSHI_SPRITE_SIZE - width) / 2,
        (SUSHI_SPRITE_SIZE - height) / 2,
        width,
        height,
      );
    });
    image.src = src;
  });
}

export function createStarSprites(colors: string[]): HTMLCanvasElement[] {
  return colors.map((color) => createStarSprite(color));
}

export function createSushiSprites(sources: string[]): HTMLCanvasElement[] {
  return sources.map((src) => createSushiSprite(src));
}
