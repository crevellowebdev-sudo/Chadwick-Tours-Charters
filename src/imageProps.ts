import manifest from './image-manifest.json';
import { mediaUrl } from './mediaUrl';

type ImageEntry = {
  width: number;
  height: number;
  sources: { src: string; width: number }[];
};

/** Keep natural proportions and let the browser choose a suitable image resolution. */
export function imageProps(name: string, sizes = '(max-width: 767px) 100vw, 60vw') {
  const image = (manifest as Record<string, ImageEntry>)[name];
  if (!image) throw new Error(`Missing image metadata: ${name}`);
  return {
    src: mediaUrl(`/images/${name}.webp`),
    srcSet: image.sources.map(source => `${mediaUrl(source.src)} ${source.width}w`).join(', '),
    sizes,
    width: image.width,
    height: image.height,
  };
}
