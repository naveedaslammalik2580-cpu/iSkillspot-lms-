export function VideoEmbed({ src, title }: { src: string; title: string }) {
  return (
    <video
      controls
      preload="metadata"
      aria-label={`Video lesson: ${title}`}
      className="aspect-video w-full rounded-lg border bg-black"
      src={src}
    >
      Your browser does not support embedded video.
    </video>
  );
}
