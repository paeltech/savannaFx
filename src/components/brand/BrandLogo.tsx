import { getLogoLayout, type LogoBackground, type LogoVariant } from "@shared/brand/logo";
import { cn } from "@/lib/utils";

export interface BrandLogoProps {
  variant?: LogoVariant;
  /** Surface behind the logo. Selects the approved colourway. */
  background?: LogoBackground;
  /** Artwork width in px, excluding clear space. Clamped to the brand minimum. */
  width?: number;
  /** Accessible name. Pass an empty string when nearby text already names the brand. */
  label?: string;
  /** Layout classes for the wrapper. Do not rotate, filter or recolour the logo. */
  className?: string;
}

const BrandLogo = ({ variant = "horizontal", background = "dark", width, label = "SavannaFX", className }: BrandLogoProps) => {
  const logo = getLogoLayout(variant, background, width);
  const decorative = label === "";

  return (
    <span
      className={cn("inline-flex shrink-0", className)}
      style={{ padding: logo.clearSpace }}
      data-brand-logo={variant}
    >
      <svg
        xmlns="http://www.w3.org/2000/svg"
        viewBox={logo.viewBox}
        width={logo.width}
        height={logo.height}
        style={{ width: logo.width, height: logo.height, maxWidth: "none", flexShrink: 0 }}
        role={decorative ? undefined : "img"}
        aria-label={decorative ? undefined : label}
        aria-hidden={decorative || undefined}
        focusable="false"
      >
        {logo.layers.map((layer) => (
          <path key={layer.id} d={layer.d} fill={layer.fill} fillRule={layer.fillRule} />
        ))}
      </svg>
    </span>
  );
};

export default BrandLogo;
