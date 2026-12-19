/**
 * Plain SVG donut for AllocationDonut. Drawn without a chart library: Recharts here cost
 * ~100 KiB of JS on every page that shows a donut, for a shape a few path commands describe.
 * Geometry matches the previous chart: inner radius 62 %, 1.5° gaps, white separators,
 * starting at 12 o'clock and running clockwise.
 */
const R = 100;
const INNER = 62;
const GAP_DEG = 1.5;

const point = (deg: number, r: number) => {
  const a = (deg * Math.PI) / 180;
  return `${(Math.sin(a) * r).toFixed(3)} ${(-Math.cos(a) * r).toFixed(3)}`;
};

function sector(start: number, end: number): string {
  const large = end - start > 180 ? 1 : 0;
  return [
    `M ${point(start, R)}`,
    `A ${R} ${R} 0 ${large} 1 ${point(end, R)}`,
    `L ${point(end, INNER)}`,
    `A ${INNER} ${INNER} 0 ${large} 0 ${point(start, INNER)}`,
    "Z",
  ].join(" ");
}

const RING = `M 0 ${-R} A ${R} ${R} 0 1 1 0 ${R} A ${R} ${R} 0 1 1 0 ${-R} Z M 0 ${-INNER} A ${INNER} ${INNER} 0 1 0 0 ${INNER} A ${INNER} ${INNER} 0 1 0 0 ${-INNER} Z`;

export default function DonutPie({ data }: { data: { key: string; color: string; n: number }[] }) {
  const parts = data.filter((d) => d.n > 0);
  const total = parts.reduce((t, d) => t + d.n, 0);
  if (total <= 0) return null;

  const gap = parts.length > 1 ? GAP_DEG : 0;
  const span = 360 - gap * parts.length;
  let at = 0;

  return (
    <svg viewBox="-102 -102 204 204" width="100%" height="100%" focusable="false">
      {parts.length === 1 ? (
        <path d={RING} fillRule="evenodd" fill={parts[0]?.color} />
      ) : (
        parts.map((d) => {
          const start = at;
          const end = start + (d.n / total) * span;
          at = end + gap;
          return (
            <path
              key={d.key}
              d={sector(start, end)}
              fill={d.color}
              stroke="#FFFFFF"
              strokeWidth={2}
              vectorEffect="non-scaling-stroke"
            />
          );
        })
      )}
    </svg>
  );
}
