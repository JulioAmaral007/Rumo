/**
 * Reduz a foto da nota no navegador antes de mandar: a do celular tem de 3 a 12 MB, a rota aceita até 4 MB e a IA não
 * enxerga mais do que isso. O lado maior fica em 2400 px, que ainda deixa as letras miúdas do cupom legíveis.
 */
const MAX_SIDE = 2400;
const QUALITIES = [0.85, 0.7, 0.55] as const;
/** Abaixo do limite da rota (`MAX_PHOTO_BYTES`), com folga para o resto do formulário. */
const MAX_BYTES = 3_500_000;

function toJpeg(canvas: HTMLCanvasElement, quality: number): Promise<Blob | null> {
  return new Promise((resolve) => canvas.toBlob(resolve, "image/jpeg", quality));
}

/** A foto em JPEG, já reduzida; `null` se o navegador não conseguir abrir a imagem. */
export async function shrinkPhoto(file: File): Promise<Blob | null> {
  let bitmap: ImageBitmap;
  try {
    // `from-image` respeita a rotação que o celular grava na foto.
    bitmap = await createImageBitmap(file, { imageOrientation: "from-image" });
  } catch {
    return null;
  }
  const scale = Math.min(1, MAX_SIDE / Math.max(bitmap.width, bitmap.height));
  const canvas = document.createElement("canvas");
  canvas.width = Math.round(bitmap.width * scale);
  canvas.height = Math.round(bitmap.height * scale);
  const context = canvas.getContext("2d");
  if (!context) return null;
  context.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  bitmap.close();

  for (const quality of QUALITIES) {
    const blob = await toJpeg(canvas, quality);
    if (blob && blob.size <= MAX_BYTES) return blob;
  }
  return null;
}
