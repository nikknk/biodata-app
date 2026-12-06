/**
 * Hand-crafted vector ornaments for premium templates.
 * All artwork is procedural SVG (react-pdf primitives) — no raster assets —
 * so output stays print-crisp at any DPI and fully offline.
 *
 * Craft note: premium scrollwork is built from FILLED tapered shapes
 * (spiral scrolls, leaves, petals), not uniform-width strokes — strokes
 * read as wire, filled comma/scroll forms read as ornament.
 * Colors are passed in; ornaments never hard-code a palette.
 */
import { Circle, Path, Svg } from "@react-pdf/renderer";
import type { Style } from "@react-pdf/types";

// ── math helpers ─────────────────────────────────────────────────

function rot(x: number, y: number, cx: number, cy: number, deg: number): [number, number] {
  const r = (deg * Math.PI) / 180;
  const c = Math.cos(r);
  const s = Math.sin(r);
  return [cx + (x - cx) * c - (y - cy) * s, cy + (x - cx) * s + (y - cy) * c];
}

const n = (v: number) => Math.round(v * 100) / 100;
const pt = (x: number, y: number) => `${n(x)} ${n(y)}`;

/**
 * Filled tapering spiral scroll — the signature shape of premium ornament.
 * Archimedean spiral centerline; width swells to a round head at the outer
 * end and tapers to a point at the inner tail. Drawn as a closed polygon of
 * sampled edge points (outer edge forward, inner edge back).
 *
 * (cx,cy) spiral center; r0 outer radius; turns how tightly it winds;
 * maxW widest stroke of the head; startDeg where the outer head begins;
 * dir +1 clockwise / -1 counter-clockwise winding.
 */
export function spiralPath(
  cx: number,
  cy: number,
  r0: number,
  turns: number,
  maxW: number,
  startDeg = 0,
  dir = 1,
): string {
  const STEPS = 30;
  const outer: Array<[number, number]> = [];
  const inner: Array<[number, number]> = [];
  for (let i = 0; i <= STEPS; i++) {
    const t = i / STEPS; // 0 = outer head, 1 = inner tail
    const ang = ((startDeg + dir * t * turns * 360) * Math.PI) / 180;
    const r = r0 * (1 - t * 0.86);
    const cxp = cx + r * Math.cos(ang);
    const cyp = cy + r * Math.sin(ang);
    // width profile: plump rounded head at the outer end (t=0),
    // tapering smoothly to a pointed inner tail (t=1)
    const w = maxW * Math.pow(1 - t, 0.72) + 0.01;
    // normal = perpendicular to radial direction approx (use radial+90°)
    const na = ang + (Math.PI / 2) * dir;
    const nx = Math.cos(na);
    const ny = Math.sin(na);
    outer.push([cxp + (nx * w) / 2, cyp + (ny * w) / 2]);
    inner.push([cxp - (nx * w) / 2, cyp - (ny * w) / 2]);
  }
  const f = outer.map(([x, y]) => pt(x, y));
  const b = inner.reverse().map(([x, y]) => pt(x, y));
  return `M ${f[0]} L ${f.slice(1).join(" L ")} L ${b.join(" L ")} Z`;
}

/** Smooth tapering vine (filled) following a quadratic bezier spine. */
function vinePath(
  x0: number, y0: number,
  x1: number, y1: number,
  x2: number, y2: number,
  w0: number,
): string {
  const STEPS = 18;
  const outer: Array<[number, number]> = [];
  const inner: Array<[number, number]> = [];
  for (let i = 0; i <= STEPS; i++) {
    const t = i / STEPS;
    const mt = 1 - t;
    const x = mt * mt * x0 + 2 * mt * t * x1 + t * t * x2;
    const y = mt * mt * y0 + 2 * mt * t * y1 + t * t * y2;
    // derivative for normal
    const dx = 2 * mt * (x1 - x0) + 2 * t * (x2 - x1);
    const dy = 2 * mt * (y1 - y0) + 2 * t * (y2 - y1);
    const len = Math.hypot(dx, dy) || 1;
    const nx = -dy / len;
    const ny = dx / len;
    const w = (w0 * (1 - t * 0.85) + 0.05) / 2;
    outer.push([x + nx * w, y + ny * w]);
    inner.push([x - nx * w, y - ny * w]);
  }
  const f = outer.map(([x, y]) => pt(x, y));
  const b = inner.reverse().map(([x, y]) => pt(x, y));
  return `M ${f[0]} L ${f.slice(1).join(" L ")} L ${b.join(" L ")} Z`;
}

