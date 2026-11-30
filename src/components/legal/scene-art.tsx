import type { Location } from "@/lib/legal/locations";

/**
 * Multfilm uslubidagi sahna fonlari va personajlar (SVG, tashqi rasm va paketsiz).
 * Animatsiya CSS orqali: bulutlar, transport vositalari, gaplashayotgan personaj.
 */

export const SCENE_CSS = `
@keyframes sa-drift { from { transform: translateX(-120px) } to { transform: translateX(920px) } }
@keyframes sa-drive { from { transform: translateX(-260px) } to { transform: translateX(1000px) } }
@keyframes sa-fly { from { transform: translate(-260px, 40px) } to { transform: translate(1000px, -30px) } }
@keyframes sa-wave { from { transform: translateX(0) } to { transform: translateX(-40px) } }
@keyframes sa-bob { 0%,100% { transform: translateY(0) } 50% { transform: translateY(-3px) } }
@keyframes sa-hop { 0%,100% { transform: translateY(0) } 50% { transform: translateY(-8px) } }
@keyframes sa-talk { from { transform: scaleY(.25) } to { transform: scaleY(1.1) } }
@keyframes sa-arm { 0%,100% { transform: rotate(0deg) } 50% { transform: rotate(-28deg) } }
@keyframes sa-blink { 0%,92%,100% { transform: scaleY(1) } 96% { transform: scaleY(.1) } }
.sa-fb { transform-box: fill-box; transform-origin: center; }
.sa-idle { animation: sa-bob 3.2s ease-in-out infinite; }
.sa-talking { animation: sa-hop .55s ease-in-out infinite; }
.sa-talking .sa-mouth { animation: sa-talk .22s ease-in-out infinite alternate; }
.sa-talking .sa-arm { animation: sa-arm .55s ease-in-out infinite; transform-origin: 20px 100px; }
.sa-eye { animation: sa-blink 4s infinite; }
@media (prefers-reduced-motion: reduce) { .sa-idle, .sa-talking, .sa-talking .sa-mouth, .sa-talking .sa-arm, .sa-eye, .sa-anim { animation: none !important; } }
`;

const Cloud = ({ y, dur, delay, s = 1 }: { y: number; dur: number; delay: number; s?: number }) => (
  <g className="sa-anim" style={{ animation: `sa-drift ${dur}s linear ${delay}s infinite` }} opacity=".9">
    <g transform={`translate(0 ${y}) scale(${s})`} fill="#fff">
      <ellipse cx="0" cy="0" rx="46" ry="16" />
      <ellipse cx="-22" cy="-10" rx="22" ry="14" />
      <ellipse cx="14" cy="-14" rx="26" ry="16" />
    </g>
  </g>
);

const Sky = ({ top = "#6ec3f4", bottom = "#d6efff" }: { top?: string; bottom?: string }) => (
  <>
    <defs>
      <linearGradient id="sa-sky" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stopColor={top} />
        <stop offset="1" stopColor={bottom} />
      </linearGradient>
    </defs>
    <rect width="800" height="450" fill="url(#sa-sky)" />
    <circle cx="660" cy="80" r="34" fill="#ffe27a" />
    <circle cx="660" cy="80" r="50" fill="#ffe27a" opacity=".25" />
    <Cloud y={70} dur={60} delay={-10} />
    <Cloud y={130} dur={80} delay={-40} s={0.8} />
  </>
);

const Flag = ({ x, y }: { x: number; y: number }) => (
  <g transform={`translate(${x} ${y})`}>
    <rect x="0" y="0" width="4" height="150" fill="#7b8794" />
    <rect x="4" y="6" width="64" height="12" fill="#1e90d6" />
    <rect x="4" y="18" width="64" height="2" fill="#d33" />
    <rect x="4" y="20" width="64" height="12" fill="#fff" />
    <rect x="4" y="32" width="64" height="2" fill="#d33" />
    <rect x="4" y="34" width="64" height="12" fill="#2a9d4a" />
    <circle cx="18" cy="12" r="4" fill="#fff" />
  </g>
);

