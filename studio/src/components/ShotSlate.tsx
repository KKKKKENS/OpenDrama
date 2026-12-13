import type { SegmentItem } from '../types';

interface ShotSlateProps {
  segment: SegmentItem;
  large?: boolean;
}

export function ShotSlate({ segment, large = false }: ShotSlateProps) {
  const { shotVisual } = segment;
  const [c0, c1, c2] = shotVisual.palette;

  return (
    <svg
      className="shot-slate"
      viewBox="0 0 320 180"
      role="img"
      aria-label={`${segment.id} ${shotVisual.shotLabel}`}
    >
      <defs>
        <linearGradient id={`bg-${segment.id}`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor={c0} />
          <stop offset="100%" stopColor={c1} />
        </linearGradient>
        <radialGradient id={`key-${segment.id}`} cx="68%" cy="32%" r="65%">
          <stop offset="0%" stopColor={c2} stopOpacity="0.32" />
          <stop offset="100%" stopColor={c0} stopOpacity="0" />
        </radialGradient>
      </defs>

      {/* Base cinema lighting mood */}
      <rect width="320" height="180" fill={`url(#bg-${segment.id})`} />
      <rect width="320" height="180" fill={`url(#key-${segment.id})`} />

      {/* Subtle architectural perspective lines (convenience store counter / glass) */}
      <line x1="0" y1="128" x2="320" y2="128" stroke="rgba(240,237,232,0.14)" strokeWidth="1" />
      <line x1="0" y1="42" x2="320" y2="42" stroke="rgba(240,237,232,0.06)" strokeWidth="1" />
      <line x1="106" y1="0" x2="106" y2="180" stroke="rgba(240,237,232,0.05)" strokeWidth="1" />
      <line x1="214" y1="0" x2="214" y2="180" stroke="rgba(240,237,232,0.05)" strokeWidth="1" />

      {/* Rain streaks for night glass scenes */}
      {shotVisual.rain && (
        <g stroke="rgba(214,228,240,0.22)" strokeWidth="0.9">
          <line x1="34" y1="16" x2="26" y2="54" />
          <line x1="78" y1="22" x2="72" y2="62" />
          <line x1="142" y1="12" x2="136" y2="46" />
          <line x1="248" y1="18" x2="241" y2="60" />
          <line x1="286" y1="26" x2="280" y2="68" />
        </g>
      )}

      {/* Subject blocking markers */}
      {shotVisual.subjects.map((sub, i) => {
        const cx = (sub.x / 100) * 320;
        const cy = (sub.y / 100) * 180;
        const r = 13 * sub.scale;
        const isUnknown = sub.code === '?';
        const stroke = isUnknown ? '#d15b54' : sub.accent ? c2 : 'rgba(240,237,232,0.45)';
        return (
          <g key={`${sub.code}-${i}`}>
            {/* Subtle shoulder silhouette */}
            <path
              d={`M ${cx - r * 1.55} ${cy + r * 2.5} C ${cx - r * 1.4} ${cy + r * 0.9}, ${cx + r * 1.4} ${cy + r * 0.9}, ${cx + r * 1.55} ${cy + r * 2.5}`}
              fill="rgba(12,12,14,0.52)"
              stroke={stroke}
              strokeOpacity="0.6"
              strokeWidth="1"
            />
            <circle
              cx={cx}
              cy={cy}
              r={r}
              fill="rgba(12,12,14,0.62)"
              stroke={stroke}
              strokeWidth={sub.accent || isUnknown ? '1.5' : '1'}
              strokeDasharray={isUnknown ? '3 2' : undefined}
            />
            <text
              x={cx}
              y={cy + 4}
              textAnchor="middle"
              fill={isUnknown ? '#f3a19b' : '#f0ede8'}
              fontSize="10"
              fontFamily="JetBrains Mono, monospace"
              fontWeight="500"
            >
              {sub.code}
            </text>
            {large && (
              <text
                x={cx}
                y={cy + r + 15}
                textAnchor="middle"
                fill="rgba(240,237,232,0.82)"
                fontSize="9.5"
                fontFamily="Noto Sans SC, sans-serif"
              >
                {sub.label}
              </text>
            )}
          </g>
        );
      })}

      {/* Safe-frame cinema corner ticks */}
      <g stroke="rgba(240,237,232,0.34)" strokeWidth="1" fill="none">
        <path d="M12 22 L12 12 L22 12" />
        <path d="M298 12 L308 12 L308 22" />
        <path d="M12 158 L12 168 L22 168" />
        <path d="M298 168 L308 168 L308 158" />
      </g>

      {/* Top slate bar */}
      <text
        x="18"
        y="25"
        fill="rgba(240,237,232,0.85)"
        fontSize="10"
        fontFamily="JetBrains Mono, monospace"
      >
        {segment.id} · {shotVisual.shotLabel}
      </text>
      <text
        x="302"
        y="25"
        textAnchor="end"
        fill="rgba(240,237,232,0.68)"
        fontSize="10"
        fontFamily="JetBrains Mono, monospace"
      >
        {segment.seconds}.0s
      </text>

      {/* Bottom lighting / anomaly marker */}
      <text
        x="18"
        y="163"
        fill="rgba(240,237,232,0.64)"
        fontSize="9.5"
        fontFamily="Noto Sans SC, sans-serif"
      >
        {shotVisual.camera} · {shotVisual.lighting}
      </text>

      {(shotVisual.screenGlitch || shotVisual.faceDrift) && (
        <g>
          <rect
            x="228"
            y="148"
            width="76"
            height="18"
            rx="3"
            fill="rgba(209,91,84,0.88)"
          />
          <text
            x="266"
            y="160"
            textAnchor="middle"
            fill="#ffffff"
            fontSize="9.5"
            fontFamily="Noto Sans SC, sans-serif"
            fontWeight="500"
          >
            {shotVisual.screenGlitch ? '屏显陌生人' : '人物变脸'}
          </text>
        </g>
      )}
    </svg>
  );
}
