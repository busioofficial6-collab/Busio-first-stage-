/** A tiny trend line drawn from real weekly numbers. */
export default function Sparkline({ data }: { data: number[] }) {
  const max = Math.max(...data), min = Math.min(...data), r = max - min;
  const pts = data.map((v, i) => `${((i * 120) / Math.max(1, data.length - 1)).toFixed(1)},${(r ? 28 - ((v - min) / r) * 24 : 16).toFixed(1)}`).join(" ");
  return (
    <svg viewBox="0 0 120 32" width="100%" height="32" preserveAspectRatio="none" aria-hidden="true" className="mt-2 text-ac">
      <polyline points={pts} fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" vectorEffect="non-scaling-stroke" />
    </svg>
  );
}