const Truck = ({ y, color = "#d9532f", dur = 22, delay = 0 }: { y: number; color?: string; dur?: number; delay?: number }) => (
  <g className="sa-anim" style={{ animation: `sa-drive ${dur}s linear ${delay}s infinite` }}>
    <g transform={`translate(0 ${y})`}>
      <rect x="0" y="-62" width="130" height="62" rx="4" fill="#f4f6f8" stroke="#aab4c0" />
      <rect x="130" y="-46" width="46" height="46" rx="5" fill={color} />
      <rect x="150" y="-38" width="22" height="18" rx="2" fill="#bfe6ff" />
      <rect x="0" y="-4" width="176" height="8" fill="#39424e" />
      <circle cx="30" cy="6" r="12" fill="#222" />
      <circle cx="58" cy="6" r="12" fill="#222" />
      <circle cx="150" cy="6" r="12" fill="#222" />
      <circle cx="30" cy="6" r="5" fill="#9aa5b1" />
      <circle cx="58" cy="6" r="5" fill="#9aa5b1" />
      <circle cx="150" cy="6" r="5" fill="#9aa5b1" />
    </g>
  </g>
);

function Border() {
  return (
    <>
      <Sky />
      <path d="M0 270 Q120 200 240 255 T520 240 T800 265 V330 H0Z" fill="#7fae6a" />
      <rect y="300" width="800" height="150" fill="#8fbd72" />
      <rect y="338" width="800" height="90" fill="#4b5059" />
      <g fill="#f4f1e8" opacity=".9">
        {Array.from({ length: 10 }).map((_, i) => (
          <rect key={i} x={i * 90 + 10} y="380" width="48" height="6" rx="2" />
        ))}
      </g>
      {/* panjara */}
      <g stroke="#6b7685" strokeWidth="3">
        <path d="M0 312 H430" />
        {Array.from({ length: 12 }).map((_, i) => (
          <path key={i} d={`M${i * 38 + 6} 296 V330`} />
        ))}
      </g>
      <Flag x={70} y={150} />
      {/* shlagbaum */}
      <rect x="520" y="258" width="10" height="84" fill="#555e6b" />
      <rect x="360" y="262" width="170" height="14" rx="3" fill="#fff" />
      {Array.from({ length: 6 }).map((_, i) => (
        <rect key={i} x={372 + i * 28} y="262" width="14" height="14" fill="#e23b3b" />
      ))}
      {/* budka */}
      <rect x="600" y="230" width="150" height="110" fill="#f1f3f6" stroke="#aab4c0" />
      <path d="M590 232 L675 190 L760 232Z" fill="#2c5aa0" />
      <rect x="620" y="256" width="52" height="40" fill="#bfe6ff" stroke="#6b7685" strokeWidth="2" />
      <rect x="696" y="268" width="36" height="72" fill="#8a97a8" />
      <Truck y={398} />
    </>
  );
}

function Airport() {
  return (
    <>
      <Sky top="#4fb0ee" bottom="#dff2ff" />
      <rect y="300" width="800" height="150" fill="#9aa3ad" />
      <rect y="300" width="800" height="14" fill="#7f8a96" />
      <g fill="#fff" opacity=".9">
        {Array.from({ length: 8 }).map((_, i) => (
          <rect key={i} x={i * 110 + 20} y="372" width="70" height="8" rx="2" />
        ))}
      </g>
      {/* terminal */}
      <rect x="380" y="200" width="380" height="100" fill="#e8eef5" />
      <rect x="380" y="200" width="380" height="14" fill="#2c5aa0" />
      {Array.from({ length: 10 }).map((_, i) => (
        <rect key={i} x={394 + i * 36} y="226" width="28" height="56" fill="#9fd4f2" stroke="#6b7685" />
      ))}
      {/* minora */}
      <rect x="110" y="160" width="26" height="140" fill="#dfe5ec" />
      <rect x="92" y="128" width="62" height="38" rx="6" fill="#8fd0f0" stroke="#4a6b86" strokeWidth="3" />
      <rect x="86" y="120" width="74" height="10" rx="3" fill="#2c5aa0" />
      {/* samolyot */}
      <g className="sa-anim" style={{ animation: "sa-fly 26s linear infinite" }}>
        <g transform="translate(0 120)">
          <ellipse cx="80" cy="0" rx="84" ry="16" fill="#fff" stroke="#c4ccd6" />
          <path d="M20 -8 L-6 -44 L18 -44 L46 -8Z" fill="#2c5aa0" />
          <path d="M70 6 L110 40 L90 40 L48 6Z" fill="#dfe5ec" stroke="#c4ccd6" />
          <path d="M70 -6 L108 -34 L90 -34 L50 -6Z" fill="#dfe5ec" stroke="#c4ccd6" />
          {Array.from({ length: 8 }).map((_, i) => (
            <circle key={i} cx={100 + i * 7} cy="-3" r="2.4" fill="#4a90c2" />
          ))}
        </g>
      </g>
      {/* yuk aravachasi */}
      <g transform="translate(220 340)">
        <rect width="90" height="26" rx="4" fill="#e9a23b" />
        <rect x="8" y="-22" width="30" height="22" fill="#d7dde5" stroke="#8a97a8" />
        <rect x="46" y="-18" width="30" height="18" fill="#d7dde5" stroke="#8a97a8" />
        <circle cx="18" cy="28" r="9" fill="#222" />
        <circle cx="72" cy="28" r="9" fill="#222" />
      </g>
    </>
  );
}

