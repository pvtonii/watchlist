/** Round number on a poster: which movie of its collection this is. */
export default function PartBadge({ part }: { part: number }) {
  return (
    <div
      role="img"
      aria-label={`Part ${part} of its collection`}
      title={`Part ${part}`}
      className="flex h-[22px] min-w-[22px] items-center justify-center rounded-full bg-foreground px-1 text-xs leading-none font-extrabold text-background shadow"
    >
      {part}
    </div>
  );
}
