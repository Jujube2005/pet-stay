"use client";

import { useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { PawPrint } from "lucide-react";

export function PropertyCover({ name, imageUrl }: { name: string; imageUrl: string | null }) {
  const router = useRouter();
  const [failedImageUrl, setFailedImageUrl] = useState<string | null>(null);
  const lastRefreshAt = useRef(0);
  const currentImageUrl = imageUrl && imageUrl !== failedImageUrl ? imageUrl : null;

  function handleImageError() {
    if (Date.now() - lastRefreshAt.current > 30 * 60 * 1000) {
      lastRefreshAt.current = Date.now();
      router.refresh();
    } else {
      setFailedImageUrl(imageUrl);
    }
  }

  return (
    <div className="aspect-[1.55/1] overflow-hidden rounded-2xl bg-[#deddda]">
      {currentImageUrl ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={currentImageUrl}
          alt={`${name} property`}
          onError={handleImageError}
          className="h-full w-full object-cover"
        />
      ) : (
        <div className="grid h-full place-items-center text-[#9b928d]">
          <div className="flex flex-col items-center gap-2 text-sm">
            <PawPrint size={32} strokeWidth={1.5} aria-hidden="true" />
            <span>Property photo unavailable</span>
          </div>
        </div>
      )}
    </div>
  );
}
