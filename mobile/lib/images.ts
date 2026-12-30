import { Image, Platform, type ImageSourcePropType } from 'react-native';

const remote = new Map<string, ImageSourcePropType>();

/** Stable source for a remote image, cached on disk where the platform allows. */
export function remoteImage(uri: string): ImageSourcePropType {
  let source = remote.get(uri);
  if (!source) {
    source = Platform.OS === 'ios' ? { uri, cache: 'force-cache' } : { uri };
    remote.set(uri, source);
  }
  return source;
}

/** Warms the image cache for photos the user is about to see. */
export function preloadImages(uris: (string | null | undefined)[]) {
  for (const uri of uris) if (uri) Image.prefetch(uri).catch(() => {});
}