function Seaport() {
  return (
    <>
      <Sky top="#5bb8ef" bottom="#e2f3ff" />
      <rect y="250" width="800" height="120" fill="#2f86c4" />
      <g stroke="#7dc0ea" strokeWidth="3" fill="none" className="sa-anim" style={{ animation: "sa-wave 2.2s linear infinite alternate" }}>
        {Array.from({ length: 12 }).map((_, i) => (
          <path key={i} d={`M${i * 80 - 40} ${270 + (i % 3) * 28} q20 -10 40 0 t40 0`} />
        ))}
      </g>
      {/* kema */}
      <path d="M60 232 H470 L440 290 H90Z" fill="#7a2230" />
      <rect x="60" y="226" width="410" height="10" fill="#c9a44a" />
      {["#e74c3c", "#3b82f6", "#f4b400", "#2e9e5b", "#e74c3c", "#3b82f6", "#f4b400"].map((c, i) => (
        <g key={i}>
          <rect x={90 + i * 52} y="190" width="48" height="36" fill={c} stroke="#0003" />
          <rect x={102 + (i % 2) * 52} y="156" width="48" height="34" fill={["#2e9e5b", "#e74c3c", "#3b82f6"][i % 3]} stroke="#0003" />
        </g>
      ))}
      <rect x="400" y="150" width="50" height="76" fill="#f1f3f6" stroke="#aab4c0" />
      <rect x="410" y="162" width="30" height="16" fill="#9fd4f2" />
      {/* kran */}
      <g fill="#e6a017" stroke="#9a6b00" strokeWidth="2">
        <rect x="590" y="110" width="12" height="200" />
        <rect x="690" y="110" width="12" height="200" />
        <rect x="520" y="104" width="230" height="16" />
        <rect x="610" y="120" width="8" height="46" fill="#555" />
        <rect x="596" y="166" width="36" height="22" fill="#3b82f6" stroke="#0003" />
      </g>
      {/* iskala */}
      <rect y="360" width="800" height="90" fill="#8d96a1" />
      <rect y="356" width="800" height="10" fill="#6f7985" />
      {["#e74c3c", "#3b82f6", "#2e9e5b"].map((c, i) => (
        <rect key={i} x={20 + i * 58} y={318 - (i % 2) * 36} width="54" height={38 + (i % 2) * 36} fill={c} stroke="#0003" />
      ))}
    </>
  );
}

function Railway() {
  return (
    <>
      <Sky top="#74c2f0" bottom="#e3f4ff" />
      <path d="M0 260 Q160 190 320 250 T640 235 T800 255 V330 H0Z" fill="#6da568" />
      <rect y="300" width="800" height="150" fill="#9b8f80" />
      {/* poezd */}
      <g className="sa-anim" style={{ animation: "sa-drive 30s linear infinite" }}>
        <g transform="translate(0 232)">
          <rect x="0" y="0" width="150" height="62" rx="6" fill="#2c5aa0" />
          <rect x="14" y="10" width="40" height="26" fill="#bfe6ff" />
          <rect x="150" y="14" width="10" height="48" fill="#39424e" />
          {[0, 1, 2].map((i) => (
            <g key={i} transform={`translate(${170 + i * 150} 0)`}>
              <rect width="140" height="62" rx="4" fill={["#d9532f", "#e6a017", "#2e9e5b"][i]} />
              <rect x="8" y="16" width="124" height="6" fill="#0002" />
            </g>
          ))}
          {Array.from({ length: 12 }).map((_, i) => (
            <circle key={i} cx={20 + i * 42} cy="66" r="9" fill="#222" />
          ))}
        </g>
      </g>
      {/* izlar */}
      <rect y="316" width="800" height="5" fill="#5b636d" />
      <rect y="338" width="800" height="5" fill="#5b636d" />
      {Array.from({ length: 28 }).map((_, i) => (
        <rect key={i} x={i * 30 - 6} y="312" width="14" height="36" fill="#6a4a30" opacity=".7" />
      ))}
      {/* perron */}
      <rect y="372" width="800" height="78" fill="#b9bfc7" />
      <rect y="372" width="800" height="8" fill="#f4c20d" />
      <rect x="560" y="296" width="190" height="14" fill="#2c5aa0" />
      <rect x="570" y="310" width="8" height="62" fill="#555e6b" />
      <rect x="732" y="310" width="8" height="62" fill="#555e6b" />
    </>
  );
}

