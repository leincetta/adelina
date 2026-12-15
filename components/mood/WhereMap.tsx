import { geoGraticule10, geoOrthographic, geoPath } from "d3-geo";
import { feature } from "topojson-client";
import type { GeometryCollection, Topology } from "topojson-specification";
import world from "world-atlas/countries-110m.json";

/**
 * Where Villa Adelina is in the world: a globe turned to the Americas, with
 * Argentina filled in, a mark on Villa Adelina and a dashed line up to
 * Brooklyn, where the gelato is made now. Drawn on the server into plain SVG,
 * so the page ships no map code.
 */

const VILLA_ADELINA: [number, number] = [-58.55, -34.52];
const BROOKLYN: [number, number] = [-73.94, 40.68];
const ARGENTINA = "032";
const SIZE = 600;

const topology = world as unknown as Topology<{ countries: GeometryCollection }>;
const countries = feature(topology, topology.objects.countries);
const projection = geoOrthographic()
  .rotate([66, 4])
  .fitExtent(
    [
      [8, 8],
      [SIZE - 8, SIZE - 8],
    ],
    { type: "Sphere" },
  );
const path = geoPath(projection);

export function WhereMap() {
  const [ax, ay] = projection(VILLA_ADELINA)!;
  const [bx, by] = projection(BROOKLYN)!;
  return (
    <svg viewBox={`0 0 ${SIZE} ${SIZE}`} className="h-full max-h-[56svh] w-auto max-w-full" role="img" aria-label="A globe with Villa Adelina, Buenos Aires, Argentina, marked, and a line up to Brooklyn, New York">
      <path d={path({ type: "Sphere" }) ?? ""} className="fill-surface stroke-tinta/30" strokeWidth={1} />
      <path d={path(geoGraticule10()) ?? ""} className="fill-none stroke-tinta/10" strokeWidth={0.75} />
      {countries.features.map((c) => (
        <path
          key={String(c.id)}
          d={path(c) ?? ""}
          className={c.id === ARGENTINA ? "fill-tinta" : "fill-tinta/15"}
          stroke="var(--color-surface)"
          strokeWidth={0.5}
        />
      ))}
      {/* From home to Brooklyn, along the globe. */}
      <path
        d={path({ type: "LineString", coordinates: [VILLA_ADELINA, BROOKLYN] }) ?? ""}
        className="fill-none stroke-tinta"
        strokeWidth={1.5}
        strokeDasharray="4 5"
      />
      {/* The two places in the Adelina red, like the logo. */}
      <circle cx={bx} cy={by} r={5} className="fill-cherry" />
      <text x={bx + 12} y={by + 5} className="fill-content text-[18px]" style={{ fontFamily: "var(--font-sans)" }}>
        Brooklyn
      </text>
      <circle cx={ax} cy={ay} r={14} className="fill-none stroke-cherry" strokeWidth={1.5} />
      <circle cx={ax} cy={ay} r={5} className="fill-cherry" />
      <text x={ax + 22} y={ay + 6} className="fill-content text-[20px]" style={{ fontFamily: "var(--font-sans)" }}>
        Villa Adelina
      </text>
    </svg>
  );
}
