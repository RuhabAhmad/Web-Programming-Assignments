import { useState, useEffect, useRef, useCallback } from "react";

// ─────────────────────────────────────────────
// CONSTANTS
// ─────────────────────────────────────────────
const MAX_BALLS = 12;
const MAX_WICKETS = 2;
const SLIDER_SPEED = 0.42; // normalized units/second

const PROBS = {
  aggressive: [
    { label: "W",  full: "Wicket", val: "W", prob: 0.40, color: "#c0392b" },
    { label: "0",  full: "0 Runs", val: 0,   prob: 0.10, color: "#4a5568" },
    { label: "1",  full: "1 Run",  val: 1,   prob: 0.10, color: "#b7791f" },
    { label: "2",  full: "2 Runs", val: 2,   prob: 0.10, color: "#2b6cb0" },
    { label: "3",  full: "3 Runs", val: 3,   prob: 0.05, color: "#6b46c1" },
    { label: "4",  full: "4 Runs", val: 4,   prob: 0.10, color: "#276749" },
    { label: "6",  full: "6 Runs", val: 6,   prob: 0.15, color: "#c05621" },
  ],
  defensive: [
    { label: "W",  full: "Wicket", val: "W", prob: 0.15, color: "#c0392b" },
    { label: "0",  full: "0 Runs", val: 0,   prob: 0.25, color: "#4a5568" },
    { label: "1",  full: "1 Run",  val: 1,   prob: 0.30, color: "#b7791f" },
    { label: "2",  full: "2 Runs", val: 2,   prob: 0.15, color: "#2b6cb0" },
    { label: "3",  full: "3 Runs", val: 3,   prob: 0.05, color: "#6b46c1" },
    { label: "4",  full: "4 Runs", val: 4,   prob: 0.07, color: "#276749" },
    { label: "6",  full: "6 Runs", val: 6,   prob: 0.03, color: "#c05621" },
  ],
};

const COMMENTARY = {
  W: [
    "OUT! The stumps are completely shattered! Brilliant delivery!",
    "WICKET! Caught in the deep — magnificent catch!",
    "He's gone! Bowled through the gate — couldn't read it!",
    "OUT LBW! Plumb in front, no doubt about it!",
  ],
  0: [
    "Dot ball! Perfect line and length — nothing to score.",
    "Played and missed! Nipped back sharply off the seam.",
    "Blocked solidly — excellent discipline, no run.",
    "Just wide of the bat. Pressure mounting!",
  ],
  1: [
    "Quick single tucked away — smart cricket!",
    "Pushed to mid-on, easy single, they jog through.",
    "Nudged to leg for a comfortable single.",
    "One run with a calm dab behind square.",
  ],
  2: [
    "Two runs! Driven into the gap at cover — well timed!",
    "They run hard for two — great placement!",
    "Firm push down the ground, two more on the board!",
  ],
  3: [
    "THREE RUNS! Excellent calling, they sprint hard!",
    "Punched to the deep, three with great effort!",
    "Three more! Placed perfectly, fielder had no chance.",
  ],
  4: [
    "FOUR! Timed to perfection — raced through the covers!",
    "BOUNDARY! Cracking late cut, streaks to the fence!",
    "FOUR RUNS! Flicked off the pads, nothing they can do!",
    "What a drive! Pitched up and punished — FOUR!",
  ],
  6: [
    "SIX! That's gone MILES into the stands! MASSIVE!",
    "MAXIMUM! Cleared the ropes with room to spare!",
    "SIX! Clean as a whistle, right off the middle!",
    "HUGE SIX! The crowd is on their feet!",
  ],
};

const RESULT_CONFIG = {
  W: { label: "OUT! ❌",    color: "#e74c3c" },
  0: { label: "DOT BALL",  color: "#718096" },
  1: { label: "1 RUN",     color: "#d4ac0d" },
  2: { label: "2 RUNS",    color: "#3498db" },
  3: { label: "3 RUNS",    color: "#9b59b6" },
  4: { label: "FOUR! 🟢",  color: "#27ae60" },
  6: { label: "SIX! 🔥",   color: "#e67e22" },
};

// ─────────────────────────────────────────────
// CANVAS HELPERS
// ─────────────────────────────────────────────
function drawCloud(ctx, x, y, s) {
  ctx.fillStyle = "rgba(255,255,255,0.82)";
  ctx.beginPath();
  ctx.arc(x, y, s * 0.48, 0, Math.PI * 2);
  ctx.arc(x + s * 0.42, y - s * 0.14, s * 0.38, 0, Math.PI * 2);
  ctx.arc(x + s * 0.82, y, s * 0.44, 0, Math.PI * 2);
  ctx.fill();
}

function drawWickets(ctx, x, y) {
  const sh = 28, sw = 3, gap = 6;
  for (let i = 0; i < 3; i++) {
    const sx = x + i * (sw + gap);
    ctx.fillStyle = "#f0e0b0";
    ctx.fillRect(sx, y - sh, sw, sh);
    ctx.fillStyle = "#d0a030";
    ctx.fillRect(sx - 1, y - sh, sw + 2, 3);
  }
  ctx.fillStyle = "#f0e0b0";
  ctx.fillRect(x, y - sh - 1, 2 * (sw + gap) + sw, 3);
}