function Office() {
  return (
    <>
      <rect width="800" height="450" fill="#e7edf5" />
      <rect y="290" width="800" height="160" fill="#7a89a0" />
      {Array.from({ length: 9 }).map((_, i) => (
        <path key={i} d={`M${i * 100} 290 L${i * 100 - 60 + 100} 450`} stroke="#6b7a91" strokeWidth="2" />
      ))}
      <rect y="230" width="800" height="62" fill="#c5d1e2" />
      {/* deraza */}
      <rect x="40" y="50" width="190" height="150" rx="6" fill="#bfe6ff" stroke="#8a97a8" strokeWidth="6" />
      <path d="M135 50 V200 M40 125 H230" stroke="#8a97a8" strokeWidth="5" />
      <Cloud y={100} dur={40} delay={-8} s={0.4} />
      {/* gerb */}
      <circle cx="400" cy="108" r="52" fill="#f2c94c" stroke="#b8860b" strokeWidth="5" />
      <path d="M400 70 L436 84 V118 Q436 142 400 152 Q364 142 364 118 V84Z" fill="#2c5aa0" />
      <circle cx="400" cy="108" r="12" fill="#f2c94c" />
      <Flag x={560} y={50} />
      {/* plakat */}
      <rect x="670" y="80" width="90" height="120" fill="#fff" stroke="#8a97a8" strokeWidth="3" />
      <rect x="682" y="94" width="66" height="10" fill="#2c5aa0" />
      <rect x="682" y="114" width="66" height="6" fill="#c4ccd6" />
      <rect x="682" y="128" width="50" height="6" fill="#c4ccd6" />
      {/* peshtaxta */}
      <rect x="0" y="372" width="800" height="78" fill="#8a5a33" />
      <rect x="0" y="366" width="800" height="12" fill="#a8703f" />
      <rect x="90" y="318" width="90" height="52" rx="4" fill="#2f3a4a" />
      <rect x="98" y="324" width="74" height="38" fill="#7cc7f0" />
      <rect x="120" y="370" width="30" height="6" fill="#2f3a4a" />
    </>
  );
}

function Warehouse() {
  return (
    <>
      <rect width="800" height="450" fill="#cfd6df" />
      <rect y="0" width="800" height="40" fill="#8f99a6" />
      <g fill="#fff6b0">
        {[120, 400, 680].map((x) => (
          <g key={x}>
            <rect x={x - 3} y="40" width="6" height="30" fill="#6b7685" />
            <ellipse cx={x} cy="76" rx="34" ry="10" />
          </g>
        ))}
      </g>
      {/* darvoza */}
      <rect x="290" y="110" width="220" height="190" fill="#bfe6ff" />
      <path d="M290 300 V110 H510 V300" fill="none" stroke="#6b7685" strokeWidth="8" />
      <rect x="290" y="110" width="220" height="40" fill="#9aa5b1" />
      {Array.from({ length: 4 }).map((_, i) => (
        <rect key={i} x="290" y={110 + i * 10} width="220" height="3" fill="#7b8794" />
      ))}
      <path d="M0 300 Q200 250 330 300" fill="#8fbd72" opacity=".6" />
      {/* javonlar */}
      {[0, 640].map((x) => (
        <g key={x}>
          <rect x={x + 10} y="110" width="140" height="196" fill="#5d7aa5" />
          {[0, 1, 2].map((r) => (
            <g key={r}>
              <rect x={x + 10} y={150 + r * 52} width="140" height="6" fill="#e6a017" />
              <rect x={x + 22} y={116 + r * 52} width="38" height="32" fill="#c8924f" stroke="#0003" />
              <rect x={x + 70} y={122 + r * 52} width="30" height="26" fill="#d9a766" stroke="#0003" />
              <rect x={x + 108} y={118 + r * 52} width="34" height="30" fill="#b57e3f" stroke="#0003" />
            </g>
          ))}
        </g>
      ))}
      <rect y="306" width="800" height="144" fill="#9aa3ad" />
      <rect y="306" width="800" height="6" fill="#7f8a96" />
      {/* yuk taxtalari */}
      {[190, 540].map((x) => (
        <g key={x}>
          <rect x={x} y="392" width="110" height="12" fill="#a8703f" />
          <rect x={x + 8} y="352" width="46" height="40" fill="#c8924f" stroke="#0003" />
          <rect x={x + 58} y="360" width="40" height="32" fill="#d9a766" stroke="#0003" />
        </g>
      ))}
    </>
  );
}