/** Pointed leaf (filled) — base at (bx,by), tip pointing along angleDeg. */
export function leafPath(
  bx: number,
  by: number,
  angleDeg: number,
  len: number,
  wid: number,
  bend = 0,
): string {
  // local: base (0,0) tip (0,-len), control bulge ±wid, optional lateral bend
  const c1x = wid + bend;
  const c2x = wid - bend;
  const local: Array<[number, number]> = [
    [0, 0],
    [c1x, -len * 0.32],
    [c2x, -len * 0.72],
    [0, -len],
    [-c2x, -len * 0.72],
    [-c1x, -len * 0.32],
  ];
  const p = local
    .map(([x, y]) => rot(x, y, 0, 0, angleDeg))
    .map(([x, y]) => pt(x + bx, y + by));
  return `M ${p[0]} C ${p[1]} ${p[2]} ${p[3]} C ${p[4]} ${p[5]} ${p[0]} Z`;
}

/** Petal ring segment for mandalas — same as leaf but rooted off-center. */
function petalPath(
  cx: number,
  cy: number,
  angle: number,
  r0: number,
  r1: number,
  wid: number,
): string {
  const a = ((angle - 90) * Math.PI) / 180;
  const bx = cx + r0 * Math.cos((angle * Math.PI) / 180);
  const by = cy + r0 * Math.sin((angle * Math.PI) / 180);
  void a;
  // leaf from ring point outward
  return leafPath(bx, by, angle + 180, r1 - r0, wid);
}

// ── corner flourish ──────────────────────────────────────────────

/**
 * Scroll composition for the TOP-LEFT corner in a 96×96 design space.
 * Bold head scroll at the diagonal, tapering vines sweeping along both
 * edges, leaves and berry dots. Mirror via style transforms.
 */
function FlourishInner({ color }: { color: string }) {
  // Diagonal-symmetric bracket: every element off the diagonal is drawn
  // twice — once as designed, once mirrored across the x=y diagonal —
  // which guarantees the balanced look of classic corner scrollwork.
  return (
    <>
      {/* central tapering stem sweeping along the diagonal into the page,
          ending in a plump scroll */}
      <Path d={vinePath(2, 2, 16, 16, 30, 30, 3.2)} fill={color} />
      <Path d={spiralPath(33, 33, 7.5, 1.15, 5.4, 230, 1)} fill={color} />
      {/* mirrored vine arms hugging the edges, ending in small curls */}
      <Path d={vinePath(4, 2.5, 26, 2, 48, 4.5, 2.2)} fill={color} />
      <Path d={vinePath(2.5, 4, 2, 26, 4.5, 48, 2.2)} fill={color} />
      <Path d={spiralPath(52, 7, 5.5, 1.05, 3.8, 110, -1)} fill={color} />
      <Path d={spiralPath(7, 52, 5.5, 1.05, 3.8, 20, 1)} fill={color} />
      {/* mirrored leaf pairs accenting the stem — slender and separated */}
      <Path d={leafPath(14, 8, 120, 11, 3.2, 2)} fill={color} />
      <Path d={leafPath(8, 14, 60, 11, 3.2, 2)} fill={color} />
      <Path d={leafPath(23, 15, 130, 10, 3, 1.8)} fill={color} />
      <Path d={leafPath(15, 23, 50, 10, 3, 1.8)} fill={color} />
      {/* small tendril curls flanking the central scroll */}
      <Path d={spiralPath(40, 24, 4, 0.95, 2.6, 210, -1)} fill={color} />
      <Path d={spiralPath(24, 40, 4, 0.95, 2.6, 320, 1)} fill={color} />
      {/* finial diamond at the very corner + trailing berries */}
      <Path d="M 1.2 4.6 L 4.6 1.2 L 7.2 3.8 L 3.8 7.2 Z" fill={color} />
      <Circle cx={58} cy={9} r={1.6} fill={color} />
      <Circle cx={63} cy={14} r={1.05} fill={color} />
      <Circle cx={9} cy={58} r={1.6} fill={color} />
      <Circle cx={14} cy={63} r={1.05} fill={color} />
      <Circle cx={44} cy={44} r={1.5} fill={color} />
    </>
  );
}

