type ImportedImageLike = string | { src: string };

export const getImageSrc = (image: ImportedImageLike): string =>
  typeof image === "string" ? image : image.src;