function drawStaticBg(ctx, W, H) {
  // Sky
  const sky = ctx.createLinearGradient(0, 0, 0, H * 0.38);
  sky.addColorStop(0, "#2e86c1");
  sky.addColorStop(1, "#7ec8e3");
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, W, H * 0.38);

  // Clouds
  [[70, 32, 54], [210, 20, 47], [400, 36, 62], [590, 25, 50], [720, 45, 40]].forEach(
    ([x, y, s]) => drawCloud(ctx, x, y, s)
  );

  // Stand
  const stand = ctx.createLinearGradient(0, H * 0.25, 0, H * 0.40);
  stand.addColorStop(0, "#4a3008");
  stand.addColorStop(1, "#2e1e04");
  ctx.fillStyle = stand;
  ctx.fillRect(0, H * 0.25, W, H * 0.15);

  // Roof
  ctx.fillStyle = "#1a2535";
  ctx.fillRect(0, H * 0.25, W, 6);

  // Ad boards
  [
    ["#c0392b", "PAKISTAN CRICKET", 35],
    ["#145a32", "CRICKET BASH 🏏", 255],
    ["#1a5276", "SUPER SMASH", 480],
    ["#6c3483", "PCB PREMIER",  650],
  ].forEach(([col, txt, bx]) => {
    ctx.fillStyle = col;
    ctx.fillRect(bx, H * 0.28, 120, 15);
    ctx.fillStyle = "rgba(255,255,255,0.9)";
    ctx.font = "bold 8px sans-serif";
    ctx.textAlign = "center";
    ctx.fillText(txt, bx + 60, H * 0.28 + 10);
  });

  // Crowd dots (deterministic)
  const cols = ["#e74c3c","#3498db","#f39c12","#2ecc71","#9b59b6","#ecf0f1","#e67e22","#1abc9c"];
  for (let i = 0; i < 160; i++) {
    ctx.fillStyle = cols[i % cols.length];
    ctx.beginPath();
    ctx.arc((i * 79 + 20) % W, H * 0.29 + ((i * 41) % (H * 0.09)), 3, 0, Math.PI * 2);
    ctx.fill();
  }

  // Outfield
  const grass = ctx.createLinearGradient(0, H * 0.38, 0, H);
  grass.addColorStop(0, "#1d7a21");
  grass.addColorStop(0.5, "#238c28");
  grass.addColorStop(1, "#145218");
  ctx.fillStyle = grass;
  ctx.fillRect(0, H * 0.38, W, H * 0.62);

  // Stripes
  for (let i = 0; i < 10; i++) {
    ctx.fillStyle = i % 2 === 0 ? "rgba(0,0,0,0.07)" : "rgba(255,255,255,0.04)";
    ctx.fillRect(0, H * 0.38 + i * (H * 0.062), W, H * 0.062);
  }

  // Boundary
  ctx.strokeStyle = "rgba(255,255,255,0.4)";
  ctx.lineWidth = 2.5;
  ctx.setLineDash([10, 7]);
  ctx.beginPath();
  ctx.ellipse(W / 2, H * 0.74, W * 0.46, H * 0.22, 0, 0, Math.PI * 2);
  ctx.stroke();
  ctx.setLineDash([]);

  // Pitch
  const pX = 220, pW = 360, pY = 175, pH = 185;
  const pitchGrad = ctx.createLinearGradient(0, pY, 0, pY + pH);
  pitchGrad.addColorStop(0, "#d9b144");
  pitchGrad.addColorStop(0.5, "#c49030");
  pitchGrad.addColorStop(1, "#a87820");
  ctx.fillStyle = pitchGrad;
  ctx.fillRect(pX, pY, pW, pH);

  ctx.strokeStyle = "rgba(100,68,8,0.25)";
  ctx.lineWidth = 1;
  for (let i = 1; i < 8; i++) {
    ctx.beginPath();
    ctx.moveTo(pX + 15, pY + i * (pH / 8));
    ctx.lineTo(pX + pW - 15, pY + i * (pH / 8));
    ctx.stroke();
  }

  // Creases
  const bc = pY + pH * 0.83, bwl = pY + pH * 0.14;
  ctx.strokeStyle = "rgba(255,255,255,0.95)";
  ctx.lineWidth = 2.5;
  [[pX + pW * 0.08, bc, pX + pW * 0.92, bc],[pX + pW * 0.08, bwl, pX + pW * 0.92, bwl]].forEach(([x1,y1,x2,y2]) => {
    ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.stroke();
  });
  ctx.lineWidth = 1.5;
  [[pX + pW * 0.08, bwl, pX + pW * 0.08, bc],[pX + pW * 0.92, bwl, pX + pW * 0.92, bc]].forEach(([x1,y1,x2,y2]) => {
    ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.stroke();
  });

  // Wickets
  drawWickets(ctx, 528, bc - 3);
  drawWickets(ctx, 258, bwl - 3);

  return { pX, pW, pY, pH, bc, bwl };
}