/** Single corner flourish Svg (top-left orientation). */
export function CornerFlourish({
  color,
  size = 96,
  style,
}: {
  color: string;
  size?: number;
  style?: Style;
}) {
  return (
    <Svg width={size} height={size} viewBox="0 0 96 96" style={style}>
      <FlourishInner color={color} />
    </Svg>
  );
}

/** Four mirrored corner flourishes positioned absolutely inside the page. */
export function CornerFlourishes({
  color,
  inset = 6,
  size = 96,
}: {
  color: string;
  inset?: number;
  size?: number;
}) {
  return (
    <>
      <Svg width={size} height={size} viewBox="0 0 96 96" style={{ position: "absolute", top: inset, left: inset }}>
        <FlourishInner color={color} />
      </Svg>
      <Svg width={size} height={size} viewBox="0 0 96 96" style={{ position: "absolute", top: inset, right: inset, transform: "scaleX(-1)" }}>
        <FlourishInner color={color} />
      </Svg>
      <Svg width={size} height={size} viewBox="0 0 96 96" style={{ position: "absolute", bottom: inset, left: inset, transform: "scaleY(-1)" }}>
        <FlourishInner color={color} />
      </Svg>
      <Svg width={size} height={size} viewBox="0 0 96 96" style={{ position: "absolute", bottom: inset, right: inset, transform: "scale(-1,-1)" }}>
        <FlourishInner color={color} />
      </Svg>
    </>
  );
}

// ── mandala medallion ────────────────────────────────────────────

/** Procedural mandala: concentric rings of petals, dots and keylines. */
export function Mandala({
  color,
  size = 120,
  opacity = 1,
  style,
}: {
  color: string;
  size?: number;
  opacity?: number;
  style?: Style;
}) {
  const c = 60;
  const petalsOuter: string[] = [];
  const petalsInner: string[] = [];
  const dots: Array<[number, number]> = [];
  for (let i = 0; i < 16; i++) {
    petalsOuter.push(petalPath(c, c, i * 22.5, 26, 46, 7));
  }
  for (let i = 0; i < 12; i++) {
    petalsInner.push(petalPath(c, c, i * 30 + 15, 15, 26, 5.5));
  }
  for (let i = 0; i < 24; i++) {
    const [x, y] = rot(0, -51.5, 0, 0, i * 15);
    dots.push([c + x, c + y]);
  }
  return (
    <Svg width={size} height={size} viewBox="0 0 120 120" style={style} opacity={opacity}>
      {petalsOuter.map((d, i) => (
        <Path key={`o${i}`} d={d} fill="none" stroke={color} strokeWidth={0.8} />
      ))}
      <Circle cx={c} cy={c} r={26} fill="none" stroke={color} strokeWidth={0.8} />
      {petalsInner.map((d, i) => (
        <Path key={`i${i}`} d={d} fill={color} opacity={0.85} />
      ))}
      <Circle cx={c} cy={c} r={13.5} fill="none" stroke={color} strokeWidth={0.8} />
      <Circle cx={c} cy={c} r={9.5} fill="none" stroke={color} strokeWidth={0.5} />
      <Circle cx={c} cy={c} r={4} fill={color} />
      {dots.map(([x, y], i) => (
        <Circle key={`d${i}`} cx={x} cy={y} r={1.1} fill={color} />
      ))}
      <Circle cx={c} cy={c} r={47.5} fill="none" stroke={color} strokeWidth={0.5} />
    </Svg>
  );
}

// ── ornamental divider ───────────────────────────────────────────

