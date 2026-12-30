"use client";

import React, { useState } from "react";
import Image from "next/image";

type UserAvatarProps = {
  src?: string | null;
  name?: string | null;
  size: number;
  className?: string;
  fallbackClassName?: string;
};

const UserAvatar = ({
  src,
  name,
  size,
  className = "h-full w-full object-cover",
  fallbackClassName = "flex h-full w-full items-center justify-center bg-emerald-700 text-xs font-semibold text-white",
}: UserAvatarProps) => {
  const [failedSrc, setFailedSrc] = useState<string | null>(null);
  const trimmed = src?.trim() || "";
  const initial = name?.trim().charAt(0).toUpperCase() || "U";

  if (trimmed && failedSrc !== trimmed) {
    return (
      <Image
        src={trimmed}
        alt={name || "User"}
        width={size}
        height={size}
        unoptimized
        className={className}
        onError={() => setFailedSrc(trimmed)}
      />
    );
  }

  return <span className={fallbackClassName}>{initial}</span>;
};

export default UserAvatar;