function Road() {
  return (
    <>
      <Sky top="#6cc0f2" bottom="#e1f3ff" />
      <path d="M0 250 Q140 190 300 245 T620 235 T800 250 V310 H0Z" fill="#5f9a5a" />
      {[40, 120, 700, 760].map((x, i) => (
        <g key={i}>
          <rect x={x - 4} y="238" width="8" height="40" fill="#6a4a30" />
          <circle cx={x} cy="226" r="26" fill={i % 2 ? "#2e8b4a" : "#3aa05a"} />
        </g>
      ))}
      <rect y="300" width="800" height="150" fill="#4b5059" />
      <path d="M0 300 H800" stroke="#f4c20d" strokeWidth="6" />
      <g fill="#f4f1e8">
        {Array.from({ length: 8 }).map((_, i) => (
          <rect key={i} x={i * 110 + 10} y="372" width="60" height="7" rx="2" />
        ))}
      </g>
      {/* tentli post */}
      <rect x="470" y="178" width="12" height="126" fill="#6b7685" />
      <rect x="690" y="178" width="12" height="126" fill="#6b7685" />
      <rect x="450" y="160" width="270" height="26" rx="4" fill="#2c5aa0" />
      <rect x="450" y="186" width="270" height="6" fill="#1b3a6e" />
      {/* konuslar */}
      {[340, 400, 780].map((x) => (
        <g key={x}>
          <path d={`M${x} 360 L${x + 14} 328 L${x + 28} 360Z`} fill="#f26b21" />
          <rect x={x - 3} y="360" width="34" height="6" fill="#444" />
          <rect x={x + 5} y="344" width="18" height="5" fill="#fff" />
        </g>
      ))}
      {/* to'xtash belgisi */}
      <rect x="60" y="226" width="6" height="82" fill="#6b7685" />
      <path d="M44 216 L58 202 H76 L90 216 V232 L76 246 H58 L44 232Z" fill="#d33" stroke="#fff" strokeWidth="3" />
      <Truck y={410} color="#2c5aa0" dur={26} delay={-6} />
    </>
  );
}

export function Backdrop({ location }: { location: Location }) {
  const Art = { BORDER: Border, AIRPORT: Airport, SEAPORT: Seaport, RAILWAY: Railway, CUSTOMS_OFFICE: Office, WAREHOUSE: Warehouse, ROAD: Road }[location] ?? Office;
  return (
    <svg viewBox="0 0 800 450" preserveAspectRatio="xMidYMid slice" className="absolute inset-0 size-full" aria-hidden>
      <Art />
    </svg>
  );
}

// ───────────── Personajlar ─────────────

const SKIN = ["#f5cfa0", "#e8b98a", "#d9a06b", "#c68642"];
const HAIR = ["#2b1d12", "#3a2a1a", "#1a1a1a", "#5a3a22"];

type Kind = "NARRATOR" | "OFFICER" | "PARTICIPANT" | "OTHER";

