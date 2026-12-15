/**
 * One cup, one flavor. The scoop takes the story's accent color. If the story
 * has a secondary color, it sits on top as a cherry (an amarena, usually).
 */
export function ScoopMotif({ topping, label }: { topping?: string; label?: string }) {
  return (
    <div className="mx-auto w-full max-w-xs" aria-hidden="true">
      <div className="flex flex-col items-center">
        {topping && (
          <div className="relative z-20 -mb-5 flex flex-col items-center">
            {/* Stem */}
            <div className="h-8 w-1 rotate-12 rounded-full" style={{ background: "var(--s-fg)" }} />
            {/* Cherry */}
            <div className="h-12 w-12 sm:h-14 sm:w-14 rounded-full" style={{ background: topping }} />
          </div>
        )}
        {/* Scoop */}
        <div
          className="relative z-10 -mb-8 h-40 w-48 sm:h-48 sm:w-56 rounded-t-full rounded-b-[45%]"
          style={{ background: "var(--s-accent)" }}
        />
        {/* Cup */}
        <div
          className="h-32 w-52 sm:h-36 sm:w-60 [clip-path:polygon(0_0,100%_0,86%_100%,14%_100%)]"
          style={{ background: "var(--s-fg)" }}
        />
      </div>
      {label && <p className="mt-10 text-center text-small uppercase tracking-[0.02em] s-muted">{label}</p>}
    </div>
  );
}
