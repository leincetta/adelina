/**
 * A lemon cut in half, drawn with CSS: rind, pith and ten segments, plus a
 * leaf in the story's text color. Stands in until real photography exists.
 */
export function CitrusMotif() {
  return (
    <div className="relative mx-auto aspect-square w-full max-w-sm" aria-hidden="true">
      {/* Leaf */}
      <div
        className="absolute -top-4 right-6 h-24 w-12 rotate-[35deg] rounded-[100%_0_100%_0]"
        style={{ background: "var(--s-fg)" }}
      />
      {/* Rind */}
      <div className="absolute inset-0 rounded-full" style={{ background: "#e9b620" }} />
      {/* Pith */}
      <div className="absolute inset-[5%] rounded-full" style={{ background: "#fbf1c4" }} />
      {/* Flesh, split into segments by thin pith lines */}
      <div
        className="absolute inset-[9%] rounded-full"
        style={{
          background:
            "repeating-conic-gradient(from 8deg, #f6d548 0deg 33deg, #fbf1c4 33deg 36deg)",
        }}
      />
      {/* Core */}
      <div className="absolute inset-[45%] rounded-full" style={{ background: "#fbf1c4" }} />
    </div>
  );
}