/** Horizontal divider: center medallion with scrolling arms and leaves. */
export function OrnamentDivider({
  color,
  width = 200,
  style,
}: {
  color: string;
  width?: number;
  style?: Style;
}) {
  const half = width / 2;
  const armEnd = width - 6;
  // scale arms to requested width; design center is (half, 8)
  const mid = 8;
  return (
    <Svg width={width} height={16} viewBox={`0 0 ${width} 16`} style={style}>
      {/* tapering vine arms left and right */}
      <Path d={vinePath(half - 8, mid, half - width * 0.22, mid - 4.5, 8, mid - 1, 2.6)} fill={color} />
      <Path d={vinePath(half + 8, mid, half + width * 0.22, mid - 4.5, armEnd - 8, mid - 1, 2.6)} fill={color} />
      <Path d={vinePath(half - 8, mid, half - width * 0.2, mid + 4.5, 14, mid + 2.5, 1.8)} fill={color} />
      <Path d={vinePath(half + 8, mid, half + width * 0.2, mid + 4.5, armEnd - 14, mid + 2.5, 1.8)} fill={color} />
      {/* tiny scroll curls at arm ends */}
      <Path d={spiralPath(9, mid - 4.5, 5, 1.05, 2.6, 200, 1)} fill={color} />
      <Path d={spiralPath(armEnd - 1, mid - 4.5, 5, 1.05, 2.6, 160, -1)} fill={color} />
      {/* leaves hugging the medallion */}
      <Path d={leafPath(half - 10, mid + 1.5, 205, 9, 3.4, 1)} fill={color} />
      <Path d={leafPath(half + 10, mid + 1.5, -25, 9, 3.4, 1)} fill={color} />
      {/* center medallion: ringed diamond */}
      <Path d={`M ${half} ${mid - 5.5} l 5.5 5.5 l -5.5 5.5 l -5.5 -5.5 Z`} fill="none" stroke={color} strokeWidth={1} />
      <Path d={`M ${half} ${mid - 2.8} l 2.8 2.8 l -2.8 2.8 l -2.8 -2.8 Z`} fill={color} />
      {/* dots flanking medallion */}
      <Circle cx={half - 14} cy={mid - 3} r={1.2} fill={color} />
      <Circle cx={half + 14} cy={mid - 3} r={1.2} fill={color} />
    </Svg>
  );
}

// ── pattern lattice (tone-on-tone page texture) ──────────────────

/**
 * Subtle full-page ornamental lattice. For tone-on-tone use a slightly
 * lighter shade of the page background.
 */
export function PatternLattice({
  color,
  variant = "paisley",
  opacity = 1,
}: {
  color: string;
  variant?: "paisley" | "floral" | "jaali";
  opacity?: number;
}) {
  const items: React.ReactNode[] = [];
  if (variant === "paisley") {
    let row = 0;
    for (let y = 26; y < 842; y += 54) {
      const off = row % 2 ? 30 : 0;
      for (let x = 26 + off; x < 595; x += 60) {
        const angle = row % 2 ? 185 : 5;
        items.push(
          <Path
            key={`${x}-${y}`}
            d={leafPath(x, y, angle, 13, 5)}
            fill="none"
            stroke={color}
            strokeWidth={0.7}
          />,
        );
      }
      row++;
    }
  } else if (variant === "floral") {
    let row = 0;
    for (let y = 30; y < 842; y += 62) {
      const off = row % 2 ? 32 : 0;
      for (let x = 30 + off; x < 595; x += 64) {
        for (let p = 0; p < 4; p++) {
          items.push(
            <Path
              key={`${x}-${y}-${p}`}
              d={petalPath(x, y, p * 90, 3.5, 10.5, 3.6)}
              fill="none"
              stroke={color}
              strokeWidth={0.65}
            />,
          );
        }
        items.push(<Circle key={`c${x}-${y}`} cx={x} cy={y} r={1.2} fill={color} />);
      }
      row++;
    }
  } else {
    for (let i = -16; i < 44; i++) {
      items.push(
        <Path key={`a${i}`} d={`M ${i * 28} 0 L ${i * 28 + 420} 842`} stroke={color} strokeWidth={0.35} fill="none" />,
        <Path key={`b${i}`} d={`M ${i * 28} 0 L ${i * 28 - 420} 842`} stroke={color} strokeWidth={0.35} fill="none" />,
      );
    }
  }
  return (
    <Svg
      style={{ position: "absolute", top: 0, left: 0, right: 0, bottom: 0 }}
      viewBox="0 0 595 842"
      opacity={opacity}
    >
      {items}
    </Svg>
  );
}

