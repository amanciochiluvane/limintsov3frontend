import { useRef, useState, useEffect, useCallback } from "react";

/* ─────────────────────────────────────────────
   TOOLS
───────────────────────────────────────────── */
const TOOLS = {
  PEN:       { id: "PEN",       label: "Livre",      icon: "✏️",  cursor: "crosshair" },
  LINE:      { id: "LINE",      label: "Linha",      icon: "╱",   cursor: "crosshair" },
  RECT:      { id: "RECT",      label: "Rectângulo", icon: "▭",   cursor: "crosshair" },
  CIRCLE:    { id: "CIRCLE",    label: "Círculo",    icon: "◯",   cursor: "crosshair" },
  POLYGON:   { id: "POLYGON",   label: "Polígono",   icon: "⬡",   cursor: "crosshair" },
  ERASER:    { id: "ERASER",    label: "Borracha",   icon: "⌫",   cursor: "cell" },
};

/* ─────────────────────────────────────────────
   HELPERS
───────────────────────────────────────────── */

// ✅ FIX: Use PointerEvent instead of mouse/touch separately.
// Works for mouse, touch, and stylus uniformly.
function ptFromEvent(e, canvas) {
  const r = canvas.getBoundingClientRect();
  // PointerEvent always has clientX/clientY directly
  return {
    x: (e.clientX - r.left) * (canvas.width / r.width),
    y: (e.clientY - r.top)  * (canvas.height / r.height),
  };
}

function buildSVGPath(strokes) {
  const all = strokes.flatMap(s => s.points || []);
  if (all.length < 2) return "";
  return rdpPath(all, 2);
}

function rdpPath(pts, tol) {
  const simplified = rdp(pts, tol);
  if (simplified.length < 2) return "";
  const d = simplified.map((p, i) => `${i === 0 ? "M" : "L"}${p.x.toFixed(1)},${p.y.toFixed(1)}`).join(" ");
  return d + " Z";
}

function rdp(pts, tol) {
  if (pts.length <= 2) return pts;
  let maxDist = 0, maxIdx = 0;
  const first = pts[0], last = pts[pts.length - 1];
  for (let i = 1; i < pts.length - 1; i++) {
    const d = perpendicularDist(pts[i], first, last);
    if (d > maxDist) { maxDist = d; maxIdx = i; }
  }
  if (maxDist > tol) {
    return [...rdp(pts.slice(0, maxIdx + 1), tol), ...rdp(pts.slice(maxIdx), tol).slice(1)];
  }
  return [first, last];
}

function perpendicularDist(p, a, b) {
  const dx = b.x - a.x, dy = b.y - a.y;
  if (dx === 0 && dy === 0) return Math.hypot(p.x - a.x, p.y - a.y);
  return Math.abs(dy * p.x - dx * p.y + b.x * a.y - b.y * a.x) / Math.hypot(dx, dy);
}

/* Canvas size */
const CW = 800, CH = 560;

