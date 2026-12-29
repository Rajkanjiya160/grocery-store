import { useEffect, useRef, useState } from "react";

// shows the small copy at once, then fades into the sharp copy when it has loaded
export default function SmartImage({
  src,
  thumb,
  alt = "",
  className = "",
}: {
  src: string;
  thumb?: string | null;
  alt?: string;
  className?: string;
}) {
  const [sharp, setSharp] = useState(false);
  const ref = useRef<HTMLImageElement>(null);
  useEffect(() => {
    setSharp(!!ref.current?.complete && ref.current.naturalWidth > 0);
  }, [src]);
  const progressive = !!thumb && thumb !== src;
  return (
    <div className={`relative overflow-hidden bg-gray-100 ${className}`}>
      {progressive && (
        <img
          src={thumb!}
          alt=""
          aria-hidden
          className={`absolute inset-0 h-full w-full scale-105 object-cover blur-sm transition-opacity duration-300 ${sharp ? "opacity-0" : "opacity-100"}`}
        />
      )}
      <img
        ref={ref}
        src={src}
        alt={alt}
        decoding="async"
        onLoad={() => setSharp(true)}
        className={`relative h-full w-full object-cover transition-opacity duration-300 ${sharp || !progressive ? "opacity-100" : "opacity-0"}`}
      />
    </div>
  );
}