export function Character({
  kind,
  gender,
  index,
  speaking,
  flip,
}: {
  kind: Kind;
  gender: "M" | "F";
  index: number;
  speaking: boolean;
  flip?: boolean;
}) {
  const skin = SKIN[index % SKIN.length];
  const hair = HAIR[(index + 1) % HAIR.length];
  const suit = { OFFICER: "#2d5a43", PARTICIPANT: "#3b6ea5", OTHER: "#a8572a", NARRATOR: "#555" }[kind];
  const pants = kind === "OFFICER" ? "#243b30" : "#2b3445";
  const female = gender === "F";

  return (
    <svg viewBox="0 0 120 240" className="h-full w-auto overflow-visible" aria-hidden style={flip ? { transform: "scaleX(-1)" } : undefined}>
      <ellipse cx="60" cy="232" rx="38" ry="6" fill="#0003" />
      <g className={speaking ? "sa-talking" : "sa-idle"}>
        {/* oyoqlar */}
        {female && kind !== "OFFICER" ? (
          <path d="M34 150 H86 L96 214 H24Z" fill={pants} />
        ) : (
          <>
            <rect x="34" y="150" width="24" height="70" rx="6" fill={pants} />
            <rect x="62" y="150" width="24" height="70" rx="6" fill={pants} />
          </>
        )}
        <ellipse cx="46" cy="222" rx="16" ry="7" fill="#1b1b1b" />
        <ellipse cx="74" cy="222" rx="16" ry="7" fill="#1b1b1b" />
        {/* tana */}
        <rect x="28" y="88" width="64" height="76" rx="14" fill={suit} />
        {kind === "OFFICER" && (
          <>
            <rect x="56" y="88" width="8" height="76" fill="#1f4331" />
            {[104, 122, 140].map((y) => (
              <circle key={y} cx="60" cy={y} r="2.6" fill="#f2c94c" />
            ))}
            <rect x="34" y="98" width="14" height="8" rx="2" fill="#f2c94c" />
            <rect x="72" y="98" width="14" height="8" rx="2" fill="#f2c94c" />
          </>
        )}
        {kind === "PARTICIPANT" && (
          <>
            <path d="M50 88 L60 118 L70 88Z" fill="#fff" />
            <path d="M58 98 H62 L64 126 L60 132 L56 126Z" fill="#c0392b" />
          </>
        )}
        {kind === "OTHER" && <rect x="40" y="96" width="40" height="30" rx="6" fill="#ffffff22" />}
        {/* orqa qo'l */}
        <rect x="14" y="94" width="18" height="58" rx="9" fill={suit} />
        <circle cx="23" cy="156" r="8" fill={skin} />
        {/* gapiruvchi qo'l */}
        <g className="sa-arm">
          <rect x="88" y="94" width="18" height="58" rx="9" fill={suit} />
          <circle cx="97" cy="156" r="8" fill={skin} />
        </g>
        {kind === "PARTICIPANT" && <rect x="86" y="160" width="34" height="24" rx="4" fill="#6a4a30" stroke="#3b2a1a" strokeWidth="2" />}
        {/* bo'yin va bosh */}
        <rect x="52" y="76" width="16" height="16" fill={skin} />
        {female && <path d="M28 60 Q28 24 60 24 Q92 24 92 60 V104 Q80 110 78 84 H42 Q40 110 28 104Z" fill={hair} />}
        <circle cx="60" cy="58" r="30" fill={skin} />
        {!female && <path d="M30 54 Q30 26 60 26 Q90 26 90 54 Q76 40 60 42 Q42 40 30 54Z" fill={hair} />}
        {female && <path d="M30 54 Q34 28 60 28 Q86 28 90 54 Q76 40 60 42 Q44 40 30 54Z" fill={hair} />}
        <ellipse cx="48" cy="58" rx="4" ry="5" fill="#fff" />
        <ellipse cx="72" cy="58" rx="4" ry="5" fill="#fff" />
        <g className="sa-eye sa-fb">
          <circle cx="49" cy="59" r="2.6" fill="#222" />
          <circle cx="73" cy="59" r="2.6" fill="#222" />
        </g>
        <path d="M42 49 Q48 45 54 49 M66 49 Q72 45 78 49" stroke={hair} strokeWidth="2.6" fill="none" strokeLinecap="round" />
        <ellipse cx="38" cy="68" rx="5" ry="3" fill="#ff8a8a" opacity=".35" />
        <ellipse cx="82" cy="68" rx="5" ry="3" fill="#ff8a8a" opacity=".35" />
        {speaking ? (
          <ellipse className="sa-mouth sa-fb" cx="60" cy="74" rx="9" ry="5.5" fill="#8b2b2b" />
        ) : (
          <path d="M50 72 Q60 80 70 72" stroke="#8b2b2b" strokeWidth="3" fill="none" strokeLinecap="round" />
        )}
        {/* bosh kiyimi */}
        {kind === "OFFICER" && (
          <>
            <path d="M28 40 Q60 8 92 40 L92 46 H28Z" fill="#1f4331" />
            <rect x="26" y="42" width="68" height="8" rx="3" fill="#183626" />
            <rect x="26" y="46" width="42" height="7" rx="3" fill="#0f241a" />
            <circle cx="60" cy="30" r="6" fill="#f2c94c" />
          </>
        )}
      </g>
    </svg>
  );
}