function drawBatsman(ctx, x, y, batAngle) {
  ctx.save();
  ctx.translate(x, y);

  // Shadow
  ctx.fillStyle = "rgba(0,0,0,0.2)";
  ctx.beginPath();
  ctx.ellipse(2, 8, 17, 5, 0, 0, Math.PI * 2);
  ctx.fill();

  // Pads
  ctx.strokeStyle = "#dde"; ctx.lineWidth = 8; ctx.lineCap = "round";
  ctx.beginPath(); ctx.moveTo(-5, 0); ctx.lineTo(-8, 28); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(5, 0); ctx.lineTo(8, 28); ctx.stroke();

  // Boots
  ctx.fillStyle = "#334";
  ctx.beginPath(); ctx.ellipse(-8, 29, 7, 4, 0.3, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.ellipse(8, 29, 7, 4, -0.3, 0, Math.PI * 2); ctx.fill();

  // Torso
  const body = ctx.createLinearGradient(-10, -30, 10, -30);
  body.addColorStop(0, "#1a6e20"); body.addColorStop(1, "#2d9e36");
  ctx.fillStyle = body; ctx.fillRect(-11, -32, 22, 32);

  // Kit stripe
  ctx.fillStyle = "rgba(255,255,255,0.15)"; ctx.fillRect(-11, -32, 4, 32);

  // Number
  ctx.fillStyle = "rgba(255,255,255,0.7)";
  ctx.font = "bold 7px Arial"; ctx.textAlign = "center";
  ctx.fillText("11", 0, -16);

  // Helmet
  ctx.fillStyle = "#f5d030";
  ctx.beginPath(); ctx.arc(0, -40, 12, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = "#2d9e36";
  ctx.beginPath(); ctx.arc(0, -40, 12, Math.PI, 0); ctx.fill();
  ctx.strokeStyle = "#555"; ctx.lineWidth = 1.5;
  ctx.beginPath(); ctx.arc(0, -37, 8, 0.3, Math.PI - 0.3); ctx.stroke();
  for (let i = 0; i < 3; i++) {
    ctx.beginPath(); ctx.moveTo(-6 + i * 3, -38); ctx.lineTo(-7 + i * 3, -30); ctx.stroke();
  }

  // Bat arm
  ctx.save(); ctx.translate(-13, -22); ctx.rotate(batAngle);
  ctx.strokeStyle = "#1a6e20"; ctx.lineWidth = 5; ctx.lineCap = "round";
  ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(-8, 18); ctx.stroke();
  ctx.save(); ctx.translate(-8, 18); ctx.rotate(0.25);
  ctx.fillStyle = "#5c3d1a"; ctx.fillRect(-2, -18, 4, 20);
  const blade = ctx.createLinearGradient(-4, 0, 4, 0);
  blade.addColorStop(0, "#9e7030"); blade.addColorStop(0.4, "#c8a050"); blade.addColorStop(1, "#a07830");
  ctx.fillStyle = blade; ctx.fillRect(-4, 0, 8, 34);
  ctx.fillStyle = "rgba(255,255,255,0.15)"; ctx.fillRect(-4, 0, 2, 34);
  ctx.fillStyle = "#6a4a1a"; ctx.fillRect(3, 0, 1, 34);
  ctx.restore(); ctx.restore();

  ctx.restore();
}

function drawBowler(ctx, x, y, frame) {
  ctx.save(); ctx.translate(x, y);
  ctx.fillStyle = "rgba(0,0,0,0.18)";
  ctx.beginPath(); ctx.ellipse(0, 4, 12, 4, 0, 0, Math.PI * 2); ctx.fill();

  const legOff = Math.sin(frame * 0.3) * 4;
  ctx.strokeStyle = "#eee"; ctx.lineWidth = 4; ctx.lineCap = "round";
  ctx.beginPath(); ctx.moveTo(-3, 0); ctx.lineTo(-5 + legOff, 18); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(3, 0); ctx.lineTo(5 - legOff, 18); ctx.stroke();

  ctx.fillStyle = "#2c5aa0"; ctx.fillRect(-8, -22, 16, 22);
  ctx.fillStyle = "#2c5aa0";
  ctx.beginPath(); ctx.arc(0, -28, 9, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = "#fff";
  ctx.beginPath(); ctx.arc(0, -28, 9, Math.PI, 0); ctx.fill();

  const armAngle = -0.8 + Math.sin(frame * 0.3) * 0.6;
  ctx.save(); ctx.translate(8, -12); ctx.rotate(armAngle);
  ctx.strokeStyle = "#2c5aa0"; ctx.lineWidth = 5;
  ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(5, -20); ctx.stroke();
  ctx.restore(); ctx.restore();
}

function drawBall(ctx, x, y) {
  ctx.fillStyle = "rgba(0,0,0,0.28)";
  ctx.beginPath(); ctx.ellipse(x + 2, y + 4, 8, 4, 0, 0, Math.PI * 2); ctx.fill();
  const bg = ctx.createRadialGradient(x - 2, y - 2, 2, x, y, 9);
  bg.addColorStop(0, "#ff5555"); bg.addColorStop(0.6, "#cc1010"); bg.addColorStop(1, "#7a0000");
  ctx.fillStyle = bg;
  ctx.beginPath(); ctx.arc(x, y, 9, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = "rgba(255,210,180,0.55)"; ctx.lineWidth = 1.2;
  ctx.beginPath(); ctx.arc(x, y, 5.5, -0.6, 0.6); ctx.stroke();
  ctx.beginPath(); ctx.arc(x, y, 5.5, Math.PI - 0.6, Math.PI + 0.6); ctx.stroke();
}

// ─────────────────────────────────────────────
// BALL HISTORY DOT
// ─────────────────────────────────────────────
function BallDot({ entry, isCurrent }) {
  let bg = "#1a2535", border = "#2a3a4a", glow = "none";
  if (isCurrent) { bg = "#c8a23a"; glow = "0 0 7px #c8a23a"; }
  else if (entry) {
    if (entry.val === "W") bg = "#c0392b";
    else if (entry.val === 6) bg = "#e67e22";
    else if (entry.val === 4) bg = "#27ae60";
    else if (entry.val > 0) bg = "#3a4a5a";
    else bg = "#2a3540";
  }
  return (
    <div style={{
      width: 12, height: 12, borderRadius: "50%",
      background: bg, border: `1px solid ${border}`,
      boxShadow: glow, transition: "background 0.3s",
    }} />
  );
}

// ─────────────────────────────────────────────
// POWER BAR COMPONENT
// ─────────────────────────────────────────────
function PowerBar({ style, sliderPos, phase }) {
  const probs = PROBS[style];

  return (
    <div style={{ marginBottom: 12 }}>
      {/* Header */}
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 5 }}>
        <span style={{ fontSize: 10, color: "#556", textTransform: "uppercase", letterSpacing: 2 }}>
          ⚡ POWER BAR — {phase === "powerbar" ? "Click to Stop Slider!" : "Select style & play"}
        </span>
        <span style={{
          fontSize: 10, padding: "2px 10px", borderRadius: 20, fontWeight: 700, letterSpacing: 1,
          background: style === "aggressive" ? "rgba(231,76,60,0.2)" : "rgba(52,152,219,0.2)",
          color: style === "aggressive" ? "#e74c3c" : "#3498db",
          border: `1px solid ${style === "aggressive" ? "#e74c3c" : "#3498db"}`,
        }}>
          {style.toUpperCase()}
        </span>
      </div>

      {/* Bar */}
      <div style={{ position: "relative", height: 54, borderRadius: 8, border: "2px solid #1e2a3a",
        background: "#0a1020", cursor: phase === "powerbar" ? "pointer" : "default", overflow: "visible" }}>

        {/* Segments */}
        <div style={{ display: "flex", height: "100%", borderRadius: 6, overflow: "hidden" }}>
          {probs.map((p) => {
            const cum = probs.slice(0, probs.indexOf(p)).reduce((a, b) => a + b.prob, 0);
            const inSeg = sliderPos >= cum && sliderPos < cum + p.prob;
            return (
              <div key={p.label} style={{
                width: `${p.prob * 100}%`, height: "100%",
                background: p.color, display: "flex", flexDirection: "column",
                alignItems: "center", justifyContent: "center",
                fontFamily: "'Bebas Neue', sans-serif", fontSize: 15, color: "rgba(255,255,255,0.95)",
                textShadow: "1px 1px 3px rgba(0,0,0,0.6)",
                filter: inSeg ? "brightness(1.4)" : "none",
                boxShadow: inSeg ? "inset 0 0 14px rgba(255,255,255,0.2)" : "none",
                position: "relative", overflow: "hidden", transition: "filter 0.1s",
                flexShrink: 0, userSelect: "none",
              }}>
                <div style={{
                  position: "absolute", top: 0, left: 0, right: 0, height: "40%",
                  background: "linear-gradient(180deg, rgba(255,255,255,0.18), transparent)",
                  pointerEvents: "none",
                }} />
                {p.label}
                <span style={{ fontSize: 9, opacity: 0.75, fontFamily: "sans-serif", fontWeight: 600 }}>
                  {Math.round(p.prob * 100)}%
                </span>
              </div>
            );
          })}
        </div>

        {/* Slider */}
        <div style={{
          position: "absolute", top: -8, left: `${sliderPos * 100}%`,
          width: 5, height: "calc(100% + 16px)", background: "#fff",
          borderRadius: 3, transform: "translateX(-50%)", pointerEvents: "none", zIndex: 20,
          boxShadow: "0 0 12px rgba(255,255,255,0.9), 0 0 4px #fff",
        }}>
          <div style={{
            position: "absolute", top: -15, left: "50%", transform: "translateX(-50%)",
            color: "#fff", fontSize: 11, textShadow: "0 0 6px rgba(255,255,255,0.8)",
          }}>▼</div>
          <div style={{
            position: "absolute", bottom: -16, left: "50%", transform: "translateX(-50%)",
            fontSize: 9, color: "#888", whiteSpace: "nowrap",
          }}>{sliderPos.toFixed(3)}</div>
        </div>
      </div>

      {/* Tick labels */}
      <div style={{ position: "relative", height: 22, marginTop: 18 }}>
        {(() => {
          let cum = 0;
          return probs.map((p, i) => {
            const left = cum * 100;
            cum += p.prob;
            return (
              <span key={i} style={{
                position: "absolute", left: `${left}%`,
                transform: "translateX(-50%)", fontSize: 9, color: "#445",
              }}>
                {left === 0 ? "0" : (left / 100).toFixed(2)}
              </span>
            );
          }).concat(
            <span key="end" style={{
              position: "absolute", left: "100%", transform: "translateX(-50%)", fontSize: 9, color: "#445",
            }}>1.00</span>
          );
        })()}
      </div>
    </div>
  );
}

// ─────────────────────────────────────────────
// GAME OVER CARD
// ─────────────────────────────────────────────
function GameOverCard({ runs, wickets, balls, onRestart }) {
  const overs = Math.floor(balls / 6);
  const ballInO = balls % 6;
  const sr = balls > 0 ? ((runs / balls) * 100).toFixed(1) : "0.0";
  let grade;
  if (wickets < MAX_WICKETS && runs >= 60) grade = "💯 LEGENDARY!";
  else if (runs >= 40) grade = "⭐ EXCELLENT!";
  else if (runs >= 25) grade = "👍 SOLID KNOCK";
  else if (runs >= 15) grade = "📊 DECENT";
  else grade = "📉 NEEDS WORK";

  const reason = wickets >= MAX_WICKETS ? "ALL OUT!" : "OVERS UP!";

  return (
    <div style={{
      position: "absolute", inset: 0,
      background: "rgba(4,8,16,0.92)", display: "flex",
      alignItems: "center", justifyContent: "center",
      zIndex: 200, backdropFilter: "blur(4px)",
      animation: "fadeIn 0.5s ease",
    }}>
      <div style={{
        background: "linear-gradient(135deg,#0d1828,#162040)",
        border: "2px solid #c8a23a", borderRadius: 16,
        padding: "40px 52px", textAlign: "center", minWidth: 300,
        boxShadow: "0 0 80px rgba(200,162,58,0.2)",
      }}>
        <div style={{ fontFamily: "'Bebas Neue',cursive", fontSize: 28, color: "#c8a23a", letterSpacing: 4, marginBottom: 6 }}>{reason}</div>
        <div style={{ fontFamily: "'Bebas Neue',cursive", fontSize: 88, color: "#fff", lineHeight: 1 }}>{runs}</div>
        <div style={{ fontSize: 13, color: "#778", letterSpacing: 1, marginBottom: 16 }}>{grade}</div>
        <div style={{ display: "flex", gap: 28, justifyContent: "center", marginBottom: 24 }}>
          {[["Wickets", `${wickets}/${MAX_WICKETS}`], ["Overs", `${overs}.${ballInO}`], ["SR", sr]].map(([l, v]) => (
            <div key={l} style={{ textAlign: "center" }}>
              <div style={{ fontFamily: "'Bebas Neue',cursive", fontSize: 26, color: "#c8a23a" }}>{v}</div>
              <div style={{ fontSize: 9, color: "#556", textTransform: "uppercase", letterSpacing: 1 }}>{l}</div>
            </div>
          ))}
        </div>
        <button onClick={onRestart} style={{
          padding: "13px 44px", background: "linear-gradient(135deg,#c8a23a,#e8c050)",
          border: "none", borderRadius: 8, fontFamily: "'Bebas Neue',cursive",
          fontSize: 20, letterSpacing: 3, color: "#060a10", cursor: "pointer",
          boxShadow: "0 4px 0 #8a6e1a", transition: "all 0.15s",
        }}
          onMouseEnter={e => e.target.style.transform = "translateY(-2px)"}
          onMouseLeave={e => e.target.style.transform = "translateY(0)"}
        >▶ PLAY AGAIN</button>
      </div>
    </div>
  );
}

// ─────────────────────────────────────────────
// MAIN APP
// ─────────────────────────────────────────────
export default function CricketBash() {
  // ── State ─────────────────────────────────
  const [runs, setRuns] = useState(0);
  const [wickets, setWickets] = useState(0);
  const [balls, setBalls] = useState(0);
  const [bestBall, setBestBall] = useState(null);
  const [style, setStyle] = useState("aggressive");
  const [phase, setPhase] = useState("idle");
  // idle | bowling | powerbar | result | gameover
  const [sliderPos, setSliderPos] = useState(0);
  const [ballHistory, setBallHistory] = useState([]);
  const [commentary, setCommentary] = useState("🏏 Welcome to Cricket Bash! Pick your batting style and play your shot!");
  const [resultPopup, setResultPopup] = useState(null); // {label, color, sub}
  const [batAngle, setBatAngle] = useState(0);
  const [bowlerFrame, setBowlerFrame] = useState(0);
  const [ballPos, setBallPos] = useState(null); // {x,y} or null
  const [showGameOver, setShowGameOver] = useState(false);

  // ── Refs for animation loops ───────────────
  const canvasRef = useRef(null);
  const bgDataRef = useRef(null);
  const pitchInfoRef = useRef(null);
  const sliderRef = useRef({ pos: 0, dir: 1, ts: null, raf: null });
  const ballRAF = useRef(null);
  const swingRAF = useRef(null);
  const phaseRef = useRef("idle");

  // Keep phaseRef in sync
  useEffect(() => { phaseRef.current = phase; }, [phase]);

  // ── Draw static background once ───────────
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    const info = drawStaticBg(ctx, 800, 370);
    bgDataRef.current = ctx.getImageData(0, 0, 800, 370);
    pitchInfoRef.current = info;
    renderCanvas(ctx, 0, null, 0);
  }, []);

  // ── Canvas render function ─────────────────
  const renderCanvas = useCallback((ctx, angle, bPos, bowFrame) => {
    if (!bgDataRef.current) return;
    ctx.putImageData(bgDataRef.current, 0, 0);
    drawBowler(ctx, 263, 255, bowFrame);
    drawBatsman(ctx, 542, 318, angle);
    if (bPos) drawBall(ctx, bPos.x, bPos.y);
  }, []);

  // Re-render canvas when animation values change
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas || !bgDataRef.current) return;
    const ctx = canvas.getContext("2d");
    renderCanvas(ctx, batAngle, ballPos, bowlerFrame);
  }, [batAngle, ballPos, bowlerFrame, renderCanvas]);

  // ── Slider loop ───────────────────────────
  const stopSliderLoop = useCallback(() => {
    if (sliderRef.current.raf) {
      cancelAnimationFrame(sliderRef.current.raf);
      sliderRef.current.raf = null;
    }
  }, []);

  const startSliderLoop = useCallback(() => {
    sliderRef.current = { pos: 0, dir: 1, ts: null, raf: null };
    setSliderPos(0);
    const tick = (ts) => {
      if (!sliderRef.current.ts) sliderRef.current.ts = ts;
      const dt = (ts - sliderRef.current.ts) / 1000;
      sliderRef.current.ts = ts;
      sliderRef.current.pos += sliderRef.current.dir * SLIDER_SPEED * dt;
      if (sliderRef.current.pos >= 1) { sliderRef.current.pos = 1; sliderRef.current.dir = -1; }
      else if (sliderRef.current.pos <= 0) { sliderRef.current.pos = 0; sliderRef.current.dir = 1; }
      setSliderPos(sliderRef.current.pos);
      if (phaseRef.current === "powerbar") {
        sliderRef.current.raf = requestAnimationFrame(tick);
      }
    };
    sliderRef.current.raf = requestAnimationFrame(tick);
  }, []);

  // ── Bowling animation ─────────────────────
  const animateBowling = useCallback((onDone) => {
    const dur = 1100;
    const t0 = performance.now();
    const sx = 263, sy = 245, ex = 526, ey = 308;
    let frame = 0;

    const tick = (ts) => {
      const t = Math.min((ts - t0) / dur, 1);
      const e = 1 - (1 - t) * (1 - t);
      setBallPos({ x: sx + (ex - sx) * e, y: sy + (ey - sy) * e - Math.sin(t * Math.PI) * 38 });
      frame++;
      setBowlerFrame(frame);
      if (t < 1) { ballRAF.current = requestAnimationFrame(tick); }
      else { setBallPos(null); onDone(); }
    };
    ballRAF.current = requestAnimationFrame(tick);
  }, []);

  // ── Swing animation ───────────────────────
  const animateSwing = useCallback((onDone) => {
    const dur = 380;
    const t0 = performance.now();
    setBallPos(null);

    const tick = (ts) => {
      const t = Math.min((ts - t0) / dur, 1);
      let angle;
      if (t < 0.15) angle = -0.3 - (t / 0.15) * 0.9;
      else angle = -1.2 + ((t - 0.15) / 0.85) * 1.8;
      setBatAngle(angle);
      if (t < 1) { swingRAF.current = requestAnimationFrame(tick); }
      else { setBatAngle(0); onDone(); }
    };
    swingRAF.current = requestAnimationFrame(tick);
  }, []);

  // ── Get outcome at slider position ────────
  const getOutcome = useCallback((pos) => {
    const probs = PROBS[style];
    let cum = 0;
    for (const p of probs) {
      cum += p.prob;
      if (pos <= cum) return p;
    }
    return probs[probs.length - 1];
  }, [style]);

  // ── Process outcome ───────────────────────
  const processOutcome = useCallback((outcome) => {
    setPhase("result");
    phaseRef.current = "result";

    animateSwing(() => {
      const val = outcome.val;

      // Commentary
      const bank = COMMENTARY[val] ?? COMMENTARY[0];
      setCommentary(bank[Math.floor(Math.random() * bank.length)]);

      // Result popup
      const cfg = RESULT_CONFIG[val] ?? RESULT_CONFIG[0];
      setResultPopup({
        label: cfg.label,
        color: cfg.color,
        sub: `Slider: ${sliderRef.current.pos.toFixed(3)} → ${outcome.full}`,
      });

      // Update score
      let newRuns = runs, newWickets = wickets, newBalls = balls + 1, newBest = bestBall;
      if (val === "W") {
        newWickets = wickets + 1;
      } else {
        newRuns = runs + val;
        if (newBest === null || val > newBest) newBest = val;
      }

      setRuns(newRuns);
      setWickets(newWickets);
      setBalls(newBalls);
      setBestBall(newBest);
      setBallHistory(prev => [...prev, { val }]);

      setTimeout(() => {
        setResultPopup(null);
        if (newWickets >= MAX_WICKETS || newBalls >= MAX_BALLS) {
          setPhase("gameover");
          phaseRef.current = "gameover";
          setShowGameOver(true);
        } else {
          setPhase("idle");
          phaseRef.current = "idle";
        }
      }, 1900);
    });
  }, [animateSwing, runs, wickets, balls, bestBall]);

  // ── Play shot handler ─────────────────────
  const handlePlayShot = useCallback(() => {
    if (phaseRef.current === "idle") {
      setPhase("bowling");
      phaseRef.current = "bowling";
      animateBowling(() => {
        setPhase("powerbar");
        phaseRef.current = "powerbar";
        startSliderLoop();
      });
    } else if (phaseRef.current === "powerbar") {
      stopSliderLoop();
      const outcome = getOutcome(sliderRef.current.pos);
      processOutcome(outcome);
    }
  }, [animateBowling, startSliderLoop, stopSliderLoop, getOutcome, processOutcome]);

  // ── Keyboard shortcut ─────────────────────
  useEffect(() => {
    const handler = (e) => {
      if (e.code === "Space" || e.code === "Enter") {
        e.preventDefault();
        handlePlayShot();
      }
    };
    window.addEventListener("keydown", handler);
    return () => window.removeEventListener("keydown", handler);
  }, [handlePlayShot]);

  // ── Style selection ───────────────────────
  const selectStyle = (s) => {
    if (phaseRef.current !== "idle") return;
    setStyle(s);
    setCommentary(
      s === "aggressive"
        ? "⚡ AGGRESSIVE selected — 40% wicket, 15% six. High risk / high reward!"
        : "🛡️ DEFENSIVE selected — 15% wicket, 3% six. Steady and safe!"
    );
  };

  // ── Restart ───────────────────────────────
  const restart = useCallback(() => {
    stopSliderLoop();
    if (ballRAF.current) cancelAnimationFrame(ballRAF.current);
    if (swingRAF.current) cancelAnimationFrame(swingRAF.current);

    setRuns(0); setWickets(0); setBalls(0); setBestBall(null);
    setStyle("aggressive"); setPhase("idle"); phaseRef.current = "idle";
    setSliderPos(0); setBallHistory([]); setResultPopup(null);
    setBatAngle(0); setBowlerFrame(0); setBallPos(null);
    setShowGameOver(false);
    setCommentary("🏏 New innings! Select your batting style and play your shot!");
    sliderRef.current = { pos: 0, dir: 1, ts: null, raf: null };
  }, [stopSliderLoop]);

  // ── Derived display values ────────────────
  const overs = Math.floor(balls / 6);
  const ballInO = balls % 6;
  const sr = balls > 0 ? ((runs / balls) * 100).toFixed(1) : "0.0";
  const ballsLeft = MAX_BALLS - balls;

  const btnLabel = phase === "idle" ? "🏏 PLAY SHOT"
    : phase === "bowling" ? "⏳ BOWLING..."
    : phase === "powerbar" ? "🏏 STOP SLIDER!"
    : "⏳ ...";
  const btnDisabled = phase === "bowling" || phase === "result" || phase === "gameover";

  // ─────────────────────────────────────────
  // RENDER
  // ─────────────────────────────────────────
  return (
    <div style={{
      fontFamily: "'Rajdhani', sans-serif",
      background: "#080c10", minHeight: "100vh",
      display: "flex", flexDirection: "column", alignItems: "center",
      padding: "8px 0", color: "#fff",
    }}>
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=Bebas+Neue&family=Rajdhani:wght@400;600;700&display=swap');
        * { box-sizing: border-box; margin: 0; padding: 0; }
        @keyframes fadeIn { from{opacity:0} to{opacity:1} }
        @keyframes popIn {
          0%{transform:scale(0.2) rotate(-8deg);opacity:0}
          80%{transform:scale(1.12) rotate(2deg);opacity:1}
          100%{transform:scale(1) rotate(0deg)}
        }
      `}</style>

      <div style={{ width: 800, maxWidth: "100vw", boxShadow: "0 0 60px rgba(0,0,0,0.8)" }}>

        {/* ── Title bar ── */}
        <div style={{
          background: "linear-gradient(135deg,#0a1628,#162040,#0a1628)",
          borderBottom: "3px solid #c8a23a",
          padding: "10px 20px", display: "flex", justifyContent: "space-between", alignItems: "center",
        }}>
          <h1 style={{
            fontFamily: "'Bebas Neue',cursive", fontSize: 32, color: "#c8a23a",
            letterSpacing: 5, textShadow: "2px 2px 0 #e74c3c, 0 0 20px rgba(200,162,58,0.4)",
          }}>🏏 Cricket Bash!</h1>
          <span style={{ fontSize: 11, color: "#445", letterSpacing: 2, textTransform: "uppercase" }}>
            2 Overs · 2 Wickets · Probability Power Bar
          </span>
        </div>

        {/* ── Scoreboard ── */}
        <div style={{ display: "flex", background: "#060a0f", borderBottom: "2px solid #1a2235" }}>
          {[
            ["Strike Rate", sr],
            ["Overs", `${overs}.${ballInO}`],
            ["Score", `${runs} / ${wickets}`, true, wickets >= MAX_WICKETS - 1 && wickets > 0],
            ["Balls Left", ballsLeft],
            ["Best Ball", bestBall ?? "—"],
          ].map(([label, val, big, danger]) => (
            <div key={label} style={{
              flex: 1, textAlign: "center", padding: "8px 6px",
              borderRight: "1px solid #1a2235",
            }}>
              <div style={{ fontSize: 9, color: "#445", letterSpacing: 1.5, textTransform: "uppercase", marginBottom: 2 }}>{label}</div>
              <div style={{
                fontFamily: "'Bebas Neue',cursive",
                fontSize: big ? 32 : 24,
                color: danger ? "#e74c3c" : big ? "#fff" : "#c8a23a",
                lineHeight: 1,
              }}>{val}</div>
            </div>
          ))}
        </div>

        {/* ── Balls row ── */}
        <div style={{
          display: "flex", justifyContent: "center", gap: 5, padding: "6px 0",
          background: "#060a0f", borderBottom: "1px solid #111820", alignItems: "center",
        }}>
          {Array.from({ length: MAX_BALLS }, (_, i) => (
            <span key={i} style={{ display: "flex", alignItems: "center", gap: 5 }}>
              {i === 6 && <div style={{ width: 2, height: 12, background: "#2a3a4a" }} />}
              <BallDot entry={ballHistory[i]} isCurrent={i === balls && phase !== "gameover"} />
            </span>
          ))}
        </div>

        {/* ── Canvas ── */}
        <div style={{ position: "relative", lineHeight: 0 }}>
          <canvas ref={canvasRef} width={800} height={370} style={{ width: "100%", height: "auto", display: "block" }} />

          {/* Result popup */}
          {resultPopup && (
            <div style={{
              position: "absolute", top: "42%", left: "50%", transform: "translate(-50%,-50%)",
              textAlign: "center", pointerEvents: "none", zIndex: 50,
            }}>
              <div style={{
                fontFamily: "'Bebas Neue',cursive", fontSize: 72, letterSpacing: 4,
                color: resultPopup.color, lineHeight: 1,
                textShadow: `3px 3px 0 rgba(0,0,0,0.9), 0 0 40px ${resultPopup.color}`,
                animation: "popIn 0.35s cubic-bezier(.17,.67,.35,1.4) forwards",
              }}>{resultPopup.label}</div>
              <div style={{ fontSize: 13, color: "rgba(255,255,255,0.8)", letterSpacing: 2, marginTop: 4, textShadow: "1px 1px 0 rgba(0,0,0,0.8)" }}>
                {resultPopup.sub}
              </div>
            </div>
          )}

          {/* Game Over overlay */}
          {showGameOver && (
            <GameOverCard runs={runs} wickets={wickets} balls={balls} onRestart={restart} />
          )}
        </div>

        {/* ── Controls ── */}
        <div style={{ background: "linear-gradient(180deg,#0d1520,#060a10)", padding: "14px 16px 16px", borderTop: "2px solid #1a2235" }}>

          {/* Style buttons */}
          <div style={{ display: "flex", gap: 10, marginBottom: 12 }}>
            {[
              { id: "aggressive", icon: "⚡", title: "AGGRESSIVE", desc: "Wicket: 40% · Six: 15% · High Risk / High Reward" },
              { id: "defensive",  icon: "🛡️", title: "DEFENSIVE",  desc: "Wicket: 15% · Six: 3% · Low Risk / Low Reward" },
            ].map(({ id, icon, title, desc }) => {
              const isActive = style === id;
              const isAgg = id === "aggressive";
              const base = isAgg ? { col: "#e74c3c", border: "#c0392b" } : { col: "#3498db", border: "#2980b9" };
              return (
                <button key={id} onClick={() => selectStyle(id)} style={{
                  flex: 1, padding: "11px 10px",
                  border: `2px solid ${isActive ? base.col : base.border}`,
                  borderRadius: 7, background: isActive
                    ? `linear-gradient(135deg,${base.border},${base.col})`
                    : `rgba(${isAgg ? "231,76,60" : "52,152,219"},0.1)`,
                  color: isActive ? "#fff" : base.col,
                  cursor: phase === "idle" ? "pointer" : "not-allowed",
                  fontFamily: "'Rajdhani',sans-serif", fontWeight: 700,
                  boxShadow: isActive ? `0 0 16px rgba(${isAgg ? "231,76,60" : "52,152,219"},0.4)` : "none",
                  transition: "all 0.2s", display: "flex", flexDirection: "column", alignItems: "center",
                  textTransform: "uppercase", letterSpacing: 1,
                  opacity: phase !== "idle" ? 0.75 : 1,
                }}>
                  <span style={{ fontSize: 15 }}>{icon} {title}</span>
                  <span style={{ fontSize: 10, opacity: 0.75, marginTop: 1 }}>{desc}</span>
                </button>
              );
            })}
          </div>

          {/* Power Bar */}
          <div onClick={phase === "powerbar" ? handlePlayShot : undefined}>
            <PowerBar style={style} sliderPos={sliderPos} phase={phase} />
          </div>

          {/* Bottom row */}
          <div style={{ display: "flex", gap: 12, alignItems: "stretch" }}>
            <button onClick={handlePlayShot} disabled={btnDisabled} style={{
              padding: "0 28px", minHeight: 52,
              background: "linear-gradient(135deg,#c8a23a,#e8c050)",
              border: "none", borderRadius: 7,
              fontFamily: "'Bebas Neue',cursive", fontSize: 20, letterSpacing: 2,
              color: "#060a10", cursor: btnDisabled ? "not-allowed" : "pointer",
              boxShadow: "0 4px 0 #7a621a", transition: "all 0.15s", whiteSpace: "nowrap",
              opacity: btnDisabled ? 0.45 : 1,
            }}
              onMouseEnter={e => { if (!btnDisabled) e.target.style.transform = "translateY(-2px)"; }}
              onMouseLeave={e => { e.target.style.transform = "translateY(0)"; }}
            >{btnLabel}</button>

            <div style={{
              flex: 1, background: "rgba(255,255,255,0.04)",
              borderLeft: "3px solid #c8a23a", borderRadius: "0 6px 6px 0",
              padding: "8px 14px", fontSize: 13, color: "#aab",
              fontStyle: "italic", display: "flex", alignItems: "center", lineHeight: 1.4, minHeight: 52,
            }}>{commentary}</div>
          </div>

          {/* Space bar hint */}
          <div style={{ textAlign: "center", marginTop: 8, fontSize: 10, color: "#334", letterSpacing: 1 }}>
            PRESS <kbd style={{ background: "#1a2535", padding: "1px 5px", borderRadius: 3, color: "#556", border: "1px solid #2a3a4a" }}>SPACE</kbd> or <kbd style={{ background: "#1a2535", padding: "1px 5px", borderRadius: 3, color: "#556", border: "1px solid #2a3a4a" }}>ENTER</kbd> to play
          </div>
        </div>

      </div>
    </div>
  );
}