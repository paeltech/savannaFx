import { memo } from 'react';
import { Image, type ImageProps } from 'react-native';

/** Image that decodes at its displayed size and appears without Android's default fade. */
function Photo({ resizeMode = 'cover', ...rest }: ImageProps) {
  return <Image resizeMode={resizeMode} resizeMethod="resize" fadeDuration={0} accessibilityIgnoresInvertColors {...rest} />;
}

export default memo(Photo);
