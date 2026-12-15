/**
 * A sandwich drawn in layers: cookie, gelato, a thin filling, gelato, cookie.
 * Colors come from the story theme, so it reads as the story's own object
 * until real photography replaces it.
 */
export function LayersMotif({ labels }: { labels?: string[] }) {
  const cookie = "var(--s-fg)";
  const gelato = "color-mix(in srgb, var(--s-accent) 22%, var(--s-bg))";
  const filling = "var(--s-accent)";

  const layers = [
    { color: cookie, height: "h-10 sm:h-14", radius: "rounded-t-[2.5rem] rounded-b-md" },
    { color: gelato, height: "h-14 sm:h-20", radius: "" },
    { color: filling, height: "h-2.5 sm:h-3", radius: "" },
    { color: gelato, height: "h-14 sm:h-20", radius: "" },
    { color: cookie, height: "h-10 sm:h-14", radius: "rounded-b-[2.5rem] rounded-t-md" },
  ];

  return (
    <div className="relative mx-auto w-full max-w-md" aria-hidden="true">
      <div className="flex flex-col gap-1 -rotate-3">
        {layers.map((layer, i) => (
          <div
            key={i}
            className={`${layer.height} ${layer.radius} w-full`}
            style={{ background: layer.color }}
          />
        ))}
      </div>
      {labels && labels.length > 0 && (
        <ul className="mt-8 flex flex-wrap justify-center gap-x-5 gap-y-2 text-small uppercase tracking-[0.02em] s-muted">
          {labels.map((label) => (
            <li key={label}>{label}</li>
          ))}
        </ul>
      )}
    </div>
  );
}
