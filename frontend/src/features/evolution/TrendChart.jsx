export function TrendChart({
  title,
  unit = "",
  points = [],
  color = "#22d3ee",
  emptyMessage = "No logged values for this metric in the selected range.",
}) {
  const validPoints = points.filter(
    (p) => p.value !== null && p.value !== undefined && !Number.isNaN(Number(p.value))
  );

  if (validPoints.length === 0) {
    return (
      <div className="glass-panel p-5 space-y-2">
        <h4 className="text-sm font-semibold text-white">{title}</h4>
        <p className="py-8 text-center text-xs text-slate-400">{emptyMessage}</p>
      </div>
    );
  }

  const width = 540;
  const height = 190;
  const padX = 38;
  const padY = 24;
  const plotW = width - padX * 2;
  const plotH = height - padY * 2;

  const values = validPoints.map((p) => Number(p.value));
  const minVal = Math.min(...values);
  const maxVal = Math.max(...values);
  const range = maxVal - minVal || 1;

  const coords = validPoints.map((p, idx) => {
    const x =
      validPoints.length === 1
        ? padX + plotW / 2
        : padX + (idx / (validPoints.length - 1)) * plotW;
    const normalized = (Number(p.value) - minVal) / range;
    const y = padY + plotH - normalized * plotH;
    return { ...p, x, y, numVal: Number(p.value) };
  });

  const polylinePoints = coords.map((c) => `${c.x},${c.y}`).join(" ");

  return (
    <div className="glass-panel p-5 space-y-3">
      <div className="flex items-center justify-between">
        <h4 className="text-sm font-semibold text-white">{title}</h4>
        <span className="text-xs text-slate-400">
          {validPoints.length} logged point(s)
        </span>
      </div>

      <div className="w-full overflow-x-auto">
        <svg
          viewBox={`0 0 ${width} ${height}`}
          className="w-full min-w-[320px] h-44"
          role="img"
          aria-label={title}
        >
          {/* Horizontal guides */}
          {[0, 0.5, 1].map((step) => {
            const y = padY + plotH - step * plotH;
            const labelVal = minVal + step * range;
            return (
              <g key={step}>
                <line
                  x1={padX}
                  y1={y}
                  x2={width - padX}
                  y2={y}
                  stroke="#1e293b"
                  strokeDasharray="3 3"
                />
                <text
                  x={padX - 6}
                  y={y + 3}
                  textAnchor="end"
                  className="fill-slate-500 text-[9px]"
                >
                  {Number.isInteger(labelVal)
                    ? labelVal
                    : labelVal.toFixed(1)}
                </text>
              </g>
            );
          })}

          {coords.length > 1 && (
            <polyline
              fill="none"
              stroke={color}
              strokeWidth="2.5"
              strokeLinecap="round"
              strokeLinejoin="round"
              points={polylinePoints}
            />
          )}

          {coords.map((pt) => (
            <g key={pt.label}>
              <circle
                cx={pt.x}
                cy={pt.y}
                r="4.5"
                fill={color}
                stroke="#080a0f"
                strokeWidth="2"
              />
              <title>{`${pt.label}: ${pt.numVal}${unit ? ` ${unit}` : ""}`}</title>
            </g>
          ))}
        </svg>
      </div>

      <div className="flex items-center justify-between text-[11px] text-slate-400 border-t border-slate-800/80 pt-2">
        <span>Earliest: {validPoints[0].label}</span>
        <span>
          Latest: {validPoints[validPoints.length - 1].label} (
          <strong className="text-slate-200">
            {validPoints[validPoints.length - 1].value}
            {unit ? ` ${unit}` : ""}
          </strong>
          )
        </span>
      </div>
    </div>
  );
}
