"use client";

import React, { CSSProperties, ReactNode, useEffect, useState } from "react";
import {
  cacheMaterialIcon,
  getCachedMaterialIconSvg,
} from "@/lib/materialIconCache";

interface MaterialIconProps {
  src?: string;
  alt: string;
  size: number;
  className?: string;
  style?: CSSProperties;
  fallback?: ReactNode;
}

const MaterialIcon: React.FC<MaterialIconProps> = ({
  src,
  alt,
  size,
  className,
  style,
  fallback = null,
}) => {
  const [loadedIcon, setLoadedIcon] = useState<
    { src: string; markup: string } | undefined
  >();
  const cachedSvgMarkup = getCachedMaterialIconSvg(src);

  useEffect(() => {
    if (!src || cachedSvgMarkup) {
      return;
    }

    let isMounted = true;
    void cacheMaterialIcon(src).then((markup) => {
      if (isMounted && markup) {
        setLoadedIcon({ src, markup });
      }
    });

    return () => {
      isMounted = false;
    };
  }, [cachedSvgMarkup, src]);

  const svgMarkup =
    cachedSvgMarkup ?? (loadedIcon && loadedIcon.src === src ? loadedIcon.markup : undefined);

  if (!src) {
    return <>{fallback}</>;
  }

  if (!svgMarkup) {
    return (
      <img
        src={src}
        alt={alt}
        width={size}
        height={size}
        className={`inline-flex shrink-0 select-none object-contain align-middle ${className ?? ""}`}
        style={{
          width: size,
          height: size,
          ...style,
        }}
        draggable={false}
        decoding="async"
      />
    );
  }

  return (
    <span
      role="img"
      aria-label={alt}
      className={`inline-flex shrink-0 select-none items-center justify-center overflow-hidden align-middle leading-none ${className ?? ""} [&_svg]:block [&_svg]:max-w-full [&_svg]:max-h-full [&_svg]:w-full [&_svg]:h-full`}
      style={{ width: size, height: size, minWidth: size, minHeight: size, ...style }}
      dangerouslySetInnerHTML={{ __html: svgMarkup }}
    />
  );
};

export default MaterialIcon;