export default function VenuePainter({ onConfirm, onCancel, language = "pt" }) {
  const canvasRef    = useRef(null);
  const previewRef   = useRef(null);
  const historyRef   = useRef([]);
  const strokesRef   = useRef([]);

  const [tool,     setTool]     = useState("PEN");
  const [color,    setColor]    = useState("#1e2937");
  const [lineW,    setLineW]    = useState(8);
  const [drawing,  setDrawing]  = useState(false);
  const [polyPts,  setPolyPts]  = useState([]);
  const [canUndo,  setCanUndo]  = useState(false);
  const [canClear, setCanClear] = useState(false);
  const [showHint, setShowHint] = useState(true);

  // Keep latest values accessible inside pointer callbacks without stale closures
  const stateRef = useRef({ tool, color, lineW, drawing, polyPts });
  useEffect(() => {
    stateRef.current = { tool, color, lineW, drawing, polyPts };
  });

  const startPt  = useRef(null);
  const curPts   = useRef([]);
  const activeId = useRef(null); // track pointerId to ignore extra fingers

  /* ── Bootstrap canvas ── */
  useEffect(() => {
    const ctx = canvasRef.current.getContext("2d");
    ctx.fillStyle = "#f8f6f1";
    ctx.fillRect(0, 0, CW, CH);
    drawGrid(ctx);

    const pctx = previewRef.current.getContext("2d");
    pctx.clearRect(0, 0, CW, CH);
  }, []);

  // ✅ FIX: Register passive:false touch listeners directly on the canvas element
  // so we can call preventDefault() and stop browser scroll/zoom during drawing.
  useEffect(() => {
    const el = canvasRef.current;
    const prevent = (e) => e.preventDefault();
    el.addEventListener("touchstart",  prevent, { passive: false });
    el.addEventListener("touchmove",   prevent, { passive: false });
    el.addEventListener("touchend",    prevent, { passive: false });
    return () => {
      el.removeEventListener("touchstart",  prevent);
      el.removeEventListener("touchmove",   prevent);
      el.removeEventListener("touchend",    prevent);
    };
  }, []);

  function drawGrid(ctx) {
    ctx.save();
    ctx.strokeStyle = "rgba(107,124,110,0.18)";
    ctx.lineWidth = 1;
    for (let x = 0; x <= CW; x += 30) {
      ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, CH); ctx.stroke();
    }
    for (let y = 0; y <= CH; y += 30) {
      ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(CW, y); ctx.stroke();
    }
    ctx.restore();
  }

  function snapshot() {
    const ctx = canvasRef.current.getContext("2d");
    historyRef.current.push(ctx.getImageData(0, 0, CW, CH));
    setCanUndo(true);
  }

  function undo() {
    if (historyRef.current.length === 0) return;
    const ctx = canvasRef.current.getContext("2d");
    const snap = historyRef.current.pop();
    ctx.putImageData(snap, 0, 0);
    strokesRef.current.pop();
    setCanUndo(historyRef.current.length > 0);
    setCanClear(strokesRef.current.length > 0);
    clearPreview();
  }

  function clearAll() {
    const ctx = canvasRef.current.getContext("2d");
    ctx.clearRect(0, 0, CW, CH);
    ctx.fillStyle = "#f8f6f1";
    ctx.fillRect(0, 0, CW, CH);
    drawGrid(ctx);
    historyRef.current = [];
    strokesRef.current = [];
    setCanUndo(false);
    setCanClear(false);
    clearPreview();
    setPolyPts([]);
  }

  function clearPreview() {
    const pctx = previewRef.current.getContext("2d");
    pctx.clearRect(0, 0, CW, CH);
  }

  function ctxStyle(ctx, w = lineW, c = color) {
    ctx.strokeStyle   = c;
    ctx.lineWidth     = w;
    ctx.lineCap       = "round";
    ctx.lineJoin      = "round";
    ctx.globalAlpha   = tool === "ERASER" ? 1 : 0.92;
  }

  /* ─── POINTER DOWN ─── */
  // ✅ FIX: Use onPointerDown — handles mouse, touch, and stylus in one handler.
  const onDown = useCallback((e) => {
    // Only track the first pointer (ignore extra fingers for multi-touch)
    if (activeId.current !== null) return;
    activeId.current = e.pointerId;

    // ✅ FIX: setPointerCapture ensures we receive pointermove/up even if finger
    // leaves the canvas element (critical for drawing near edges on mobile).
    e.currentTarget.setPointerCapture(e.pointerId);

    const pt = ptFromEvent(e, canvasRef.current);
    const { tool: t, lineW: lw, color: c } = stateRef.current;

    if (t === "POLYGON") {
      setPolyPts(prev => {
        const next = [...prev, pt];
        if (prev.length > 2) {
          const dx = pt.x - prev[0].x, dy = pt.y - prev[0].y;
          if (Math.hypot(dx, dy) < 18) {
            commitPolygon(prev);
            return [];
          }
        }
        drawPolyPreview(next);
        return next;
      });
      return;
    }

    snapshot();
    setDrawing(true);
    startPt.current = pt;
    curPts.current  = [pt];

    if (t === "PEN" || t === "ERASER") {
      const ctx = canvasRef.current.getContext("2d");
      ctxStyle(ctx, t === "ERASER" ? lw * 3 : lw, c);
      if (t === "ERASER") ctx.globalCompositeOperation = "destination-out";
      ctx.beginPath();
      ctx.moveTo(pt.x, pt.y);
    }
  }, []); // no deps — reads from stateRef

  /* ─── POINTER MOVE ─── */
  const onMove = useCallback((e) => {
    // Only respond to the tracked pointer
    if (e.pointerId !== activeId.current && activeId.current !== null) return;

    const pt = ptFromEvent(e, canvasRef.current);
    const { tool: t, lineW: lw, color: c, drawing: isDrawing, polyPts: ppts } = stateRef.current;

    if (t === "POLYGON" && ppts.length > 0) {
      drawPolyPreview([...ppts, pt]);
    }

    if (!isDrawing) return;

    if (t === "PEN" || t === "ERASER") {
      const ctx = canvasRef.current.getContext("2d");
      ctxStyle(ctx, t === "ERASER" ? lw * 3 : lw, c);
      if (t === "ERASER") ctx.globalCompositeOperation = "destination-out";
      else ctx.globalCompositeOperation = "source-over";
      ctx.lineTo(pt.x, pt.y);
      ctx.stroke();
      curPts.current.push(pt);
    } else {
      const pctx = previewRef.current.getContext("2d");
      pctx.clearRect(0, 0, CW, CH);
      const s = startPt.current;

      pctx.save();
      pctx.strokeStyle = c;
      pctx.lineWidth   = lw;
      pctx.lineCap     = "round";
      pctx.lineJoin    = "round";
      pctx.globalAlpha = 1;
      pctx.setLineDash([6, 4]);
      pctx.beginPath();

      if (t === "LINE") {
        pctx.moveTo(s.x, s.y);
        pctx.lineTo(pt.x, pt.y);
      } else if (t === "RECT") {
        pctx.rect(s.x, s.y, pt.x - s.x, pt.y - s.y);
      } else if (t === "CIRCLE") {
        const r = Math.hypot(pt.x - s.x, pt.y - s.y);
        pctx.arc(s.x, s.y, r, 0, Math.PI * 2);
      }
      pctx.stroke();
      pctx.restore();
    }
  }, []);

  /* ─── POINTER UP ─── */
  const onUp = useCallback((e) => {
    if (e.pointerId !== activeId.current) return;
    activeId.current = null;

    const { tool: t, lineW: lw, color: c, drawing: isDrawing } = stateRef.current;
    if (!isDrawing) return;

    setDrawing(false);

    const pt = ptFromEvent(e, canvasRef.current);
    const s  = startPt.current;
    const ctx = canvasRef.current.getContext("2d");

    ctx.globalCompositeOperation = "source-over";
    clearPreview();

    if (t === "PEN") {
      ctx.closePath();
      strokesRef.current.push({ type: "pen", points: curPts.current });
    } else if (t === "ERASER") {
      ctx.closePath();
    } else if (t === "LINE") {
      ctx.strokeStyle = c; ctx.lineWidth = lw;
      ctx.lineCap = "round"; ctx.lineJoin = "round";
      ctx.globalAlpha = 0.92; ctx.setLineDash([]);
      ctx.beginPath();
      ctx.moveTo(s.x, s.y);
      ctx.lineTo(pt.x, pt.y);
      ctx.stroke();
      strokesRef.current.push({ type: "line", points: [s, pt] });
    } else if (t === "RECT") {
      ctx.strokeStyle = c; ctx.lineWidth = lw;
      ctx.lineCap = "round"; ctx.lineJoin = "round";
      ctx.globalAlpha = 0.92; ctx.setLineDash([]);
      ctx.beginPath();
      ctx.rect(s.x, s.y, pt.x - s.x, pt.y - s.y);
      ctx.stroke();
      strokesRef.current.push({
        type: "rect",
        points: [s, { x: pt.x, y: s.y }, pt, { x: s.x, y: pt.y }]
      });
    } else if (t === "CIRCLE") {
      const r = Math.hypot(pt.x - s.x, pt.y - s.y);
      ctx.strokeStyle = c; ctx.lineWidth = lw;
      ctx.lineCap = "round"; ctx.lineJoin = "round";
      ctx.globalAlpha = 0.92; ctx.setLineDash([]);
      ctx.beginPath();
      ctx.arc(s.x, s.y, r, 0, Math.PI * 2);
      ctx.stroke();
      const circlePts = Array.from({ length: 64 }, (_, i) => ({
        x: s.x + r * Math.cos((i / 64) * Math.PI * 2),
        y: s.y + r * Math.sin((i / 64) * Math.PI * 2),
      }));
      strokesRef.current.push({ type: "circle", points: circlePts });
    }

    setCanClear(strokesRef.current.length > 0);
  }, []);

  /* ─── POLYGON ─── */
  function drawPolyPreview(pts) {
    const pctx = previewRef.current.getContext("2d");
    pctx.clearRect(0, 0, CW, CH);
    if (pts.length < 2) return;
    pctx.save();
    pctx.strokeStyle = color;
    pctx.lineWidth   = lineW;
    pctx.lineCap     = "round";
    pctx.lineJoin    = "round";
    pctx.setLineDash([5, 4]);
    pctx.beginPath();
    pctx.moveTo(pts[0].x, pts[0].y);
    for (let i = 1; i < pts.length; i++) pctx.lineTo(pts[i].x, pts[i].y);
    pctx.stroke();
    pts.forEach((p, i) => {
      pctx.beginPath();
      pctx.arc(p.x, p.y, i === 0 ? 7 : 4, 0, Math.PI * 2);
      pctx.fillStyle = i === 0 ? "#22c55e" : color;
      pctx.fill();
    });
    pctx.restore();
  }

  function commitPolygon(pts) {
    const ctx = canvasRef.current.getContext("2d");
    snapshot();
    ctx.strokeStyle = color; ctx.lineWidth = lineW;
    ctx.lineCap = "round"; ctx.lineJoin = "round";
    ctx.globalAlpha = 0.92;
    ctx.setLineDash([]);
    ctx.beginPath();
    ctx.moveTo(pts[0].x, pts[0].y);
    for (let i = 1; i < pts.length; i++) ctx.lineTo(pts[i].x, pts[i].y);
    ctx.closePath();
    ctx.stroke();
    strokesRef.current.push({ type: "polygon", points: pts });
    setCanClear(true);
    clearPreview();
  }

  /* ─── CONFIRM ─── */
  function handleConfirm() {
    const strokes = strokesRef.current;
    if (strokes.length === 0) return;
    const allPoints = strokes.flatMap(s => s.points || []);
    const svgPath   = buildSVGPath(strokes);
    const xs = allPoints.map(p => p.x), ys = allPoints.map(p => p.y);
    const x1 = Math.min(...xs), y1 = Math.min(...ys);
    const x2 = Math.max(...xs), y2 = Math.max(...ys);
    const w  = Math.max(200, x2 - x1 + 20);
    const h  = Math.max(150, y2 - y1 + 20);
    onConfirm({
      svgPath, strokes, canvasW: CW, canvasH: CH,
      boundingBox: { x: x1 - 10, y: y1 - 10, w, h },
    });
  }

  const isPT = language === "pt";

  return (
    <div style={styles.backdrop} onClick={onCancel}>
      <div style={styles.modal} onClick={e => e.stopPropagation()}>

        {/* ── HEADER ── */}
        <div style={styles.header}>
          <div style={styles.headerLeft}>
            <div>
              <h2 style={styles.title}>{isPT ? "Desenhar Salão" : "Draw Venue"}</h2>
              <p style={styles.subtitle}>
                {isPT
                  ? "Desenha o contorno exacto do teu espaço"
                  : "Draw the exact outline of your venue"}
              </p>
            </div>
          </div>
          <button style={styles.closeBtn} onClick={onCancel}>✕</button>
        </div>

        {/* ── TOOLBAR ── */}
        <div style={styles.toolbar}>
          <div style={styles.toolGroup}>
            {Object.values(TOOLS).map(t => (
              <button
                key={t.id}
                title={t.label}
                style={{ ...styles.toolBtn, ...(tool === t.id ? styles.toolBtnActive : {}) }}
                onClick={() => { setTool(t.id); setPolyPts([]); clearPreview(); }}
              >
                <span style={{ fontSize: "1rem" }}>{t.icon}</span>
                <span style={styles.toolLabel}>{t.label}</span>
              </button>
            ))}
          </div>

          <div style={styles.sep} />

          <div style={styles.toolGroup}>
            <label style={styles.smallLabel}>{isPT ? "Cor" : "Color"}</label>
            {["#1e2937", "#6b7c6e", "#b5923a", "#c62828", "#1565c0", "#000000"].map(c => (
              <button
                key={c}
                style={{
                  ...styles.colorBtn,
                  background: c,
                  outline: color === c ? "3px solid #fff" : "none",
                  boxShadow: color === c ? "0 0 0 5px #b5923a" : "none",
                }}
                onClick={() => setColor(c)}
              />
            ))}
            <input
              type="color"
              value={color}
              onChange={e => setColor(e.target.value)}
              style={styles.colorPicker}
              title={isPT ? "Cor personalizada" : "Custom color"}
            />
          </div>

          <div style={styles.sep} />

          <div style={styles.toolGroup}>
            <label style={styles.smallLabel}>{isPT ? "Espessura" : "Width"}</label>
            {[4, 8, 14, 22].map(w => (
              <button
                key={w}
                style={{
                  ...styles.lineBtn,
                  outline: lineW === w ? "2px solid #b5923a" : "none",
                }}
                onClick={() => setLineW(w)}
              >
                <div style={{ width: 28, height: w, background: "#1e2937", borderRadius: 99 }} />
              </button>
            ))}
          </div>

          <div style={styles.sep} />

          <div style={styles.toolGroup}>
            <button
              style={{ ...styles.actionBtn, opacity: canUndo ? 1 : 0.4 }}
              disabled={!canUndo}
              onClick={undo}
            >
              ↩ {isPT ? "Desfazer" : "Undo"}
            </button>
            <button
              style={{ ...styles.actionBtn, ...styles.dangerBtn, opacity: canClear ? 1 : 0.4 }}
              disabled={!canClear}
              onClick={clearAll}
            >
              🗑 {isPT ? "Limpar" : "Clear"}
            </button>
          </div>
        </div>

        {/* ── POLYGON HINT ── */}
        {tool === "POLYGON" && polyPts.length > 0 && (
          <div style={styles.polyHint}>
            {isPT
              ? `${polyPts.length} pontos · Clica perto do 1.º ponto verde para fechar`
              : `${polyPts.length} points · Click near the green dot to close`}
          </div>
        )}

        {/* ── CANVAS ── */}
        <div style={styles.canvasWrapper}>
          {showHint && strokesRef.current.length === 0 && (
            <div style={styles.canvasHint} onClick={() => setShowHint(false)}>
              <p style={styles.hintText}>
                {isPT
                  ? "Começa a desenhar o contorno do teu salão aqui.\nUsa as ferramentas em cima para diferentes formas."
                  : "Start drawing your venue outline here.\nUse the tools above for different shapes."}
              </p>
            </div>
          )}

          {/* Main canvas — all pointer events go here */}
          <canvas
            ref={canvasRef}
            width={CW}
            height={CH}
            style={{ ...styles.canvas, cursor: TOOLS[tool].cursor }}
            // ✅ FIX: Use unified Pointer Events API (covers mouse + touch + stylus)
            onPointerDown={onDown}
            onPointerMove={onMove}
            onPointerUp={onUp}
            // ✅ FIX: Also handle pointercancel (e.g. incoming call interrupts touch)
            onPointerCancel={(e) => {
              activeId.current = null;
              setDrawing(false);
              clearPreview();
            }}
          />

          {/* Preview overlay — NO pointer events, purely visual */}
          <canvas
            ref={previewRef}
            width={CW}
            height={CH}
            style={{ ...styles.canvas, ...styles.previewCanvas }}
            // ✅ FIX: No event handlers here at all. pointerEvents:none in style
            // is sufficient for both mouse and touch in all modern browsers.
          />
        </div>

        {/* ── FOOTER ── */}
        <div style={styles.footer}>
          <div style={styles.footerInfo}>
            <span style={styles.footerBadge}>
              {tool === "POLYGON"
                ? isPT ? "Clica para adicionar vértices • Fecha no ponto inicial" : "Click to add vertices • Close at start point"
                : isPT ? "Arrasta para desenhar" : "Drag to draw"}
            </span>
          </div>
          <div style={styles.footerActions}>
            <button style={styles.cancelBtn} onClick={onCancel}>
              {isPT ? "Cancelar" : "Cancel"}
            </button>
            <button
              style={{ ...styles.confirmBtn, opacity: canClear ? 1 : 0.5 }}
              disabled={!canClear}
              onClick={handleConfirm}
            >
              ✓ {isPT ? "Confirmar Salão" : "Confirm Venue"}
            </button>
          </div>
        </div>

      </div>
    </div>
  );
}

