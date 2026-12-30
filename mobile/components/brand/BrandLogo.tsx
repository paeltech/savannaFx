import { memo } from 'react';
import { View, type StyleProp, type ViewStyle } from 'react-native';
import Svg, { Path } from 'react-native-svg';
import { getLogoLayout, type LogoBackground, type LogoVariant } from '../../../shared/brand/logo';

export interface BrandLogoProps {
  variant?: LogoVariant;
  /** Surface behind the logo. Selects the approved colourway. */
  background?: LogoBackground;
  /** Artwork width in dp, excluding clear space. Clamped to the brand minimum. */
  width?: number;
  /** Accessible name. Pass an empty string when nearby text already names the brand. */
  label?: string;
  /** Layout styles for the wrapper. Padding, transforms and size are ignored. */
  style?: StyleProp<Pick<ViewStyle, 'alignSelf' | 'margin' | 'marginTop' | 'marginBottom' | 'marginLeft' | 'marginRight' | 'marginHorizontal' | 'marginVertical' | 'opacity'>>;
}

function BrandLogo({
  variant = 'horizontal',
  background = 'dark',
  width,
  label = 'SavannaFX',
  style,
}: BrandLogoProps) {
  const logo = getLogoLayout(variant, background, width);
  const decorative = label === '';

  return (
    <View
      style={[style, { padding: logo.clearSpace, flexShrink: 0 }]}
      accessible={!decorative}
      accessibilityRole={decorative ? undefined : 'image'}
      accessibilityLabel={decorative ? undefined : label}
      importantForAccessibility={decorative ? 'no-hide-descendants' : 'yes'}
      accessibilityElementsHidden={decorative}
    >
      <Svg width={logo.width} height={logo.height} viewBox={logo.viewBox}>
        {logo.layers.map((layer) => (
          <Path key={layer.id} d={layer.d} fill={layer.fill} fillRule={layer.fillRule} />
        ))}
      </Svg>
    </View>
  );
}

export default memo(BrandLogo);
