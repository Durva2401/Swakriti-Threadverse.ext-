import { useId } from "react";
import type { Art } from "@/lib/types";
import { cn } from "@/lib/utils";

/**
 * Editorial still-life illustrations used for seed products until makers
 * upload real photography to Supabase Storage. Each is drawn as an object in a
 * lime-washed niche, so the catalogue reads as one consistent photo set.
 */
export function CraftArt({
  art,
  imageUrl,
  label,
  className,
  framed = true,
}: {
  art: Art;
  imageUrl?: string;
  label: string;
  className?: string;
  framed?: boolean;
}) {
  const raw = useId();
  const id = raw.replace(/:/g, "");
  if (imageUrl) {
    // eslint-disable-next-line @next/next/no-img-element
    return <img src={imageUrl} alt={label} className={cn("h-full w-full object-cover", className)} loading="lazy" />;
  }
  const { base, accent, bg } = art;
  return (
    <svg
      viewBox="0 0 400 500"
      role="img"
      aria-label={label}
      className={cn("h-full w-full", className)}
      preserveAspectRatio="xMidYMid slice"
    >
      <defs>
        <linearGradient id={`light-${id}`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#fff" stopOpacity="0.55" />
          <stop offset="0.55" stopColor="#fff" stopOpacity="0" />
        </linearGradient>
        <linearGradient id={`shade-${id}`} x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" stopColor="#000" stopOpacity="0" />
          <stop offset="1" stopColor="#000" stopOpacity="0.22" />
        </linearGradient>
        <radialGradient id={`floor-${id}`} cx="0.5" cy="0.5" r="0.5">
          <stop offset="0" stopColor="#000" stopOpacity="0.22" />
          <stop offset="1" stopColor="#000" stopOpacity="0" />
        </radialGradient>
        <pattern id={`grain-${id}`} width="6" height="6" patternUnits="userSpaceOnUse">
          <circle cx="1" cy="1" r="0.6" fill="#000" opacity="0.05" />
        </pattern>
        <pattern id={`dots-${id}`} width="14" height="14" patternUnits="userSpaceOnUse">
          <circle cx="7" cy="7" r="2.2" fill={accent} />
        </pattern>
        <pattern id={`zig-${id}`} width="28" height="18" patternUnits="userSpaceOnUse">
          <path d="M0 14 L7 4 L14 14 L21 4 L28 14" fill="none" stroke={accent} strokeWidth="2.4" />
        </pattern>
        <pattern id={`lattice-${id}`} width="22" height="22" patternUnits="userSpaceOnUse">
          <path d="M0 11 L11 0 L22 11 L11 22 Z" fill="none" stroke={accent} strokeWidth="1.6" />
        </pattern>
      </defs>

      {/* Lime-washed backdrop and arched niche */}
      <rect width="400" height="500" fill={bg} />
      <rect width="400" height="500" fill={`url(#grain-${id})`} />
      {framed && (
        <>
          <path d="M60 470 L60 170 C60 85 125 40 200 40 C275 40 340 85 340 170 L340 470 Z" fill="#fff" opacity="0.32" />
          <path
            d="M60 470 L60 170 C60 85 125 40 200 40 C275 40 340 85 340 170 L340 470"
            fill="none"
            stroke={base}
            strokeOpacity="0.12"
            strokeWidth="1.5"
          />
        </>
      )}
      <rect y="430" width="400" height="70" fill="#000" opacity="0.035" />
      <line x1="0" y1="430" x2="400" y2="430" stroke="#000" strokeOpacity="0.08" />
      <ellipse cx="200" cy="428" rx="120" ry="14" fill={`url(#floor-${id})`} />

      <Object kind={art.kind} base={base} accent={accent} id={id} />
    </svg>
  );
}

function Object({ kind, base, accent, id }: { kind: Art["kind"]; base: string; accent: string; id: string }) {
  const light = `url(#light-${id})`;
  const shade = `url(#shade-${id})`;
  switch (kind) {
    case "vase": {
      const body =
        "M176 140 L224 140 L221 170 C221 196 290 228 290 318 C290 386 252 426 200 426 C148 426 110 386 110 318 C110 228 179 196 179 170 Z";
      return (
        <g>
          <path d={body} fill={base} />
          <path d={body} fill={shade} />
          <ellipse cx="200" cy="140" rx="24" ry="6" fill={accent} opacity="0.9" />
          <path d="M140 300 C170 270 230 270 260 300" fill="none" stroke={accent} strokeWidth="3" opacity="0.9" />
          <path d="M126 340 C170 310 230 310 274 340" fill="none" stroke={accent} strokeWidth="2" opacity="0.7" />
          {[150, 180, 210, 240].map((x, i) => (
            <g key={x} transform={`translate(${x + (i % 2) * 6} ${360 + (i % 2) * 12})`}>
              <circle r="7" fill={accent} opacity="0.95" />
              <circle r="3" fill={base} />
            </g>
          ))}
          <path d="M200 205 C185 230 185 255 200 270 C215 255 215 230 200 205" fill={accent} opacity="0.85" />
          <path d={body} fill={light} />
        </g>
      );
    }
    case "bowl":
      return (
        <g>
          <path d="M92 330 L308 330 C304 392 262 426 200 426 C138 426 96 392 92 330 Z" fill={base} />
          <path d="M92 330 L308 330 C304 392 262 426 200 426 C138 426 96 392 92 330 Z" fill={shade} />
          <rect x="110" y="352" width="180" height="16" fill={`url(#dots-${id})`} opacity="0.9" />
          <ellipse cx="200" cy="330" rx="108" ry="20" fill={base} />
          <ellipse cx="200" cy="332" rx="96" ry="14" fill="#000" opacity="0.25" />
          <ellipse cx="200" cy="330" rx="108" ry="20" fill="none" stroke={accent} strokeWidth="2" opacity="0.6" />
          <path d="M150 300 C160 270 195 262 205 282 C215 255 250 262 252 300" fill={base} opacity="0.55" />
          <path d="M92 330 L308 330 C304 392 262 426 200 426 C138 426 96 392 92 330 Z" fill={light} />
        </g>
      );
    case "mug":
      return (
        <g>
          <path d="M262 312 C312 312 312 382 262 382" fill="none" stroke={base} strokeWidth="16" strokeLinecap="round" />
          <rect x="138" y="282" width="128" height="144" rx="16" fill={base} />
          <rect x="138" y="282" width="128" height="144" rx="16" fill={shade} />
          <rect x="138" y="378" width="128" height="22" fill={accent} opacity="0.35" />
          <ellipse cx="202" cy="284" rx="64" ry="10" fill={accent} opacity="0.9" />
          <ellipse cx="202" cy="286" rx="56" ry="7" fill="#7a4b2a" opacity="0.85" />
          <path d="M185 250 C175 230 195 222 185 200 M215 250 C205 230 225 222 215 200" fill="none" stroke={base} strokeOpacity="0.3" strokeWidth="3" strokeLinecap="round" />
          <rect x="138" y="282" width="128" height="144" rx="16" fill={light} />
        </g>
      );
    case "plate":
      return (
        <g>
          <circle cx="200" cy="290" r="138" fill={base} />
          <circle cx="200" cy="290" r="138" fill={shade} />
          <circle cx="200" cy="290" r="118" fill="none" stroke={accent} strokeWidth="3" />
          <circle cx="200" cy="290" r="104" fill="none" stroke={accent} strokeWidth="1.5" strokeDasharray="2 7" />
          {Array.from({ length: 12 }).map((_, i) => (
            <path
              key={i}
              d="M200 290 C190 255 194 228 200 212 C206 228 210 255 200 290"
              fill={accent}
              opacity="0.92"
              transform={`rotate(${i * 30} 200 290)`}
            />
          ))}
          <circle cx="200" cy="290" r="14" fill={base} stroke={accent} strokeWidth="3" />
          <circle cx="200" cy="290" r="138" fill={light} />
        </g>
      );
    case "textile":
      return (
        <g>
          {[0, 1, 2].map((i) => (
            <g key={i} transform={`translate(0 ${-i * 46})`}>
              <rect x="96" y="372" width="208" height="50" rx="8" fill={i === 1 ? accent : base} />
              <rect x="96" y="384" width="208" height="16" fill={`url(#zig-${id})`} opacity={i === 1 ? 0 : 0.9} />
              {i === 1 && <rect x="96" y="384" width="208" height="16" fill={base} opacity="0.25" />}
              <rect x="96" y="372" width="208" height="50" rx="8" fill={shade} />
            </g>
          ))}
          <path d="M150 280 C140 230 160 190 200 180 C240 190 262 232 250 280 Z" fill={base} />
          <path d="M150 280 C140 230 160 190 200 180 C240 190 262 232 250 280 Z" fill={`url(#zig-${id})`} opacity="0.7" />
          {Array.from({ length: 13 }).map((_, i) => (
            <line key={i} x1={154 + i * 7.5} y1="280" x2={153 + i * 7.5} y2="294" stroke={base} strokeWidth="2" />
          ))}
        </g>
      );
    case "stole":
      return (
        <g>
          <line x1="96" y1="128" x2="304" y2="128" stroke="#6b4a2b" strokeWidth="7" strokeLinecap="round" />
          <path
            d="M128 128 L272 128 C280 210 262 300 286 404 L114 404 C138 300 120 210 128 128 Z"
            fill={base}
            stroke="#000"
            strokeOpacity="0.06"
          />
          {[170, 200, 230].map((x) => (
            <path key={x} d={`M${x} 132 C${x + 6} 220 ${x - 8} 300 ${x + 4} 400`} fill="none" stroke="#000" strokeOpacity="0.06" strokeWidth="6" />
          ))}
          {Array.from({ length: 9 }).map((_, r) =>
            Array.from({ length: 5 }).map((_, c) => (
              <g key={`${r}-${c}`} transform={`translate(${148 + c * 26 + (r % 2) * 13} ${160 + r * 26})`}>
                <path d="M0 -6 L5 0 L0 6 L-5 0 Z" fill={accent} opacity="0.8" />
              </g>
            )),
          )}
          <rect x="114" y="374" width="172" height="10" fill={accent} opacity="0.7" />
          {Array.from({ length: 22 }).map((_, i) => (
            <line key={i} x1={118 + i * 7.7} y1="404" x2={117 + i * 7.7} y2="424" stroke={base} strokeWidth="2" />
          ))}
          <path d="M128 128 L272 128 C280 210 262 300 286 404 L114 404 C138 300 120 210 128 128 Z" fill={light} />
        </g>
      );
    case "earrings":
      return (
        <g>
          {[145, 255].map((x) => (
            <g key={x}>
              <path d={`M${x} 140 C${x - 18} 140 ${x - 18} 168 ${x} 172`} fill="none" stroke={base} strokeWidth="3" />
              <circle cx={x} cy="190" r="22" fill={base} />
              <circle cx={x} cy="190" r="12" fill={accent} />
              <circle cx={x} cy="190" r="5" fill="#fff" opacity="0.7" />
              <path d={`M${x - 46} 300 C${x - 46} 240 ${x - 26} 222 ${x} 222 C${x + 26} 222 ${x + 46} 240 ${x + 46} 300 Z`} fill={base} />
              <path d={`M${x - 46} 300 C${x - 46} 240 ${x - 26} 222 ${x} 222 C${x + 26} 222 ${x + 46} 240 ${x + 46} 300 Z`} fill={shade} />
              <path d={`M${x - 38} 280 L${x + 38} 280`} stroke={accent} strokeWidth="5" />
              {[-30, -15, 0, 15, 30].map((dx) => (
                <circle key={dx} cx={x + dx} cy="258" r="4.5" fill={accent} />
              ))}
              {[-40, -26, -13, 0, 13, 26, 40].map((dx) => (
                <g key={dx}>
                  <line x1={x + dx} y1="300" x2={x + dx} y2="322" stroke={base} strokeWidth="1.5" />
                  <circle cx={x + dx} cy="328" r="6" fill="#f4efe6" stroke="#d8cfbf" />
                </g>
              ))}
              <path d={`M${x - 46} 300 C${x - 46} 240 ${x - 26} 222 ${x} 222 C${x + 26} 222 ${x + 46} 240 ${x + 46} 300 Z`} fill={light} />
            </g>
          ))}
        </g>
      );
    case "necklace":
      return (
        <g>
          <path d="M110 140 C110 300 160 340 200 340 C240 340 290 300 290 140" fill="none" stroke={base} strokeWidth="4" />
          {Array.from({ length: 15 }).map((_, i) => {
            const t = (i + 1) / 16;
            const x = 110 + 180 * t;
            const y = 140 + 200 * Math.sin(Math.PI * t) * 0.98;
            return <circle key={i} cx={x} cy={y} r="9" fill={base} stroke={accent} strokeWidth="2" />;
          })}
          <path d="M200 340 L232 372 L200 420 L168 372 Z" fill={base} stroke={accent} strokeWidth="3" />
          <circle cx="200" cy="376" r="12" fill={accent} />
          <path d="M200 340 L232 372 L200 420 L168 372 Z" fill={light} />
        </g>
      );
    case "bangles":
      return (
        <g>
          {[0, 1, 2, 3].map((i) => (
            <g key={i}>
              <ellipse cx={200 + (i - 1.5) * 8} cy={400 - i * 34} rx="96" ry="30" fill="none" stroke={i % 2 ? accent : base} strokeWidth="18" />
              <ellipse cx={200 + (i - 1.5) * 8} cy={400 - i * 34} rx="96" ry="30" fill="none" stroke="#fff" strokeOpacity="0.25" strokeWidth="3" strokeDasharray="10 8" />
            </g>
          ))}
        </g>
      );
    case "box":
      return (
        <g>
          <path d="M100 290 L300 290 L300 420 L100 420 Z" fill={base} />
          <path d="M100 290 L300 290 L300 420 L100 420 Z" fill={shade} />
          <path d="M100 290 L140 240 L340 240 L300 290 Z" fill={base} />
          <path d="M100 290 L140 240 L340 240 L300 290 Z" fill="#fff" opacity="0.12" />
          <path d="M300 290 L340 240 L340 370 L300 420 Z" fill="#000" opacity="0.28" />
          <circle cx="200" cy="355" r="42" fill="none" stroke={accent} strokeWidth="3" />
          {Array.from({ length: 8 }).map((_, i) => (
            <ellipse key={i} cx="200" cy="333" rx="8" ry="20" fill={accent} opacity="0.85" transform={`rotate(${i * 45} 200 355)`} />
          ))}
          <circle cx="200" cy="355" r="8" fill={base} stroke={accent} strokeWidth="2" />
          <path d="M120 300 L280 300 M120 410 L280 410" stroke={accent} strokeWidth="1.5" opacity="0.7" />
          <rect x="192" y="286" width="16" height="12" rx="2" fill="#c6a46a" />
        </g>
      );
    case "tray":
      return (
        <g>
          <path d="M70 410 L110 320 L290 320 L330 410 Z" fill={base} />
          <path d="M70 410 L110 320 L290 320 L330 410 Z" fill={`url(#lattice-${id})`} opacity="0.9" />
          <path d="M98 398 L126 336 L274 336 L302 398 Z" fill={base} />
          <path d="M98 398 L126 336 L274 336 L302 398 Z" fill="#fff" opacity="0.08" />
          <path d="M70 410 L330 410 L330 424 L70 424 Z" fill="#000" opacity="0.3" />
          <circle cx="170" cy="360" r="20" fill="#f1ece2" />
          <circle cx="170" cy="360" r="14" fill="#9c5b2e" />
          <circle cx="232" cy="366" r="20" fill="#f1ece2" />
          <circle cx="232" cy="366" r="14" fill="#9c5b2e" />
        </g>
      );
    case "elephant":
      return (
        <g>
          <ellipse cx="190" cy="320" rx="96" ry="70" fill={base} />
          {[118, 150, 214, 246].map((x) => (
            <rect key={x} x={x} y="350" width="26" height="72" rx="8" fill={base} />
          ))}
          <circle cx="282" cy="292" r="46" fill={base} />
          <path d="M310 318 C330 360 318 400 300 412 C292 418 284 410 290 402 C300 386 304 360 290 334 Z" fill={base} />
          <path d="M258 262 C226 250 220 300 236 330 C246 344 268 330 270 312 Z" fill={base} stroke={accent} strokeWidth="2" />
          <path d="M310 320 C318 330 326 334 336 332" stroke="#f1ece2" strokeWidth="5" strokeLinecap="round" />
          <circle cx="292" cy="284" r="4" fill={accent} />
          <path d="M96 300 C84 320 86 336 92 344" fill="none" stroke={base} strokeWidth="5" strokeLinecap="round" />
          {Array.from({ length: 7 }).map((_, i) => (
            <path key={i} d={`M${120 + i * 20} 270 C${126 + i * 20} 300 ${114 + i * 20} 330 ${122 + i * 20} 360`} fill="none" stroke={accent} strokeWidth="2" opacity="0.6" />
          ))}
          <path d="M150 300 C170 286 210 286 230 300" fill="none" stroke={accent} strokeWidth="3" />
          {[160, 180, 200, 220].map((x) => (
            <circle key={x} cx={x} cy="312" r="4" fill={accent} />
          ))}
          <ellipse cx="190" cy="320" rx="96" ry="70" fill={light} />
        </g>
      );
    case "diya":
      return (
        <g>
          {[130, 270].map((x, k) => (
            <g key={x} transform={`translate(${x} ${k ? 410 : 400}) scale(${k ? 0.85 : 1})`}>
              <path d="M-70 -30 C-70 10 -40 24 0 24 C40 24 70 10 70 -30 L84 -44 C60 -36 -60 -36 -70 -30 Z" fill={base} />
              <path d="M-70 -30 C-70 10 -40 24 0 24 C40 24 70 10 70 -30 Z" fill={shade} />
              <ellipse cx="0" cy="-30" rx="70" ry="12" fill="#000" opacity="0.2" />
              <path d="M-56 -8 C-20 4 20 4 56 -8" fill="none" stroke={accent} strokeWidth="2" />
              {[-40, -20, 0, 20, 40].map((dx) => (
                <circle key={dx} cx={dx} cy={-1 + Math.abs(dx) / 8} r="3" fill={accent} />
              ))}
              <path d="M70 -46 C62 -70 72 -86 80 -96 C88 -82 96 -66 86 -46 Z" fill="#f2a33a" />
              <path d="M74 -48 C70 -62 76 -72 80 -78 C84 -70 88 -60 82 -48 Z" fill="#fde7a3" />
              <path d="M-70 -30 C-70 10 -40 24 0 24 C40 24 70 10 70 -30 Z" fill={light} />
            </g>
          ))}
        </g>
      );
    case "bell":
      return (
        <g>
          {Array.from({ length: 8 }).map((_, i) => (
            <ellipse key={i} cx="200" cy={60 + i * 16} rx="5" ry="8" fill="none" stroke={base} strokeWidth="3" />
          ))}
          <path d="M200 190 C150 190 140 240 138 300 C136 340 120 360 104 372 L296 372 C280 360 264 340 262 300 C260 240 250 190 200 190 Z" fill={base} />
          <path d="M200 190 C150 190 140 240 138 300 C136 340 120 360 104 372 L296 372 C280 360 264 340 262 300 C260 240 250 190 200 190 Z" fill={shade} />
          <rect x="102" y="368" width="196" height="14" rx="7" fill={base} />
          <path d="M146 300 L254 300 M140 330 L260 330" stroke={accent} strokeWidth="2.5" />
          <path d="M184 250 C184 230 216 230 216 250 C216 268 200 276 200 276 C200 276 184 268 184 250 Z" fill={accent} opacity="0.8" />
          <circle cx="200" cy="398" r="14" fill={base} />
          <path d="M200 190 C150 190 140 240 138 300 C136 340 120 360 104 372 L296 372 C280 360 264 340 262 300 C260 240 250 190 200 190 Z" fill={light} />
        </g>
      );
    case "candle":
      return (
        <g>
          <path d="M126 300 L274 300 L256 424 L144 424 Z" fill={base} />
          <path d="M126 300 L274 300 L256 424 L144 424 Z" fill={shade} />
          <rect x="118" y="290" width="164" height="22" rx="4" fill={base} />
          <rect x="118" y="290" width="164" height="22" rx="4" fill="#fff" opacity="0.12" />
          <ellipse cx="200" cy="292" rx="76" ry="8" fill={accent} />
          <path d="M150 350 C175 340 225 340 250 350 M156 380 C178 372 222 372 244 380" fill="none" stroke={accent} strokeOpacity="0.5" strokeWidth="2" />
          <line x1="200" y1="292" x2="200" y2="270" stroke="#2b2b2b" strokeWidth="2" />
          <path d="M200 270 C190 250 196 230 200 214 C206 232 212 250 200 270 Z" fill="#f2a33a" />
          <path d="M200 266 C196 254 198 244 200 236 C203 246 205 256 200 266 Z" fill="#fde7a3" />
          <circle cx="200" cy="240" r="40" fill="#f9d77e" opacity="0.15" />
        </g>
      );
    case "soap":
      return (
        <g>
          {[0, 1, 2].map((i) => (
            <g key={i} transform={`translate(${i === 1 ? 10 : 0} ${-i * 52})`}>
              <rect x="112" y="370" width="176" height="52" rx="16" fill={i === 1 ? "#e9dcc3" : base} />
              <rect x="112" y="370" width="176" height="52" rx="16" fill={shade} />
              {i !== 1 && <rect x="112" y="380" width="176" height="32" fill={`url(#grain-${id})`} />}
              {i === 2 && (
                <>
                  <rect x="176" y="370" width="48" height="52" fill="#f3ead8" />
                  <circle cx="200" cy="396" r="12" fill="none" stroke={base} strokeWidth="2" />
                </>
              )}
            </g>
          ))}
          <path d="M290 410 C300 380 320 370 336 372 C330 392 316 406 290 410 Z" fill="#6f8f5f" />
          <path d="M296 404 C306 392 318 384 330 378" stroke="#4d6b40" strokeWidth="1.5" fill="none" />
          <path d="M84 418 C88 396 104 384 120 384 C118 402 104 414 84 418 Z" fill="#6f8f5f" />
        </g>
      );
    case "cushion":
      return (
        <g transform="rotate(-6 200 330)">
          <path d="M100 230 C150 220 250 220 300 230 C312 280 312 380 300 430 C250 440 150 440 100 430 C88 380 88 280 100 230 Z" fill={base} />
          <path d="M100 230 C150 220 250 220 300 230 C312 280 312 380 300 430 C250 440 150 440 100 430 C88 380 88 280 100 230 Z" fill={shade} />
          <path d="M120 250 L280 250 L280 410 L120 410 Z" fill="none" stroke={accent} strokeWidth="2" strokeDasharray="5 4" />
          {Array.from({ length: 4 }).map((_, r) =>
            Array.from({ length: 4 }).map((_, c) => (
              <g key={`${r}${c}`} transform={`translate(${140 + c * 40} ${270 + r * 40})`}>
                <circle r="11" fill="none" stroke={accent} strokeWidth="2.5" />
                <circle r="6" fill="#e8eef0" />
                <circle r="6" fill="#fff" opacity="0.4" />
              </g>
            )),
          )}
          <path d="M100 230 C150 220 250 220 300 230 C312 280 312 380 300 430 C250 440 150 440 100 430 C88 380 88 280 100 230 Z" fill={light} />
        </g>
      );
    case "lamp":
      return (
        <g>
          <line x1="200" y1="0" x2="200" y2="170" stroke="#3a3a3a" strokeWidth="2" />
          <path d="M200 170 C150 170 108 230 100 330 L300 330 C292 230 250 170 200 170 Z" fill={base} />
          <path d="M200 170 C150 170 108 230 100 330 L300 330 C292 230 250 170 200 170 Z" fill={`url(#lattice-${id})`} opacity="0.85" />
          <path d="M200 170 C150 170 108 230 100 330 L300 330 C292 230 250 170 200 170 Z" fill={shade} />
          <rect x="96" y="326" width="208" height="8" rx="4" fill="#a07a4a" />
          {Array.from({ length: 26 }).map((_, i) => (
            <line key={i} x1={102 + i * 7.7} y1="334" x2={102 + i * 7.7} y2={360 + (i % 3) * 6} stroke={base} strokeWidth="2.5" />
          ))}
          <ellipse cx="200" cy="350" rx="50" ry="14" fill="#fde7a3" opacity="0.6" />
          <ellipse cx="200" cy="420" rx="140" ry="30" fill="#fde7a3" opacity="0.25" />
        </g>
      );
    case "painting":
      return (
        <g>
          <rect x="82" y="96" width="236" height="300" fill="#4a3324" />
          <rect x="94" y="108" width="212" height="276" fill="#f6efe2" />
          <rect x="94" y="108" width="212" height="276" fill={accent} opacity="0.08" />
          <path d="M194 380 C192 330 186 300 170 270 M206 380 C208 330 214 300 232 270 M200 380 L200 230" stroke={base} strokeWidth="9" fill="none" strokeLinecap="round" />
          {[
            [200, 190, 54],
            [146, 230, 38],
            [254, 230, 38],
            [160, 160, 30],
            [240, 160, 30],
          ].map(([cx, cy, r], i) => (
            <g key={i}>
              <circle cx={cx} cy={cy} r={r} fill={i % 2 ? accent : base} />
              <circle cx={cx} cy={cy} r={r} fill={`url(#dots-${id})`} opacity="0.55" />
              <circle cx={cx} cy={cy} r={r - 6} fill="none" stroke="#f6efe2" strokeWidth="1.5" strokeDasharray="3 4" />
            </g>
          ))}
          <path d="M120 360 C130 340 150 336 162 346 C170 334 186 336 188 350 L188 362 L120 362 Z" fill={accent} />
          <circle cx="178" cy="344" r="2.5" fill="#f6efe2" />
          <path d="M240 350 C252 334 274 334 282 350 L282 362 L240 362 Z" fill={base} />
          <rect x="82" y="96" width="236" height="300" fill="none" stroke="#000" strokeOpacity="0.2" />
        </g>
      );
    case "basket":
    default:
      return (
        <g>
          <path d="M110 300 L290 300 L270 424 L130 424 Z" fill={base} />
          <path d="M110 300 L290 300 L270 424 L130 424 Z" fill={`url(#lattice-${id})`} />
          <path d="M130 300 C130 220 270 220 270 300" fill="none" stroke={base} strokeWidth="10" />
        </g>
      );
  }
}
