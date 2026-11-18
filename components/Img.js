import Image from "next/image";
import { OPTIMIZED_IMAGE_HOSTS } from "@/lib/constants";

/*
 * Fills its parent (which must be `relative` and have a size, e.g. aspect-video).
 *
 * Hosts listed in OPTIMIZED_IMAGE_HOSTS (lib/constants.js) go through
 * next/image (resized, modern formats, lazy loaded). Images are URLs typed in
 * by admins (A-05), so any other host falls back to a plain <img> instead of
 * crashing next/image, which refuses unknown hosts.
 */
export default function Img({ src, alt, sizes, priority = false, className = "" }) {
  if (!src) {
    return (
      <div className="absolute inset-0 flex items-center justify-center bg-line text-sm text-muted">
        No image
      </div>
    );
  }

  if (OPTIMIZED_IMAGE_HOSTS.includes(getHostname(src))) {
    return (
      <Image
        src={src}
        alt={alt}
        fill
        sizes={sizes}
        priority={priority}
        className={`object-cover ${className}`}
      />
    );
  }

  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src={src}
      alt={alt}
      loading={priority ? "eager" : "lazy"}
      className={`absolute inset-0 h-full w-full object-cover ${className}`}
    />
  );
}

function getHostname(url) {
  try {
    return new URL(url).hostname;
  } catch {
    return ""; // invalid URL: the plain <img> below simply fails quietly
  }
}
