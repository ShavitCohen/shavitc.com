/**
 * Player 1's portrait. To swap the photo, replace src/assets/player-photo.webp
 * with the new image (same file name; any size, background removed works best).
 * Width and height are read from the file at build time, so nothing else changes.
 */
import playerPhotoSrc from "@/assets/player-photo.webp";

export const playerPhoto = {
  src: playerPhotoSrc,
  alt: "Portrait of Shavit Cohen",
} as const;