// ── lace border strip ────────────────────────────────────────────

/** Repeated scalloped lace strip — designed for bottom edges. */
export function LaceBorder({
  color,
  width = 567,
  height = 18,
  style,
}: {
  color: string;
  width?: number;
  height?: number;
  style?: Style;
}) {
  const items: React.ReactNode[] = [];
  const step = 20;
  const count = Math.floor(width / step);
  for (let i = 0; i < count; i++) {
    const x = i * step;
    items.push(
      <Path
        key={`a${i}`}
        d={`M ${x} 2 Q ${x + step / 2} ${height + 5} ${x + step} 2`}
        fill="none"
        stroke={color}
        strokeWidth={0.9}
      />,
      <Circle key={`d${i}`} cx={x + step / 2} cy={height - 5} r={1.2} fill={color} />,
      <Path
        key={`p${i}`}
        d={leafPath(x + step / 2, height - 8, 180, 4.5, 1.8)}
        fill={color}
      />,
    );
  }
  return (
    <Svg width={width} height={height} viewBox={`0 0 ${width} ${height}`} style={style}>
      <Path d={`M 0 2 L ${width} 2`} stroke={color} strokeWidth={1.1} />
      {items}
    </Svg>
  );
}

// ── hanging drops / lanterns ─────────────────────────────────────

/** Strings with ribbed lantern drops hanging from the top edge. */
export function HangingDrops({
  color,
  count = 3,
  spread = 54,
  style,
}: {
  color: string;
  count?: number;
  spread?: number;
  style?: Style;
}) {
  const items: React.ReactNode[] = [];
  for (let i = 0; i < count; i++) {
    const x = count === 1 ? 0 : -spread / 2 + (spread / (count - 1)) * i;
    const len = 16 + ((i * 7) % 3) * 8;
    // string
    items.push(
      <Path key={`s${i}`} d={`M ${x} 0 L ${x} ${len}`} stroke={color} strokeWidth={0.8} fill="none" />,
    );
    // lantern cap
    items.push(
      <Path key={`c${i}`} d={`M ${x - 2.6} ${len} L ${x + 2.6} ${len} L ${x + 1.6} ${len + 2} L ${x - 1.6} ${len + 2} Z`} fill={color} />,
    );
    // ribbed lantern body — plump oval with vertical ribs
    const top = len + 2;
    const h = 10;
    items.push(
      <Path
        key={`l${i}`}
        d={`M ${x} ${top} C ${x + 4.4} ${top + 1.5} ${x + 4.4} ${top + h - 1.5} ${x} ${top + h} C ${x - 4.4} ${top + h - 1.5} ${x - 4.4} ${top + 1.5} ${x} ${top} Z`}
        fill="none"
        stroke={color}
        strokeWidth={1}
      />,
      <Path
        key={`r${i}`}
        d={`M ${x} ${top + 0.4} C ${x + 1.8} ${top + 2.5} ${x + 1.8} ${top + h - 2.5} ${x} ${top + h - 0.4}`}
        fill="none"
        stroke={color}
        strokeWidth={0.5}
      />,
      <Path
        key={`r2${i}`}
        d={`M ${x} ${top + 0.4} C ${x - 1.8} ${top + 2.5} ${x - 1.8} ${top + h - 2.5} ${x} ${top + h - 0.4}`}
        fill="none"
        stroke={color}
        strokeWidth={0.5}
      />,
    );
    // tassel
    items.push(
      <Path key={`t${i}`} d={`M ${x} ${top + h} L ${x} ${top + h + 3.4}`} stroke={color} strokeWidth={0.8} fill="none" />,
      <Circle key={`e${i}`} cx={x} cy={top + h + 4.6} r={1.1} fill={color} />,
    );
  }
  const w = spread + 24;
  return (
    <Svg width={w} height={40} viewBox={`${-spread / 2 - 12} 0 ${w} 40`} style={style}>
      {items}
    </Svg>
  );
}
