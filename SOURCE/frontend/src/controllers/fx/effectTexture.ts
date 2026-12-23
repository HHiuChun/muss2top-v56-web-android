import { gameVersion } from '../../version';
import { Texture, type Scene } from '../render/babylon/exports';
import { downloadDataFile, hasDataFile, loadMuSprite } from '@/controllers/assets/mu';
import { reportLoadFailure } from '../assets';
import { imageMimeOf } from '@/core/imageBytes';

const OZJ_HEADER_SIZE = 24;

const textureCache = new Map<string, Promise<Texture>>();

/** An effect texture from the original `Data/` tree (OZJ or OZT), one shared copy per file. */
export function loadEffectTexture(scene: Scene, file: string): Promise<Texture> {
  const cached = textureCache.get(file);
  if (cached) return cached;

  const sampler=gameVersion?.data?.classicArt?.effectSampler(file);
  const mode=sampler ? (sampler[0]==='L'?Texture.BILINEAR_SAMPLINGMODE:Texture.NEAREST_NEAREST) : undefined;
  const wrap=sampler?.[1]==='R'?Texture.WRAP_ADDRESSMODE:Texture.CLAMP_ADDRESSMODE;
  const pending = (async () => {
    // A file this version's tree does not have goes through the sprite
    // loader too: it hands back a 1x1 transparent pixel, so the effect draws
    // nothing instead of retrying a 404 every frame (`hasDataFile`).
    if (/\.ozt$/i.test(file) || !hasDataFile(file)) {
      // OZT (TGA with alpha): decoded through the sprite loader.
      const sprite = await loadMuSprite(file);
      return await new Promise<Texture>((resolve, reject) => {
        const texture = new Texture(
          sprite.url,
          scene,
        sampler ? true : undefined,
        undefined,
        mode,
          () => resolve(texture),
          (message, exception) => reject(exception ?? new Error(message ?? file))
        );
        if (sampler) texture.anisotropicFilteringLevel = 1;
        texture.wrapU = wrap;
        texture.wrapV = wrap;
      });
    }

    const ozj = await downloadDataFile(file);

    const image = ozj.slice(OZJ_HEADER_SIZE);
    const blob = new Blob([image], { type: imageMimeOf(image) });

    return await new Promise<Texture>((resolve, reject) => {
      const texture = new Texture(
        URL.createObjectURL(blob),
        scene,
        sampler ? true : undefined,
        undefined,
        mode,
        () => resolve(texture),
        (message, exception) => {
          console.error(`Could not load effect texture ${file}:`, message ?? exception);
          reject(exception ?? new Error(message ?? file));
        }
      );

      if (sampler) texture.anisotropicFilteringLevel = 1;
        texture.wrapU = wrap;
      texture.wrapV = wrap;
    });
  })();

  // Consumers that dispose a shared texture (particle systems do by default)
  // would otherwise leave the cache handing out a dead handle for the rest of
  // the session; evicting on dispose makes the next ask reload instead.
  void pending.then(texture => {
    texture.onDisposeObservable.addOnce(() => {
      if (textureCache.get(file) === pending) textureCache.delete(file);
    });
  }).catch(reportLoadFailure(file));

  textureCache.set(file, pending);

  return pending;
}
