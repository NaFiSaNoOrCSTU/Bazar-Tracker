"use client";

import React, { useState } from "react";
import Image from "next/image";
import { isHttpImageUrl } from "@/lib/format";

type ProductIconProps = {
  image?: string;
  categoryIcon?: string;
  alt?: string;
  imgClassName?: string;
  textClassName?: string;
  size?: number;
};

const ProductIcon = ({
  image,
  categoryIcon,
  alt = "",
  imgClassName = "h-6 w-6 shrink-0 object-contain",
  textClassName = "leading-none",
  size = 24,
}: ProductIconProps) => {
  const [failedSrc, setFailedSrc] = useState<string | null>(null);
  const raw = image?.trim() || "";
  const fallback = categoryIcon?.trim() || "🛒";

  if (isHttpImageUrl(raw) && failedSrc !== raw) {
    return (
      <Image
        src={raw}
        alt={alt}
        width={size}
        height={size}
        unoptimized
        className={imgClassName}
        onError={() => setFailedSrc(raw)}
      />
    );
  }

  const display = !isHttpImageUrl(raw) && raw ? raw : fallback;

  return (
    <span className={textClassName} aria-hidden="true">
      {display}
    </span>
  );
};

export default ProductIcon;
