/**
 * Two cups, one flavor each: Adelina never mixes flavors in one cup. The
 * first scoop takes the story's accent color, the second its secondary color.
 */
export function CupsMotif({ secondary, labels }: { secondary?: string; labels?: string[] }) {
  const scoops = ["var(--s-accent)", secondary ?? "color-mix(in srgb, var(--s-accent) 45%, var(--s-fg))"];

  return (
    <div className="mx-auto w-full max-w-md" aria-hidden="true">
      <div className="flex items-end justify-center gap-6 sm:gap-10">
        {scoops.map((color, i) => (
          <div key={i} className={`flex flex-col items-center ${i === 1 ? "translate-y-4" : ""}`}>
            {/* Scoop */}
            <div
              className="relative z-10 -mb-6 h-28 w-32 sm:h-36 sm:w-40 rounded-t-full rounded-b-[45%]"
              style={{ background: color }}
            />
            {/* Cup */}
            <div
              className="h-24 w-36 sm:h-28 sm:w-44 [clip-path:polygon(0_0,100%_0,86%_100%,14%_100%)]"
              style={{ background: "var(--s-fg)" }}
            />
          </div>
        ))}
      </div>
      {labels && labels.length > 0 && (
        <ul className="mt-10 flex flex-wrap justify-center gap-x-8 gap-y-2 text-small uppercase tracking-[0.02em] s-muted">
          {labels.map((label) => (
            <li key={label}>{label}</li>
          ))}
        </ul>
      )}
    </div>
  );
}