/* ─────────────────────────────────────────────
   STYLES
───────────────────────────────────────────── */
const styles = {
  backdrop: {
    position: "fixed", inset: 0,
    background: "rgba(15, 18, 22, 0.82)",
    backdropFilter: "blur(6px)",
    display: "flex", alignItems: "center", justifyContent: "center",
    zIndex: 9999,
    padding: "1rem",
  },
  modal: {
    background: "#faf8f4",
    borderRadius: 16,
    boxShadow: "0 32px 80px rgba(0,0,0,0.45)",
    display: "flex", flexDirection: "column",
    maxWidth: 980, width: "100%",
    height: "96vh", overflow: "hidden",
    border: "1px solid rgba(181,146,58,0.2)",
  },
  header: {
    display: "flex", alignItems: "center", justifyContent: "space-between",
    padding: "1rem 1.5rem",
    borderBottom: "1px solid #ede5d4",
    background: "#fff",
  },
  headerLeft: { display: "flex", alignItems: "center", gap: "0.75rem" },
  title: {
    margin: 0, fontSize: "1.1rem", fontWeight: 700,
    color: "#1e2937", letterSpacing: "-0.01em",
  },
  subtitle: {
    margin: 0, fontSize: "0.75rem", color: "#6b7c6e", marginTop: 2,
  },
  closeBtn: {
    background: "none", border: "none", fontSize: "1.2rem",
    cursor: "pointer", color: "#6b7c6e", lineHeight: 1,
    padding: "4px 8px", borderRadius: 6,
    transition: "all 0.15s",
  },
  toolbar: {
    display: "flex", alignItems: "center", gap: "0.5rem",
    padding: "0.6rem 1rem",
    background: "#fff",
    borderBottom: "1px solid #ede5d4",
    flexWrap: "wrap",
    overflowX: "auto",
  },
  toolGroup: {
    display: "flex", alignItems: "center", gap: "4px",
    flexShrink: 0,
  },
  toolBtn: {
    display: "flex", flexDirection: "column", alignItems: "center",
    gap: 2, padding: "5px 8px",
    background: "#f5f0e8", border: "1px solid #ede5d4",
    borderRadius: 8, cursor: "pointer",
    transition: "all 0.15s",
    minWidth: 46,
  },
  toolBtnActive: {
    background: "#1e2937", border: "1px solid #1e2937",
    color: "#f5f0e8",
    boxShadow: "0 2px 8px rgba(30,41,55,0.3)",
  },
  toolLabel: { fontSize: "0.58rem", fontWeight: 600, letterSpacing: "0.04em", lineHeight: 1 },
  sep: { width: 1, height: 36, background: "#ede5d4", flexShrink: 0 },
  smallLabel: {
    fontSize: "0.6rem", fontWeight: 600, letterSpacing: "0.1em",
    textTransform: "uppercase", color: "#6b7c6e", whiteSpace: "nowrap",
  },
  colorBtn: {
    width: 22, height: 22, borderRadius: "50%",
    border: "none", cursor: "pointer",
    transition: "all 0.15s", flexShrink: 0,
  },
  colorPicker: {
    width: 28, height: 28, padding: 0, border: "none",
    background: "none", cursor: "pointer", borderRadius: "50%",
  },
  lineBtn: {
    background: "#f5f0e8", border: "1px solid #ede5d4",
    borderRadius: 6, cursor: "pointer", padding: "4px 6px",
    display: "flex", alignItems: "center", justifyContent: "center",
    height: 32, transition: "all 0.15s",
  },
  actionBtn: {
    padding: "5px 10px",
    background: "#f5f0e8", border: "1px solid #ede5d4",
    borderRadius: 7, cursor: "pointer",
    fontSize: "0.72rem", fontWeight: 600,
    color: "#2c2c2c", whiteSpace: "nowrap",
    transition: "all 0.15s",
  },
  dangerBtn: {
    color: "#c62828", borderColor: "#e57373",
  },
  polyHint: {
    background: "#1e2937", color: "#f5f0e8",
    fontSize: "0.72rem", textAlign: "center",
    padding: "5px 12px", fontWeight: 500,
    letterSpacing: "0.04em",
  },
  canvasWrapper: {
    position: "relative", flex: 1, overflow: "auto",
    display: "flex", justifyContent: "center", alignItems: "flex-start",
    padding: "12px",
    background: "#ede9e1",
    minHeight: 200,
    // ✅ FIX: Prevent the wrapper itself from scrolling during canvas drawing
    touchAction: "none",
  },
  canvas: {
    position: "absolute", top: 12, left: "50%",
    transform: "translateX(-50%)",
    display: "block",
    borderRadius: 8,
    boxShadow: "0 4px 24px rgba(0,0,0,0.18)",
    // ✅ FIX: touch-action:none on the element tells the browser not to handle
    // scroll/zoom for touches on this element — mandatory for canvas drawing
    touchAction: "none",
    userSelect: "none",
  },
  previewCanvas: {
    background: "transparent",
    // ✅ FIX: pointerEvents:none blocks ALL pointer input (mouse + touch)
    // No event handlers on this canvas means zero interference
    pointerEvents: "none",
  },
  canvasHint: {
    position: "absolute", top: "50%", left: "50%",
    transform: "translate(-50%,-50%)",
    textAlign: "center", pointerEvents: "none",
    zIndex: 5, color: "#6b7c6e",
  },
  hintText: {
    fontSize: "0.85rem", lineHeight: 1.6,
    fontStyle: "italic", whiteSpace: "pre-line",
  },
  footer: {
    display: "flex", alignItems: "center", justifyContent: "space-between",
    padding: "0.75rem 1.5rem",
    background: "#fff", borderTop: "1px solid #ede5d4",
    flexWrap: "wrap", gap: "0.5rem",
  },
  footerInfo: { display: "flex", alignItems: "center", gap: "0.5rem" },
  footerBadge: {
    fontSize: "0.7rem", color: "#6b7c6e",
    background: "#f5f0e8", padding: "3px 10px",
    borderRadius: 99, border: "1px solid #ede5d4",
    fontStyle: "italic",
  },
  footerActions: { display: "flex", gap: "0.75rem" },
  cancelBtn: {
    padding: "0.5rem 1.2rem",
    background: "transparent", border: "1px solid #ede5d4",
    borderRadius: 8, cursor: "pointer",
    fontSize: "0.82rem", fontWeight: 600, color: "#6b7c6e",
    transition: "all 0.15s",
  },
  confirmBtn: {
    padding: "0.5rem 1.5rem",
    background: "#1e2937", border: "none",
    borderRadius: 8, cursor: "pointer",
    fontSize: "0.82rem", fontWeight: 700,
    color: "#f5f0e8", letterSpacing: "0.04em",
    boxShadow: "0 4px 16px rgba(30,41,55,0.3)",
    transition: "all 0.15s",
  },
};