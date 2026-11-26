import { useState, useRef, useEffect, useCallback, useMemo } from "react";
import debounce from "lodash/debounce";
import { toast } from "react-toastify";
import "./EventFloorPlan.css";
import "./EventFloorPlanAditions.css";
import { FaCrown, FaChair, FaGift, FaDoorOpen, FaUser, FaUsers, FaChartBar, FaExclamationTriangle } from "react-icons/fa";
import { MdOutlineTableRestaurant } from "react-icons/md";
import { HiArrowUpCircle } from "react-icons/hi2";
import { GiRoundTable, GiSoundWaves, GiPartyPopper } from "react-icons/gi";
import { TbToiletPaper } from "react-icons/tb";
import { MdRotateRight, MdEdit } from "react-icons/md";
import { BsFilePdf } from "react-icons/bs";
import { FiImage } from "react-icons/fi";
import axios from "axios";
import { Link } from "react-router-dom";
import { PiWaveSineBold } from "react-icons/pi";
import { BsSquare } from "react-icons/bs";
import VenuePainter from "./VenuePainter";
import { useLanguage } from "../../contexts/LanguageContext";
import { useCurrentUser } from "../../hooks/useEventos";
import { useEventoById } from "../../hooks/useEventos";


import {
  useMesas,
  useCreateMesa,
  useUpdateMesa,
  useUpdateMesaDrag,
  useDeleteMesa,
} from "../../hooks/useMesas";

import {
  useConvidados,
  useUpdateConvidado,
} from "../../hooks/useConvidados";

const MeiaLuaIcon = () => (
  <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
    <path d="M12 4C8 4 4 8 4 12C4 16 8 20 12 20" />
    <path d="M15 7C13.5 7 12 8.5 12 10C12 11.5 13.5 13 15 13" />
  </svg>
);

const SWAPPABLE_TABLE_TYPES = [
  "MESA_RETANGULAR",
  "MESA_CIRCULAR",
  "MESA_MEIA_LUA",
  "MESA_BANQUETE",
  "MESA_SERPENTINA",
];

const ELEMENT_TYPES = {
  MESA_PRINCIPAL:  { id: "MESA_PRINCIPAL",  labelPT: "Mesa de Honra",    labelEN: "Head Table",       icon: <FaCrown />, defaultW: 220, defaultH: 80 },
  MESA_RETANGULAR: { id: "MESA_RETANGULAR", labelPT: "Mesa Retangular",  labelEN: "Rectangular Table", icon: <MdOutlineTableRestaurant />, defaultW: 180, defaultH: 80 },
  MESA_CIRCULAR:   { id: "MESA_CIRCULAR",   labelPT: "Mesa Circular",    labelEN: "Round Table",      icon: <GiRoundTable />, defaultW: 120, defaultH: 120 },
  MESA_BUFFET:     { id: "MESA_BUFFET",     labelPT: "Mesa de Buffet",   labelEN: "Buffet Table",     icon: <FaChair />, defaultW: 200, defaultH: 60 },
  MESA_SOM:        { id: "MESA_SOM",        labelPT: "Mesa de Som",      labelEN: "Sound Table",      icon: <GiSoundWaves />, defaultW: 120, defaultH: 60 },
  MESA_PRESENTES:  { id: "MESA_PRESENTES",  labelPT: "Mesa de Presentes", labelEN: "Gift Table",      icon: <FaGift />, defaultW: 140, defaultH: 60 },
  PISTA_DANCA:     { id: "PISTA_DANCA",     labelPT: "Pista de Dança",   labelEN: "Dance Floor",      icon: <GiPartyPopper />, defaultW: 200, defaultH: 180 },
  ENTRADA:         { id: "ENTRADA",         labelPT: "Entrada",          labelEN: "Entrance",         icon: <HiArrowUpCircle />, defaultW: 80, defaultH: 50 },
  WC:              { id: "WC",              labelPT: "WC",               labelEN: "Restroom",         icon: <TbToiletPaper />, defaultW: 80, defaultH: 60 },
  MESA_MEIA_LUA:   { id: "MESA_MEIA_LUA",   labelPT: "Mesa Meia-Lua",   labelEN: "Crescent Table",   icon: <MeiaLuaIcon />, defaultW: 200, defaultH: 110 },
  MESA_BANQUETE:   { id: "MESA_BANQUETE",   labelPT: "Mesa Banquete",   labelEN: "Banquet Table",    icon: <BsSquare />, defaultW: 280, defaultH: 90 },
  MESA_SERPENTINA: { id: "MESA_SERPENTINA", labelPT: "Mesa Serpentina", labelEN: "Serpentine Table", icon: <PiWaveSineBold />, defaultW: 360, defaultH: 100 },
  SALAO: {
    id: "SALAO",
    labelPT: "Delimitar Salão",
    labelEN: "Venue Boundary",
    icon: <BsSquare />,
    defaultW: 1400,
    defaultH: 900,
    isVenue: true,
  },
};

const SIDEBAR_GROUPS = [
  {
    labelPT: "Mesas",
    labelEN: "Tables",
    items: ["MESA_PRINCIPAL", "MESA_RETANGULAR", "MESA_CIRCULAR", "MESA_BUFFET", "MESA_SOM", "MESA_PRESENTES", "MESA_MEIA_LUA", "MESA_BANQUETE", "MESA_SERPENTINA"],
  },
  {
    labelPT: "Espaços",
    labelEN: "Spaces",
    items: ["SALAO", "PISTA_DANCA", "ENTRADA", "WC"],
  },
];

const getElementSize = (type, chairs = 0) => {
  if (type === "MESA_CIRCULAR") {
    const diameter = Math.max(110, 40 + chairs * 10);
    return { w: diameter, h: diameter };
  } else if (["MESA_PRINCIPAL", "MESA_RETANGULAR"].includes(type)) {
    const w = 160 + chairs * 10;
    return { w, h: 80 };
  } else if (type === "MESA_BANQUETE") {
    const w = 220 + chairs * 8;
    return { w, h: 90 };
  } else if (type === "MESA_SERPENTINA") {
    const w = Math.max(280, 100 + chairs * 18);
    return { w, h: 100 };
  } else if (type === "MESA_MEIA_LUA") {
    const w = Math.max(190, 80 + chairs * 18);
    return { w, h: Math.round(w * 0.55) };
  } else {
    const def = ELEMENT_TYPES[type];
    return { w: def.defaultW, h: def.defaultH };
  }
};

const VIRTUAL_WIDTH = 20000;
const VIRTUAL_HEIGHT = 15000;

const getGuestsForTable = (tableId, convidados) =>
  convidados.filter((c) => c.mesa_id === tableId);

const getOccupiedSeats = (tableId, convidados) =>
  getGuestsForTable(tableId, convidados).reduce((acc, c) => acc + (c.validade || 1), 0);

const getEventCoords = (e) => {
  if (e.touches && e.touches.length > 0) return { clientX: e.touches[0].clientX, clientY: e.touches[0].clientY };
  if (e.changedTouches && e.changedTouches.length > 0) return { clientX: e.changedTouches[0].clientX, clientY: e.changedTouches[0].clientY };
  return { clientX: e.clientX, clientY: e.clientY };
};

function useIsMobile() {
  const [isMobile, setIsMobile] = useState(() => window.innerWidth <= 860);
  useEffect(() => {
    const handler = () => setIsMobile(window.innerWidth <= 860);
    window.addEventListener("resize", handler);
    return () => window.removeEventListener("resize", handler);
  }, []);
  return isMobile;
}

function CircularChairs({ count, size, tableId, convidados }) {
  const radius = size / 2 + 14;
  const guests = getGuestsForTable(tableId, convidados);
  const seatSlots = [];
  guests.forEach((g) => {
    const seats = g.validade || 1;
    for (let s = 0; s < seats; s++) seatSlots.push({ guest: g, seatIndex: s, isMain: s === 0 });
  });
  return (
    <div className="chairsCircleNewMesas">
      {Array.from({ length: count }).map((_, i) => {
        const angle = (2 * Math.PI * i) / count - Math.PI / 2;
        const cx = size / 2 + radius * Math.cos(angle);
        const cy = size / 2 + radius * Math.sin(angle);
        const slot = seatSlots[i];
        const isOccupied = !!slot;
        return (
          <div key={i} className={`chairDotNewMesas ${isOccupied ? "occupied" : ""}`} style={{ left: cx, top: cy }} title={isOccupied ? (slot.isMain ? slot.guest.nome : `+1 (${slot.guest.nome})`) : ""}>
            {isOccupied && (
              <div className="chairOccupiedDot">
                {slot.isMain ? <span className="chairGuestInitial">{slot.guest.nome?.charAt(0)?.toUpperCase()}</span> : <span className="chairGuestInitial">+</span>}
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
}

function RectChairs({ count, width, height, tableId, convidados }) {
  const guests = getGuestsForTable(tableId, convidados);
  const seatSlots = [];
  guests.forEach((g) => {
    const seats = g.validade || 1;
    for (let s = 0; s < seats; s++) seatSlots.push({ guest: g, seatIndex: s, isMain: s === 0 });
  });
  const chairs = [];
  const topCount = Math.ceil(count / 2);
  const bottomCount = Math.floor(count / 2);
  for (let i = 0; i < topCount; i++) chairs.push({ x: ((i + 1) / (topCount + 1)) * width, y: -10, key: `t${i}`, slotIndex: i });
  for (let i = 0; i < bottomCount; i++) chairs.push({ x: ((i + 1) / (bottomCount + 1)) * width, y: height + 10, key: `b${i}`, slotIndex: topCount + i });
  return (
    <div className="chairsRectNewMesas">
      {chairs.map(({ x, y, key, slotIndex }) => {
        const slot = seatSlots[slotIndex];
        const isOccupied = !!slot;
        return (
          <div key={key} className={`chairRectDotNewMesas ${isOccupied ? "occupied" : ""}`} style={{ left: x, top: y }} title={isOccupied ? (slot.isMain ? slot.guest.nome : `+1 (${slot.guest.nome})`) : ""}>
            {isOccupied && <span className="chairGuestInitialRect">{slot.isMain ? slot.guest.nome?.charAt(0)?.toUpperCase() : "+"}</span>}
          </div>
        );
      })}
    </div>
  );
}

function BanqueteChairs({ count, width, height, tableId, convidados }) {
  const guests = getGuestsForTable(tableId, convidados);
  const seatSlots = [];
  guests.forEach((g) => {
    const seats = g.validade || 1;
    for (let s = 0; s < seats; s++) seatSlots.push({ guest: g, seatIndex: s, isMain: s === 0 });
  });
  const cx = width / 2;
  const cy = height / 2;
  const rx = width / 2 + 16;
  const ry = height / 2 + 16;
  return (
    <div className="chairsCircleNewMesas">
      {Array.from({ length: count }).map((_, i) => {
        const angle = (2 * Math.PI * i) / count - Math.PI / 2;
        const x = cx + rx * Math.cos(angle);
        const y = cy + ry * Math.sin(angle);
        const slot = seatSlots[i];
        const isOccupied = !!slot;
        return (
          <div key={i} className={`chairDotNewMesas ${isOccupied ? "occupied" : ""}`} style={{ left: x, top: y }} title={isOccupied ? (slot.isMain ? slot.guest.nome : `+1 (${slot.guest.nome})`) : ""}>
            {isOccupied && (
              <div className="chairOccupiedDot">
                <span className="chairGuestInitial">{slot.isMain ? slot.guest.nome?.charAt(0)?.toUpperCase() : "+"}</span>
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
}

function SerpentinaChairs({ count, width, height, tableId, convidados }) {
  const guests = getGuestsForTable(tableId, convidados);
  const seatSlots = [];
  guests.forEach((g) => {
    const seats = g.validade || 1;
    for (let s = 0; s < seats; s++) seatSlots.push({ guest: g, seatIndex: s, isMain: s === 0 });
  });
  const AMPLITUDE_FACTOR = 0.40;
  const OFFSET = 34;
  const chairPositions = useMemo(() => {
    const positions = [];
    const topCount = Math.ceil(count / 2);
    const botCount = Math.floor(count / 2);
    const xStart = width * 0.05;
    const xEnd = width * 0.95;
    const yCenter = height * 0.5;
    const amplitude = height * AMPLITUDE_FACTOR;
    for (let i = 0; i < topCount; i++) {
      const t = (i + 0.5) / topCount;
      const x = xStart + t * (xEnd - xStart);
      const waveY = yCenter + Math.sin(t * Math.PI * 2) * amplitude;
      positions.push({ x: x - 6, y: waveY - OFFSET - 6, key: `st${i}`, slotIndex: i });
    }
    for (let i = 0; i < botCount; i++) {
      const t = (i + 0.5) / botCount;
      const x = xStart + t * (xEnd - xStart);
      const waveY = yCenter + Math.sin(t * Math.PI * 2) * amplitude;
      positions.push({ x: x - 6, y: waveY + OFFSET - 6, key: `sb${i}`, slotIndex: topCount + i });
    }
    return positions;
  }, [count, width, height]);
  return (
    <div style={{ position: "absolute", inset: 0 }}>
      <SerpentinaShape width={width} height={height} amplitudeFactor={AMPLITUDE_FACTOR} />
      {chairPositions.map(({ x, y, key, slotIndex }) => {
        const slot = seatSlots[slotIndex];
        const isOccupied = !!slot;
        return (
          <div key={key} className={`chairRectDotNewMesas ${isOccupied ? "occupied" : ""}`} style={{ position: "absolute", left: x, top: y, transition: "all 0.3s ease" }} title={isOccupied ? (slot.isMain ? slot.guest.nome : `+1 (${slot.guest.nome})`) : ""}>
            {isOccupied && <span className="chairGuestInitialRect">{slot.isMain ? slot.guest.nome?.charAt(0)?.toUpperCase() : "+"}</span>}
          </div>
        );
      })}
    </div>
  );
}

function SerpentinaShape({ width, height, amplitudeFactor }) {
  const xStart = width * 0.05;
  const xEnd = width * 0.95;
  const yCenter = height * 0.5;
  const amplitude = height * amplitudeFactor;
  const points = [];
  for (let i = 0; i <= 80; i++) {
    const t = i / 80;
    const x = xStart + t * (xEnd - xStart);
    const y = yCenter + Math.sin(t * Math.PI * 2) * amplitude;
    points.push(`${x},${y}`);
  }
  const dPath = `M ${points.join(" L ")}`;
  return (
    <svg width={width} height={height} style={{ position: "absolute", inset: 0, overflow: "visible", pointerEvents: "none" }}>
      <defs>
        <linearGradient id="serpGrad" x1="0%" y1="0%" x2="100%" y2="0%">
          <stop offset="0%" stopColor="#ffffff" />
          <stop offset="50%" stopColor="#ffffff" />
          <stop offset="100%" stopColor="#ffffff" />
        </linearGradient>
        <filter id="serpShadow" x="-30%" y="-30%" width="160%" height="160%">
          <feGaussianBlur in="SourceAlpha" stdDeviation="5" />
          <feOffset dx="3" dy="5" result="offsetblur" />
          <feComponentTransfer><feFuncA type="linear" slope="0.4" /></feComponentTransfer>
          <feMerge><feMergeNode /><feMergeNode in="SourceGraphic" /></feMerge>
        </filter>
      </defs>
      <path d={dPath} fill="none" stroke="#000000" strokeWidth="30" strokeLinecap="round" filter="url(#serpShadow)" style={{ opacity: 1 }} />
      <path d={dPath} fill="none" stroke="#000000" strokeWidth="49" strokeLinecap="round" strokeLinejoin="round" />
      <path d={dPath} fill="none" stroke="url(#serpGrad)" strokeWidth="48" strokeLinecap="round" strokeLinejoin="round" />
      <path d={dPath} fill="none" stroke="#fff" strokeWidth="40" strokeOpacity="0.25" strokeLinecap="round" />
    </svg>
  );
}

function MeiaLuaChairs({ count, width, height, tableId, convidados }) {
  const guests = getGuestsForTable(tableId, convidados);
  const seatSlots = [];
  guests.forEach((g) => {
    const seats = g.validade || 1;
    for (let s = 0; s < seats; s++) seatSlots.push({ guest: g, seatIndex: s, isMain: s === 0 });
  });
  const chairs = [];
  const scaleX = (width / 500) * 0.60;
  const scaleY = height / 380;
  const topCx = 360 * scaleX;
  const topCy = 220 * scaleY;
  const botCx = 170 * scaleX;
  const botCy = 220 * scaleY;
  const rx = 190 * scaleX;
  const ry = 133 * scaleY;
  const offset = 1.25;
  for (let i = 0; i < count; i++) {
    const isTopArc = i < Math.ceil(count / 2);
    const countInArc = isTopArc ? Math.ceil(count / 2) : Math.floor(count / 2);
    const indexInArc = isTopArc ? i : i - Math.ceil(count / 2);
    const t = indexInArc / Math.max(countInArc - 1, 1);
    let x, y;
    if (isTopArc) {
      const angle = Math.PI + t * Math.PI;
      x = topCx + rx * offset * Math.cos(angle);
      y = topCy + ry * offset * Math.sin(angle);
    } else {
      const angle = Math.PI - t * Math.PI;
      x = botCx + rx * offset * Math.cos(angle);
      y = botCy + ry * offset * Math.sin(angle);
    }
    chairs.push({ x, y, key: `ml${i}`, slotIndex: i });
  }
  return (
    <div className="chairsCircleNewMesas" style={{ pointerEvents: "none", position: "absolute", inset: 0, zIndex: "40" }}>
      {chairs.map(({ x, y, key, slotIndex }) => {
        const slot = seatSlots[slotIndex];
        const isOccupied = !!slot;
        return (
          <div key={key} className={`chairDotNewMesas ${isOccupied ? "occupied" : ""}`} style={{ left: `${x}px`, top: `${y}px`, transform: "translate(-50%, -50%)" }} title={isOccupied ? (slot.isMain ? slot.guest.nome : `+1 (${slot.guest.nome})`) : ""}>
            {isOccupied && (
              <div className="chairOccupiedDot">
                <span className="chairGuestInitial">{slot.isMain ? slot.guest.nome?.charAt(0)?.toUpperCase() : "+"}</span>
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
}

function MeiaLuaShape({ width, height }) {
  const scaleX = (width / 500) * 0.60;
  const scaleY = height / 380;
  const topCx = 360 * scaleX;
  const topCy = 220 * scaleY;
  const botCx = 170 * scaleX;
  const botCy = 220 * scaleY;
  const rx = 190 * scaleX;
  const ry = 150 * scaleY;
  const outerOffset = 1.08;
  const innerOffset = 0.62;
  const buildArc = (cx, cy, reverse = false) => {
    const outer = [];
    const inner = [];
    const steps = 80;
    for (let i = 0; i <= steps; i++) {
      const t = i / steps;
      const angle = reverse ? Math.PI - t * Math.PI : Math.PI + t * Math.PI;
      outer.push(`${cx + rx * outerOffset * Math.cos(angle)},${cy + ry * outerOffset * Math.sin(angle)}`);
      inner.push(`${cx + rx * innerOffset * Math.cos(angle)},${cy + ry * innerOffset * Math.sin(angle)}`);
    }
    inner.reverse();
    return `M ${outer[0]} L ${outer.slice(1).join(" L ")} L ${inner[0]} L ${inner.slice(1).join(" L ")} Z`;
  };
  const topPath = buildArc(topCx, topCy, false);
  const bottomPath = buildArc(botCx, botCy, true);
  return (
    <svg width={width} height={height} style={{ position: "absolute", inset: 0, overflow: "visible", pointerEvents: "none" }}>
      <defs>
        <linearGradient id="meiaLuaGrad" x1="0%" y1="0%" x2="100%" y2="0%">
          <stop offset="0%" stopColor="#ffffff" />
          <stop offset="50%" stopColor="#ffffff" />
          <stop offset="100%" stopColor="#ffffff" />
        </linearGradient>
        <filter id="meiaLuaShadow" x="-30%" y="-30%" width="160%" height="160%">
          <feGaussianBlur in="SourceAlpha" stdDeviation="5" />
          <feOffset dx="3" dy="5" result="offsetblur" />
          <feComponentTransfer><feFuncA type="linear" slope="0.4" /></feComponentTransfer>
          <feMerge><feMergeNode /><feMergeNode in="SourceGraphic" /></feMerge>
        </filter>
      </defs>
      <path d={topPath} fill="#000" opacity="0.18" filter="url(#meiaLuaShadow)" />
      <path d={bottomPath} fill="#000" opacity="0.18" filter="url(#meiaLuaShadow)" />
      <path d={topPath} fill="#000000" />
      <path d={bottomPath} fill="#000000" />
      <path d={topPath} fill="url(#meiaLuaGrad)" />
      <path d={bottomPath} fill="url(#meiaLuaGrad)" />
      <path d={topPath} fill="#ffffff" opacity="0.18" />
      <path d={bottomPath} fill="#ffffff" opacity="0.18" />
    </svg>
  );
}

function VenueBoundary({ el, isSelected, onSelect, onDragStart, onResizeStart, isResizing, locked, onToggleLock }) {
  const { x, y, w, h, name, svgPath, canvasW, canvasH, pathOffsetX = 0, pathOffsetY = 0 } = el;
  const handleMouseDown = (e) => {
    if (locked) return;
    e.stopPropagation();
    if (e.target.closest(".resizeHandle")) return;
    onDragStart(e, el.id);
  };
  const handleTouchStart = (e) => {
    if (locked) return;
    e.stopPropagation();
    if (e.target.closest(".resizeHandle")) return;
    onSelect(el.id);
    onDragStart(e, el.id);
  };
  const handleClick = (e) => {
    if (locked) return;
    e.stopPropagation();
    onSelect(el.id);
  };
  return (
    <div
      className={`venueBoundaryNewMesas${isSelected && !locked ? " selectedNewMesas" : ""}${isResizing ? " resizing" : ""}${locked ? " venueLocked" : ""}`}
      style={{ left: x, top: y, width: w, height: h, zIndex: 0, background: "transparent", border: "none", boxShadow: "none", cursor: locked ? "default" : "move" }}
      onClick={handleClick}
      onMouseDown={handleMouseDown}
      onTouchStart={handleTouchStart}
    >
      {svgPath ? (
        <svg width={w} height={h} viewBox={`${pathOffsetX} ${pathOffsetY} ${(canvasW || w) - pathOffsetX * 2} ${(canvasH || h) - pathOffsetY * 2}`} style={{ position: "absolute", inset: 0, overflow: "visible", pointerEvents: "none" }}>
          <defs>
            <filter id="venueShadow">
              <feGaussianBlur in="SourceAlpha" stdDeviation="6" />
              <feOffset dx="3" dy="5" result="offsetblur" />
              <feComponentTransfer><feFuncA type="linear" slope="0.25" /></feComponentTransfer>
              <feMerge><feMergeNode /><feMergeNode in="SourceGraphic" /></feMerge>
            </filter>
          </defs>
          <path d={svgPath} fill="rgba(30,41,55,0.07)" stroke="none" filter="url(#venueShadow)" />
          <path d={svgPath} fill={locked ? "rgba(240,235,225,0.60)" : "rgba(248,246,241,0.55)"} stroke={locked ? "#7a8a7a" : "#1e2937"} strokeWidth="5" strokeLinejoin="round" strokeLinecap="round" />
          <path d={svgPath} fill="none" stroke={locked ? "rgba(120,140,120,0.25)" : "rgba(181,146,58,0.35)"} strokeWidth="2" strokeDasharray="8 6" />
        </svg>
      ) : (
        <div style={{ position: "absolute", inset: 0, border: `5px solid ${locked ? "#7a8a7a" : "#1e2937"}`, borderRadius: 8, background: locked ? "rgba(240,235,225,0.5)" : "rgba(248,246,241,0.4)" }} />
      )}
      <div style={{ position: "absolute", top: -32, left: 12, background: locked ? "#5a6a5a" : "#1e2937", color: "#f5f0e8", padding: "3px 12px", borderRadius: 4, fontSize: "0.85rem", fontWeight: 600, whiteSpace: "nowrap", boxShadow: "0 2px 8px rgba(0,0,0,0.3)", pointerEvents: "none", display: "flex", alignItems: "center", gap: "6px", transition: "background 0.2s" }}>
        {locked && <span style={{ fontSize: "0.75rem", opacity: 0.9 }}>🔒</span>}
        {name || "Salão Principal"}
      </div>
      <button className="venueLockBtn" onClick={(e) => { e.stopPropagation(); onToggleLock(e); }} onMouseDown={(e) => e.stopPropagation()} title={locked ? "Desbloquear salão" : "Bloquear salão"} style={{ position: "absolute", top: -36, left: (name || "Salão Principal").length * 8 + 48 }}>
        {locked ? "🔒" : "🔓"}
      </button>
      <div className="venueDimBadge">{Math.round(w)} × {Math.round(h)}</div>
      {locked && (
        <div className="venueLockedOverlay">
          <span className="venueLockedHint">🔒 Bloqueado</span>
        </div>
      )}
      {isSelected && !locked && (
        <>
          <div className="resizeHandle corner nw" onMouseDown={(e) => { e.stopPropagation(); onResizeStart(e, el.id, "nw");}}onTouchStart={(e) => { e.stopPropagation(); e.preventDefault(); onResizeStart(e, el.id, "nw"); }}><div className="rh-icon" /></div>
          <div className="resizeHandle corner ne" onMouseDown={(e) => { e.stopPropagation(); onResizeStart(e, el.id, "ne"); }}onTouchStart={(e) => { e.stopPropagation(); e.preventDefault(); onResizeStart(e, el.id, "ne"); }}><div className="rh-icon" /></div>
          <div className="resizeHandle corner sw" onMouseDown={(e) => { e.stopPropagation(); onResizeStart(e, el.id, "sw"); }}onTouchStart={(e) => { e.stopPropagation(); e.preventDefault(); onResizeStart(e, el.id, "sw"); }}><div className="rh-icon" /></div>
          <div className="resizeHandle corner se" onMouseDown={(e) => { e.stopPropagation(); onResizeStart(e, el.id, "se"); }}onTouchStart={(e) => { e.stopPropagation(); e.preventDefault(); onResizeStart(e, el.id, "se"); }}><div className="rh-icon" /></div>
          <div className="resizeHandle edge n" onMouseDown={(e) => { e.stopPropagation(); onResizeStart(e, el.id, "n"); }}onTouchStart={(e) => { e.stopPropagation(); e.preventDefault(); onResizeStart(e, el.id, "n"); }} />
          <div className="resizeHandle edge s" onMouseDown={(e) => { e.stopPropagation(); onResizeStart(e, el.id, "s"); }} onTouchStart={(e) => { e.stopPropagation(); e.preventDefault(); onResizeStart(e, el.id, "s"); }}/>
          <div className="resizeHandle edge w" onMouseDown={(e) => { e.stopPropagation(); onResizeStart(e, el.id, "w"); }}onTouchStart={(e) => { e.stopPropagation(); e.preventDefault(); onResizeStart(e, el.id, "w"); }} />
          <div className="resizeHandle edge e" onMouseDown={(e) => { e.stopPropagation(); onResizeStart(e, el.id, "e"); }} onTouchStart={(e) => { e.stopPropagation(); e.preventDefault(); onResizeStart(e, el.id, "e"); }}/>
        </>
      )}
    </div>
  );
}

function FloorElement({ el, isSelected, isMultiSelected, onSelect, onMultiToggle, onDragStart, onRotateStart, onResizeStart, isResizing, onEditMobile, language, convidados, isMobile, locked, onToggleLock }) {
  const { type, x, y, w, h, name, chairs, rotation = 0 } = el;
  const def = ELEMENT_TYPES[type];
  const displayName = name || (language === "pt" ? def.labelPT : def.labelEN);
  const cssClass = {
    MESA_PRINCIPAL:  "mesaPrincipalNewMesas",
    MESA_RETANGULAR: "mesaRetangularNewMesas",
    MESA_CIRCULAR:   "mesaCircularNewMesas",
    MESA_BUFFET:     "mesaBuffetNewMesas",
    MESA_SOM:        "mesaSomNewMesas",
    MESA_PRESENTES:  "mesaPresentesNewMesas",
    PISTA_DANCA:     "pistaDancaNewMesas",
    ENTRADA:         "entradaNewMesas",
    WC:              "wcNewMesas",
    MESA_MEIA_LUA:   "mesaMeiaLuaNewMesas",
    MESA_BANQUETE:   "mesaBanqueteNewMesas",
    MESA_SERPENTINA: "mesaSerpentinaNewMesas",
  }[type];

  if (el.type === "SALAO") {
    return (
      <VenueBoundary
        el={el}
        isSelected={isSelected}
        onSelect={onSelect}
        onDragStart={onDragStart}
        onResizeStart={onResizeStart}
        isResizing={isResizing}
        locked={locked}
        onToggleLock={onToggleLock}
      />
    );
  }

  const isCircular   = type === "MESA_CIRCULAR";
  const isRect       = ["MESA_PRINCIPAL", "MESA_RETANGULAR"].includes(type);
  const isMeiaLua    = type === "MESA_MEIA_LUA";
  const isBanquete   = type === "MESA_BANQUETE";
  const isSerpentina = type === "MESA_SERPENTINA";
  const hasSeating   = isCircular || isRect || isMeiaLua || isBanquete || isSerpentina;
  const occupied     = hasSeating ? getOccupiedSeats(el.id, convidados) : 0;
  const isFull       = hasSeating && chairs > 0 && occupied >= chairs;

  const handlePointerDown = (e) => {
    e.stopPropagation();
    if (e.type === "touchstart") e.preventDefault();
    if (!e.shiftKey) onSelect(el.id);
    onDragStart(e, el.id);
  };

  return (
    <div
      className={`elementNewMesas ${cssClass}${isSelected ? " selectedNewMesas" : ""}${isMultiSelected ? " multiSelectedNewMesas" : ""}${isFull ? " tableFullNewMesas" : ""}`}
      style={{ left: x, top: y, width: w, height: h, transform: `rotate(${rotation}deg)`, zIndex: isSelected ? 50 : isMultiSelected ? 49 : 1, touchAction: "none" }}
onClick={(e) => {
  e.stopPropagation();
  if (e.shiftKey) {
    onMultiToggle(el.id);
  } else {
    onSelect(el.id);
  }
}}
onMouseDown={(e) => {
  e.stopPropagation();
  onDragStart(e, el.id);
}}
onTouchStart={(e) => { handlePointerDown(e); }}
    >
      {isCircular   && chairs > 0 && <CircularChairs count={chairs} size={w} tableId={el.id} convidados={convidados} />}
      {isRect       && chairs > 0 && <RectChairs count={chairs} width={w} height={h} tableId={el.id} convidados={convidados} />}
      {isMeiaLua    && chairs > 0 && <MeiaLuaChairs count={chairs} width={w} height={h} tableId={el.id} convidados={convidados} />}
      {isBanquete   && chairs > 0 && <BanqueteChairs count={chairs} width={w} height={h} tableId={el.id} convidados={convidados} />}
      {isSerpentina && chairs > 0 && <SerpentinaChairs count={chairs} width={w} height={h} tableId={el.id} convidados={convidados} />}
      {isSerpentina && chairs === 0 && <SerpentinaShape width={w} height={h} />}
      {isMeiaLua && <MeiaLuaShape width={w} height={h} />}
      <span className="elementIconNewMesas">{def.icon}</span>
      <span className="elementLabelNewMesas">{displayName}</span>
      {hasSeating && chairs > 0 && (
        <span className={`elementSubLabelNewMesas ${isFull ? "labelFull" : ""}`}>
          {occupied}/{chairs} {language === "pt" ? "lugares" : "seats"}
        </span>
      )}
      {isFull && <span className="tableFullBadge">{language === "pt" ? "LOTADA" : "FULL"}</span>}
      {isSelected && (
        <>
          <div
            className="rotateHandleNewMesas"
            onMouseDown={(e) => { e.stopPropagation(); onRotateStart(e, el.id); }}
            onTouchStart={(e) => { e.stopPropagation(); e.preventDefault(); onRotateStart(e, el.id); }}
            title={language === "pt" ? "Rodar mesa" : "Rotate table"}
            style={{ touchAction: "none" }}
          >
            <MdRotateRight size={18} />
          </div>

          {isMobile && (
               <div
              className="editHandleNewMesas"
              onClick={(e)=>{e.stopPropagation(); onEditMobile(el); }}
              onMouseDown={(e) => { e.stopPropagation(); onEditMobile(el);  }}
              onTouchStart={(e) => { e.stopPropagation(); e.preventDefault(); onEditMobile(el); }}
              title={language === "pt" ? "Editar mesa" : "Edit table"}
              style={{ touchAction: "none" }}
            >
              <MdEdit size={18} />
            </div>
          )}
         
           
          
        </>
      )}
    </div>
  );
}

function MobilePropertiesModal({ element, onChange, onDelete, onClose, language, onOpenAllocation, convidados }) {
  if (!element) return null;
  const def = ELEMENT_TYPES[element.type];
  const hasChairs = ["MESA_PRINCIPAL", "MESA_RETANGULAR", "MESA_CIRCULAR", "MESA_MEIA_LUA", "MESA_BANQUETE", "MESA_SERPENTINA"].includes(element.type);
  const displayName = language === "pt" ? def.labelPT : def.labelEN;
  const occupied = hasChairs ? getOccupiedSeats(element.id, convidados) : 0;
  return (
    <div className="sdb-backdrop" onClick={onClose}>
      <div className="modalNewMesas" onClick={(e) => e.stopPropagation()} style={{ maxWidth: 420, width: "92vw" }}>
        <div className="modalHeaderNewMesas">
          <div className="modalTitleGroupNewMesas">
            <span className="modalIconNewMesas">{def.icon}</span>
            <div><h2 className="modalTitleNewMesas">{displayName}</h2></div>
          </div>
          <button className="modalCloseBtnNewMesas" onClick={onClose}>✕</button>
        </div>
        <div className="modalBodyNewMesas" style={{ padding: "1rem" }}>
          {SWAPPABLE_TABLE_TYPES.includes(element.type) && (
            <div className="panelFieldNewMesas">
              <label className="panelLabelNewMesas">{language === "pt" ? "Tipo de Mesa" : "Table Type"}</label>
              <select className="panelInputNewMesas" value={element.type} onChange={(e) => onChange({ type: e.target.value })} style={{ cursor: "pointer" }}>
                {SWAPPABLE_TABLE_TYPES.map((typeId) => {
                  const d = ELEMENT_TYPES[typeId];
                  return <option key={typeId} value={typeId}>{language === "pt" ? d.labelPT : d.labelEN}</option>;
                })}
              </select>
            </div>
          )}
          <div className="panelFieldNewMesas">
            <label className="panelLabelNewMesas">{language === "pt" ? "Nome da Mesa" : "Table Name"}</label>
            <input className="panelInputNewMesas" value={element.name || ""} onChange={(e) => onChange({ name: e.target.value })} placeholder={displayName} />
          </div>
          {hasChairs && (
            <>
              <div className="panelFieldNewMesas" style={{ marginTop: "0.75rem" }}>
                <label className="panelLabelNewMesas">{language === "pt" ? "Nº de Cadeiras" : "Number of Seats"}</label>
                <div className="panelRangeRowNewMesas">
                  <input type="range" className="panelRangeNewMesas" min="2" max="100" value={element.chairs || 4} onChange={(e) => onChange({ chairs: Number(e.target.value) })} />
                  <input type="number" className="panelInputNewMesas" style={{ width: "80px" }} min="2" max="100" value={element.chairs || 4} onChange={(e) => onChange({ chairs: Number(e.target.value) })} />
                </div>
              </div>
              <div className="panelOccupancyBarWrapper" style={{ marginTop: "0.5rem" }}>
                <div className="panelOccupancyBar">
                  <div className="panelOccupancyFill" style={{ width: `${Math.min(100, (occupied / (element.chairs || 1)) * 100)}%` }} />
                </div>
                <span className="panelOccupancyLabel">{occupied}/{element.chairs || 0} {language === "pt" ? "ocupados" : "occupied"}</span>
              </div>
              <button className="panelAllocateBtnNewMesas" style={{ marginTop: "0.75rem", width: "100%" }} onClick={() => { onClose(); onOpenAllocation(element); }}>
                <FaUsers style={{ marginRight: 6 }} />
                {language === "pt" ? "Gerir Convidados" : "Manage Guests"}
              </button>
            </>
          )}
          <div className="panelDividerNewMesas" style={{ margin: "0.75rem 0" }} />
          <div className="panelFieldNewMesas">
            <label className="panelLabelNewMesas">{language === "pt" ? "Rotação (°)" : "Rotation (°)"}</label>
            <div className="panelRangeRowNewMesas">
              <input type="range" className="panelRangeNewMesas" min="0" max="360" value={element.rotation || 0} onChange={(e) => onChange({ rotation: Number(e.target.value) })} />
              <input type="number" className="panelInputNewMesas" style={{ width: "80px" }} min="0" max="360" value={element.rotation || 0} onChange={(e) => onChange({ rotation: Number(e.target.value) })} />
            </div>
          </div>
          <div className="panelDividerNewMesas" style={{ margin: "0.75rem 0" }} />
          <button className="panelDeleteBtnNewMesas" style={{ width: "100%" }} onClick={() => { onDelete(); onClose(); }}>
            🗑 {language === "pt" ? "Remover Elemento" : "Delete Element"}
          </button>
        </div>
      </div>
    </div>
  );
}

function GuestAllocationModal({ table, convidados, onClose, onAssign, onUnassign, language }) {
  const [search, setSearch] = useState("");
  const [showOnlyUnassigned, setShowOnlyUnassigned] = useState(false);
  if (!table) return null;
  const def = ELEMENT_TYPES[table.type];
  const tableName = table.name || (language === "pt" ? def?.labelPT : def?.labelEN);
  const occupied = getOccupiedSeats(table.id, convidados);
  const remaining = table.chairs - occupied;
  const tableGuests = getGuestsForTable(table.id, convidados);
  const unassignedGuests = convidados.filter((c) => c.mesa_id !== table.id && c.status !== "Rejeitado");
  const filteredUnassigned = unassignedGuests
    .filter((c) => !showOnlyUnassigned || c.mesa_id == null)
    .filter((c) => c.nome?.toLowerCase().includes(search.toLowerCase()));
  const canAssign = (guest) => (guest.validade || 1) <= remaining;
  return (
    <div className="sdb-backdrop" onClick={onClose}>
      <div className="modalNewMesas" onClick={(e) => e.stopPropagation()}>
        <div className="modalHeaderNewMesas">
          <div className="modalTitleGroupNewMesas">
            <span className="modalIconNewMesas">{def?.icon}</span>
            <div>
              <h2 className="modalTitleNewMesas">{tableName}</h2>
              <p className="modalSubtitleNewMesas">
                <span className={`seatBadge ${occupied >= table.chairs ? "full" : occupied > 0 ? "partial" : "empty"}`}>
                  {occupied}/{table.chairs} {language === "pt" ? "lugares ocupados" : "seats occupied"}
                </span>
              </p>
            </div>
          </div>
          <button className="modalCloseBtnNewMesas" onClick={onClose}>✕</button>
        </div>
        <div className="modalBodyNewMesas">
          <div className="modalSectionNewMesas">
            <h3 className="modalSectionTitleNewMesas"><FaUsers style={{ marginRight: 6 }} />{language === "pt" ? "Convidados Nesta Mesa" : "Guests at This Table"}</h3>
            {tableGuests.length === 0 ? (
              <p className="modalEmptyTextNewMesas">{language === "pt" ? "Nenhum convidado alocado" : "No guests allocated"}</p>
            ) : (
              <div className="guestListNewMesas">
                {tableGuests.map((g) => (
                  <div key={g.id} className="guestRowNewMesas assigned">
                    <div className="guestAvatarNewMesas">{g.nome?.charAt(0)?.toUpperCase()}</div>
                    <div className="guestInfoNewMesas">
                      <span className="guestNameNewMesas">{g.nome}</span>
                      <span className="guestMetaNewMesas">
                        {g.validade > 1 ? `${g.validade} ${language === "pt" ? "pessoas" : "people"}` : `1 ${language === "pt" ? "pessoa" : "person"}`}
                        {g.status === "Confirmado" && <span className="statusDot confirmed">✓</span>}
                      </span>
                    </div>
                    <button className="guestActionBtnNewMesas remove" onClick={() => onUnassign(g)} title={language === "pt" ? "Remover da mesa" : "Remove from table"}>✕</button>
                  </div>
                ))}
              </div>
            )}
          </div>
          <div className="modalSectionNewMesas">
            <h3 className="modalSectionTitleNewMesas">
              <FaUser style={{ marginRight: 6 }} />
              {language === "pt" ? "Adicionar Convidado" : "Add Guest"}
              {remaining <= 0 && <span className="fullWarningBadge">{language === "pt" ? "Mesa Cheia" : "Table Full"}</span>}
            </h3>
            {remaining > 0 && (
              <>
                <input className="modalSearchNewMesas" placeholder={language === "pt" ? "Pesquisar convidado..." : "Search guest..."} value={search} onChange={(e) => setSearch(e.target.value)} autoFocus />
                <button
                  onClick={() => setShowOnlyUnassigned((v) => !v)}
                  style={{ marginTop: "0.5rem", padding: "4px 12px", borderRadius: 20, border: `2px solid ${showOnlyUnassigned ? "#000000" : "#ccc"}`, background: showOnlyUnassigned ? "#000000" : "transparent", color: showOnlyUnassigned ? "#f5f0e8" : "#666", fontSize: "0.78rem", fontWeight: 600, cursor: "pointer", transition: "all 0.15s" }}
                >
                  {showOnlyUnassigned ? (language === "pt" ? "✓ Sem mesa" : "✓ Without table") : (language === "pt" ? "Sem mesa" : "Without table")}
                  <span style={{ marginLeft: 6, background: showOnlyUnassigned ? "rgba(255,255,255,0.2)" : "#eee", color: showOnlyUnassigned ? "#fff" : "#444", borderRadius: 10, padding: "1px 7px", fontSize: "0.72rem" }}>
                    {convidados.filter((c) => c.mesa_id == null && c.status !== "Rejeitado").length}
                  </span>
                </button>
              </>
            )}
            <div className="guestListNewMesas scrollable">
              {remaining > 0 ? (
                filteredUnassigned.length === 0 ? (
                  <p className="modalEmptyTextNewMesas">{language === "pt" ? "Nenhum convidado disponível" : "No guests available"}</p>
                ) : (
                  filteredUnassigned.map((g) => {
                    const fits = canAssign(g);
                    return (
                      <div key={g.id} className={`guestRowNewMesas ${!fits ? "disabled" : ""}`}>
                        <div className="guestAvatarNewMesas">{g.nome?.charAt(0)?.toUpperCase()}</div>
                        <div className="guestInfoNewMesas">
                          <span className="guestNameNewMesas">{g.nome}</span>
                          <span className="guestMetaNewMesas">
                            {g.validade > 1 ? `${g.validade} ${language === "pt" ? "pessoas" : "people"}` : `1 ${language === "pt" ? "pessoa" : "person"}`}
                            {g.mesa_name && <span className="currentMesaTag">{language === "pt" ? "Em: " : "At: "}{g.mesa_name}</span>}
                            {g.status === "Confirmado" && <span className="statusDot confirmed">✓</span>}
                          </span>
                        </div>
                        <button className="guestActionBtnNewMesas add" disabled={!fits} onClick={() => fits && onAssign(g, table)}>+</button>
                      </div>
                    );
                  })
                )
              ) : null}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

function PropertiesPanel({ element, onChange, onDelete, onClose, language, onOpenAllocation, convidados }) {
  if (!element) return <aside />;
  const def = ELEMENT_TYPES[element.type];
  const hasChairs = ["MESA_PRINCIPAL", "MESA_RETANGULAR", "MESA_CIRCULAR", "MESA_MEIA_LUA", "MESA_BANQUETE", "MESA_SERPENTINA"].includes(element.type);
  const displayName = language === "pt" ? def.labelPT : def.labelEN;
  const occupied = hasChairs ? getOccupiedSeats(element.id, convidados) : 0;
  return (
    <aside className="panelNewMesas">
      <div className="panelHeaderNewMesas">
        <span className="panelTitleNewMesas">{def.icon} {displayName}</span>
        <button className="panelCloseNewMesas" onClick={onClose}>✕</button>
      </div>
      <div className="panelBodyNewMesas">
        {SWAPPABLE_TABLE_TYPES.includes(element.type) && (
          <div className="panelFieldNewMesas">
            <label className="panelLabelNewMesas">{language === "pt" ? "Tipo de Mesa" : "Table Type"}</label>
            <select className="panelInputNewMesas" value={element.type} onChange={(e) => onChange({ type: e.target.value })} style={{ cursor: "pointer" }}>
              {SWAPPABLE_TABLE_TYPES.map((typeId) => {
                const d = ELEMENT_TYPES[typeId];
                return <option key={typeId} value={typeId}>{language === "pt" ? d.labelPT : d.labelEN}</option>;
              })}
            </select>
          </div>
        )}
        <div className="panelFieldNewMesas">
          <label className="panelLabelNewMesas">{language === "pt" ? "Nome da Mesa" : "Table Name"}</label>
          <input className="panelInputNewMesas" value={element.name || ""} onChange={(e) => onChange({ name: e.target.value })} placeholder={displayName} />
        </div>
        {hasChairs && (
          <>
            <div className="panelFieldNewMesas">
              <label className="panelLabelNewMesas">{language === "pt" ? "Nº de Cadeiras" : "Number of Seats"}</label>
              <div className="panelRangeRowNewMesas">
                <input type="range" className="panelRangeNewMesas" min="2" max="100" value={element.chairs || 4} onChange={(e) => onChange({ chairs: Number(e.target.value) })} />
                <input type="number" className="panelInputNewMesas" style={{ width: "80px" }} min="2" max="100" value={element.chairs || 4} onChange={(e) => onChange({ chairs: Number(e.target.value) })} />
              </div>
            </div>
            <div className="panelOccupancyBarWrapper">
              <div className="panelOccupancyBar">
                <div className="panelOccupancyFill" style={{ width: `${Math.min(100, (occupied / (element.chairs || 1)) * 100)}%` }} />
              </div>
              <span className="panelOccupancyLabel">{occupied}/{element.chairs || 0} {language === "pt" ? "ocupados" : "occupied"}</span>
            </div>
            <button className="panelAllocateBtnNewMesas" onClick={() => onOpenAllocation(element)}>
              <FaUsers style={{ marginRight: 6 }} />
              {language === "pt" ? "Gerir Convidados" : "Manage Guests"}
            </button>
          </>
        )}
        <div className="panelDividerNewMesas" />
        <div className="panelFieldNewMesas">
          <label className="panelLabelNewMesas">{language === "pt" ? "Rotação (°)" : "Rotation (°)"}</label>
          <div className="panelRangeRowNewMesas">
            <input type="range" className="panelRangeNewMesas" min="0" max="360" value={element.rotation || 0} onChange={(e) => onChange({ rotation: Number(e.target.value) })} />
            <input type="number" className="panelInputNewMesas" style={{ width: "80px" }} min="0" max="360" value={element.rotation || 0} onChange={(e) => onChange({ rotation: Number(e.target.value) })} />
          </div>
        </div>
        <div className="panelDividerNewMesas" />
        <button className="panelDeleteBtnNewMesas" onClick={onDelete}>
          🗑 {language === "pt" ? "Remover Elemento" : "Delete Element"}
        </button>
      </div>
    </aside>
  );
}

function ReportPanel({ elements, convidados, language, onClose }) {
  const [reportFilter, setReportFilter] = useState("all");
  const seatingTables = elements.filter((el) => ["MESA_PRINCIPAL", "MESA_RETANGULAR", "MESA_CIRCULAR", "MESA_MEIA_LUA", "MESA_BANQUETE", "MESA_SERPENTINA"].includes(el.type));
  const totalSeats    = seatingTables.reduce((a, t) => a + (t.chairs || 0), 0);
  const totalOccupied = seatingTables.reduce((a, t) => a + getOccupiedSeats(t.id, convidados), 0);
  const fullTables    = seatingTables.filter((t) => getOccupiedSeats(t.id, convidados) >= (t.chairs || 0) && (t.chairs || 0) > 0);
  const emptyTables   = seatingTables.filter((t) => getOccupiedSeats(t.id, convidados) === 0);
  const partialTables = seatingTables.filter((t) => { const occ = getOccupiedSeats(t.id, convidados); return occ > 0 && occ < (t.chairs || 0); });
  const guestsWithoutTable = convidados.filter((c) => c.mesa_id == null);
  const filteredTables = reportFilter === "full" ? fullTables : reportFilter === "partial" ? partialTables : reportFilter === "empty" ? emptyTables : seatingTables;
  const occupancyPct = totalSeats > 0 ? Math.round((totalOccupied / totalSeats) * 100) : 0;
  const getGuestStatusLabel = (g, language) => {
    if (!g?.status) return "";
    const isPT = language === "pt";
    if (g.status === "Confirmado" && g.validade > 1 && g.numero_confirmado != null) return isPT ? `Confirmado ${g.numero_confirmado}/${g.validade}` : `Confirmed ${g.numero_confirmado}/${g.validade}`;
    const map = { Confirmado: isPT ? "Confirmado" : "Confirmed", Rejeitado: isPT ? "Rejeitado" : "Rejected", Pendente: isPT ? "Pendente" : "Pending", pending: isPT ? "Pendente" : "Pending", confirmed: isPT ? "Confirmado" : "Confirmed", rejected: isPT ? "Rejeitado" : "Rejected" };
    return map[g.status.trim()] || g.status;
  };
  return (
    <div className="sdb-backdrop" onClick={onClose}>
      <div className="reportPanelNewMesas" onClick={(e) => e.stopPropagation()}>
        <div className="reportHeaderNewMesas">
          <div className="reportHeaderLeftNewMesas">
            <FaChartBar style={{ fontSize: "1.4rem" }} />
            <h2 className="reportTitleNewMesas">{language === "pt" ? "Relatório de Mesas" : "Table Report"}</h2>
          </div>
          <button className="modalCloseBtnNewMesas" onClick={onClose}>✕</button>
        </div>
        <div className="reportBodyNewMesas">
          <div className="reportKpiGridNewMesas">
            <div className="kpiCardNewMesas blue"><span className="kpiValueNewMesas">{seatingTables.length}</span><span className="kpiLabelNewMesas">{language === "pt" ? "Total Mesas" : "Total Tables"}</span></div>
            <div className="kpiCardNewMesas green"><span className="kpiValueNewMesas">{totalSeats}</span><span className="kpiLabelNewMesas">{language === "pt" ? "Total Lugares" : "Total Seats"}</span></div>
            <div className="kpiCardNewMesas amber"><span className="kpiValueNewMesas">{totalOccupied}</span><span className="kpiLabelNewMesas">{language === "pt" ? "Lugares Ocupados" : "Occupied Seats"}</span></div>
            <div className="kpiCardNewMesas sage"><span className="kpiValueNewMesas">{totalSeats - totalOccupied}</span><span className="kpiLabelNewMesas">{language === "pt" ? "Lugares Livres" : "Free Seats"}</span></div>
            <div className="kpiCardNewMesas red"><span className="kpiValueNewMesas">{fullTables.length}</span><span className="kpiLabelNewMesas">{language === "pt" ? "Mesas Lotadas" : "Full Tables"}</span></div>
            <div className="kpiCardNewMesas purple"><span className="kpiValueNewMesas">{guestsWithoutTable.length}</span><span className="kpiLabelNewMesas">{language === "pt" ? "Sem Mesa" : "Without Table"}</span></div>
          </div>
          <div className="reportOccupancySectionNewMesas">
            <div className="reportOccupancyHeaderNewMesas">
              <span className="reportOccupancyTitleNewMesas">{language === "pt" ? "Ocupação Global" : "Overall Occupancy"}</span>
              <span className="reportOccupancyPctNewMesas">{occupancyPct}%</span>
            </div>
            <div className="reportOccupancyBarNewMesas">
              <div className="reportOccupancyFillNewMesas" style={{ width: `${occupancyPct}%`, background: occupancyPct >= 90 ? "#ef4444" : occupancyPct >= 60 ? "#f59e0b" : "#22c55e" }} />
            </div>
          </div>
          <div className="reportTableBreakdownNewMesas">
            <div className="reportTableBreakdownHeaderNewMesas">
              <h3 className="reportSectionTitleNewMesas">{language === "pt" ? "Detalhe por Mesa" : "Table Breakdown"}</h3>
              <div className="reportFilterTabsNewMesas">
                {["all", "full", "partial", "empty"].map((f) => (
                  <button key={f} className={`reportFilterTab ${reportFilter === f ? "active" : ""}`} onClick={() => setReportFilter(f)}>
                    {f === "all" ? (language === "pt" ? "Todas" : "All") : f === "full" ? (language === "pt" ? "Lotadas" : "Full") : f === "partial" ? (language === "pt" ? "Parciais" : "Partial") : (language === "pt" ? "Vazias" : "Empty")}
                    <span className="reportFilterCount">{f === "all" ? seatingTables.length : f === "full" ? fullTables.length : f === "partial" ? partialTables.length : emptyTables.length}</span>
                  </button>
                ))}
              </div>
            </div>
            <div className="reportTableListNewMesas">
              {filteredTables.length === 0 ? (
                <p className="modalEmptyTextNewMesas" style={{ padding: "1rem" }}>{language === "pt" ? "Nenhuma mesa nesta categoria" : "No tables in this category"}</p>
              ) : (
                filteredTables.map((table) => {
                  const occ = getOccupiedSeats(table.id, convidados);
                  const cap = table.chairs || 0;
                  const pct = cap > 0 ? Math.round((occ / cap) * 100) : 0;
                  const tableGuests = getGuestsForTable(table.id, convidados);
                  const def = ELEMENT_TYPES[table.type];
                  return (
                    <div key={table.id} className={`reportTableRowNewMesas ${occ >= cap && cap > 0 ? "full" : occ === 0 ? "empty" : "partial"}`}>
                      <div className="reportTableRowHeaderNewMesas">
                        <span className="reportTableIconNewMesas">{def?.icon}</span>
                        <span className="reportTableNameNewMesas">{table.name || (language === "pt" ? def?.labelPT : def?.labelEN)}</span>
                        <span className={`reportTableStatusBadgeNewMesas ${occ >= cap && cap > 0 ? "full" : occ === 0 ? "empty" : "partial"}`}>{occ >= cap && cap > 0 ? (language === "pt" ? "LOTADA" : "FULL") : occ === 0 ? (language === "pt" ? "VAZIA" : "EMPTY") : (language === "pt" ? "PARCIAL" : "PARTIAL")}</span>
                        <span className="reportTableSeatsNewMesas">{occ}/{cap}</span>
                      </div>
                      <div className="reportTableMiniBarNewMesas"><div className="reportTableMiniFillNewMesas" style={{ width: `${pct}%`, background: pct >= 100 ? "#ef4444" : pct >= 60 ? "#f59e0b" : "#22c55e" }} /></div>
                      {tableGuests.length > 0 && (
                        <div className="reportTableGuestsNewMesas">
                          {tableGuests.map((g) => (
                            <span key={g.id} className={`reportGuestChipNewMesas ${g.status === "Confirmado" ? "confirmed" : g.status === "Rejeitado" ? "rejected" : "pending"}`}>
                              {g.nome}{g.validade > 1 && ` ×${g.validade}`}
                            </span>
                          ))}
                        </div>
                      )}
                    </div>
                  );
                })
              )}
            </div>
          </div>
          {guestsWithoutTable.length > 0 && (
            <div className="reportNoTableSectionNewMesas">
              <h3 className="reportSectionTitleNewMesas" style={{ color: "#ef4444" }}>
                <FaExclamationTriangle style={{ marginRight: 6 }} />
                {language === "pt" ? `Convidados Sem Mesa (${guestsWithoutTable.length})` : `Guests Without Table (${guestsWithoutTable.length})`}
              </h3>
              <div className="reportNoTableListNewMesas">
                {guestsWithoutTable.map((g) => (
                  <div key={g.id} className="reportNoTableGuestNewMesas">
                    <div className="guestAvatarNewMesas small">{g.nome?.charAt(0)?.toUpperCase()}</div>
                    <span className="guestNameNewMesas">{g.nome}</span>
                    <span className="guestMetaNewMesas">{g.validade > 1 ? `×${g.validade}` : "×1"}</span>
                    <span className={`statusChipNewMesas ${g.status === "Confirmado" ? "confirmed" : g.status === "Rejeitado" ? "rejected" : "pending"}`}>{getGuestStatusLabel(g, language)}</span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

export default function EventFloorPlan() {
  
  const [resizingId, setResizingId] = useState(null);
  const [resizeStartData, setResizeStartData] = useState(null);
  const [showVenuePainter, setShowVenuePainter] = useState(false);
  const [multiSelected, setMultiSelected] = useState([]);
  const [lasso, setLasso] = useState(null);
  const lassoRef = useRef(null);

 const { language } = useLanguage();
  const { data: currentUser } = useCurrentUser();

  const eventoId = currentUser?.user.evento_id;
  
  const {data: evento} =useEventoById(eventoId);

  const isMobile = useIsMobile();

  const [venueLocked, setVenueLocked] = useState(() => {
    try {
      const stored = localStorage.getItem(`venueLocked_${eventoId}`);
      return stored === "true";
    } catch { return false; }
  });

  const toggleVenueLock = useCallback((e) => {
    e?.stopPropagation();
    setVenueLocked((prev) => {
      const next = !prev;
      try { localStorage.setItem(`venueLocked_${eventoId}`, String(next)); } catch {}
      return next;
    });
  }, [eventoId]);

  const { data: elementsData = [], isLoading } = useMesas(eventoId);
  const { data: convidadosData = [] } = useConvidados(eventoId);

  const createMesa            = useCreateMesa();
  const updateMesa            = useUpdateMesa();
  const updateMesaDrag        = useUpdateMesaDrag();
  const deleteMesaMutation    = useDeleteMesa();
  const updateConvidadoMutation = useUpdateConvidado();

  const [elements, setElements]           = useState([]);
  const [selectedId, setSelectedId]       = useState(null);
  const [zoom, setZoom]                   = useState(1);
  const [pan, setPan]                     = useState({ x: 400, y: 200 });
  const [sidebarOpen, setSidebarOpen]     = useState(false);
  const [isDragging, setIsDragging]       = useState(false);
  const [allocationTable, setAllocationTable] = useState(null);
  const [showReport, setShowReport]       = useState(false);
  const [isExporting, setIsExporting]     = useState(false);
  const [mobileEditElement, setMobileEditElement] = useState(null);
  const [viewportEl, setViewportEl]       = useState(null);

  const viewportRef = useCallback((node) => { setViewportEl(node); }, []);

  const draggingRef  = useRef(null);
  const panRef       = useRef(null);
  const panStateRef  = useRef(pan);
  const zoomRef      = useRef(zoom);
  const elementsRef  = useRef(elements);
  const multiSelectedRef = useRef(multiSelected);

  useEffect(() => { panStateRef.current = pan; }, [pan]);
  useEffect(() => { zoomRef.current = zoom; }, [zoom]);
  useEffect(() => { elementsRef.current = elements; }, [elements]);
  useEffect(() => { multiSelectedRef.current = multiSelected; }, [multiSelected]);

  useEffect(() => {
    if (!viewportEl) return;
    const handleWheel = (e) => {
      e.preventDefault();
      if (e.ctrlKey || e.metaKey) {
        setZoom((prevZoom) => {
          const rect = viewportEl.getBoundingClientRect();
          const mouseX = e.clientX - rect.left;
          const mouseY = e.clientY - rect.top;
          const zoomFactor = e.deltaY < 0 ? 1.02 : 0.98;
          const newZoom = Math.min(3.5, Math.max(0.15, prevZoom * zoomFactor));
          setPan((prevPan) => ({
            x: mouseX - (mouseX - prevPan.x) * (newZoom / prevZoom),
            y: mouseY - (mouseY - prevPan.y) * (newZoom / prevZoom),
          }));
          return newZoom;
        });
        return;
      }
      setPan((prev) => ({ x: prev.x - e.deltaX * 1.1, y: prev.y - e.deltaY * 1.1 }));
    };
    viewportEl.addEventListener("wheel", handleWheel, { passive: false });
    return () => viewportEl.removeEventListener("wheel", handleWheel);
  }, [viewportEl]);

  useEffect(() => {
    const viewport = viewportEl;
    if (!viewport) return;
    let lastDist = null;
    let lastMidX = null;
    let lastMidY = null;
    const getTouchDist = (touches) => Math.hypot(touches[0].clientX - touches[1].clientX, touches[0].clientY - touches[1].clientY);
    const getTouchMid = (touches, rect) => ({ x: ((touches[0].clientX + touches[1].clientX) / 2) - rect.left, y: ((touches[0].clientY + touches[1].clientY) / 2) - rect.top });
    const handleTouchStart = (e) => {
      if (e.touches.length === 2) {
        lastDist = getTouchDist(e.touches);
        const rect = viewport.getBoundingClientRect();
        const mid = getTouchMid(e.touches, rect);
        lastMidX = mid.x; lastMidY = mid.y;
      }
    };
    const handleTouchMove = (e) => {
      if (e.touches.length !== 2 || lastDist === null) return;
      e.preventDefault();
      const rect = viewport.getBoundingClientRect();
      const newDist = getTouchDist(e.touches);
      const mid = getTouchMid(e.touches, rect);
      const zoomFactor = newDist / lastDist;
      setZoom((prevZoom) => {
        const newZoom = Math.min(3, Math.max(0.1, prevZoom * zoomFactor));
        setPan((prevPan) => ({
          x: mid.x - (lastMidX - prevPan.x) * (newZoom / prevZoom) - (lastMidX - mid.x),
          y: mid.y - (lastMidY - prevPan.y) * (newZoom / prevZoom) - (lastMidY - mid.y),
        }));
        return newZoom;
      });
      lastDist = newDist; lastMidX = mid.x; lastMidY = mid.y;
    };
    const handleTouchEnd = (e) => { if (e.touches.length < 2) { lastDist = null; lastMidX = null; lastMidY = null; } };
    viewport.addEventListener("touchstart", handleTouchStart, { passive: false });
    viewport.addEventListener("touchmove", handleTouchMove, { passive: false });
    viewport.addEventListener("touchend", handleTouchEnd);
    return () => {
      viewport.removeEventListener("touchstart", handleTouchStart);
      viewport.removeEventListener("touchmove", handleTouchMove);
      viewport.removeEventListener("touchend", handleTouchEnd);
    };
  }, [viewportEl]);

  const selectedEl   = elements.find((e) => e.id === selectedId) || null;
  const mobileEditEl = mobileEditElement ? elements.find((e) => e.id === mobileEditElement.id) || null : null;
  const hasSalao     = elements.some((el) => el.type === "SALAO");

  const showToast = (msg, type = "info") => {
    if (type === "success") toast.success(msg);
    else if (type === "error") toast.error(msg);
    else toast(msg);
  };

  useEffect(() => {
    if (elementsData.length > 0) {
      setElements((current) => {
        if (current.length === 0) return elementsData;
        return elementsData.map((serverEl) => {
          const localEl = current.find((el) => el.id === serverEl.id);
          return localEl ? { ...serverEl, ...localEl } : serverEl;
        });
      });
    }
  }, [elementsData]);

  useEffect(() => { return () => { draggingRef.current = null; }; }, []);

  const debouncedSave = useCallback(
    debounce((el) => {
      updateMesa.mutate({ id: el.id, data: { type: el.type, name: el.name, x: el.x, y: el.y, w: el.w, h: el.h, chairs: el.chairs, rotation: el.rotation } });
    }, 700),
    [updateMesa]
  );

  const saveElement = (el) => { if (!el?.id) return; debouncedSave(el); };

  const handleSidebarDragStart = (e, typeId) => { e.dataTransfer.setData("elementType", typeId); };

  const generateUniqueTableName = (localElements, serverElements, language) => {
    const isPT = language === "pt";
    const baseName = isPT ? "Mesa" : "Table";
    const allNames = [...localElements.map((el) => el.name || ""), ...serverElements.map((el) => el.name || "")].filter(Boolean);
    const existingNumbers = allNames.filter((name) => name.startsWith(baseName)).map((name) => { const match = name.match(/(\d+)$/); return match ? parseInt(match[0], 10) : 0; }).filter((num) => num > 0);
    let nextNumber = existingNumbers.length > 0 ? Math.max(...existingNumbers) + 1 : 1;
    let newName = `${baseName} ${nextNumber}`;
    while (allNames.includes(newName)) { nextNumber++; newName = `${baseName} ${nextNumber}`; }
    return newName;
  };

  const openVenuePainter = useCallback(() => {
    if (hasSalao) {
      showToast(language === "pt" ? "Já existe um salão definido. Remove-o primeiro." : "A venue already exists. Delete it first.", "error");
      return;
    }
    setShowVenuePainter(true);
  }, [hasSalao, language]);

  const handleVenueConfirm = useCallback((venueData) => {
    setShowVenuePainter(false);
    const { svgPath, strokes, canvasW, canvasH, boundingBox } = venueData;
    const newEl = { type: "SALAO", x: 200, y: 100, w: boundingBox.w, h: boundingBox.h, name: language === "pt" ? "Salão Principal" : "Main Venue", chairs: 0, rotation: 0, svgPath, strokes, canvasW, canvasH, pathOffsetX: boundingBox.x, pathOffsetY: boundingBox.y };
    createMesa.mutate({ eventoId: eventoId, data: newEl }, {
      onSuccess: (saved) => { setSelectedId(saved.id); showToast(language === "pt" ? "Salão adicionado!" : "Venue added!", "success"); },
      onError: (err) => { const msg = err?.response?.data?.error || (language === "pt" ? "Erro ao criar salão" : "Error creating venue"); showToast(msg, "error"); },
    });
  }, [eventoId, language, createMesa]);

  const handleCanvasDrop = (e) => {
    e.preventDefault();
    const typeId = e.dataTransfer.getData("elementType");
    if (!typeId) return;
    if (typeId === "SALAO") { openVenuePainter(); return; }
    const def = ELEMENT_TYPES[typeId];
    const rect = viewportEl.getBoundingClientRect();
    const worldX = (e.clientX - rect.left - pan.x) / zoom;
    const worldY = (e.clientY - rect.top  - pan.y) / zoom;
    const chairsVal = typeId === "MESA_CIRCULAR" ? 8 : typeId === "MESA_RETANGULAR" ? 6 : typeId === "MESA_PRINCIPAL" ? 10 : typeId === "MESA_MEIA_LUA" ? 8 : typeId === "MESA_BANQUETE" ? 12 : typeId === "MESA_SERPENTINA" ? 14 : 0;
    const size = getElementSize(typeId, chairsVal);
    const newEl = { type: typeId, x: worldX - size.w / 2, y: worldY - size.h / 2, w: size.w, h: size.h, name: generateUniqueTableName(elements, elementsData, language), chairs: chairsVal, rotation: 0 };
    createMesa.mutate({ eventoId: eventoId, data: newEl }, {
      onSuccess: (savedElement) => { setSelectedId(savedElement.id); showToast(language === "pt" ? `${def.labelPT} adicionado` : `${def.labelEN} added`); },
    });
  };

  const handleMultiToggle = useCallback((id) => {
    setSelectedId(null);
    setMultiSelected((prev) => prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]);
  }, []);

const handlePanStart = (e) => {
  if (draggingRef.current) return;

  const { clientX, clientY } = getEventCoords(e);
  const rect = viewportEl?.getBoundingClientRect();
  if (!rect) return;

  const isShiftPressed = e.shiftKey;
  let lassoStartX = null;
  let lassoStartY = null;
  let isLassoMode = false;
  let hasMoved = false;

  panRef.current = {
    startX: clientX,
    startY: clientY,
    origPanX: panStateRef.current.x,
    origPanY: panStateRef.current.y,
  };

  const onMove = (ev) => {
    if (!panRef.current) return;
    if (ev.cancelable) ev.preventDefault();

    const { clientX: cx, clientY: cy } = getEventCoords(ev);
    const dx = cx - panRef.current.startX;
    const dy = cy - panRef.current.startY;

    if (!hasMoved && Math.hypot(dx, dy) > 8) {
      hasMoved = true;
    }

    if (!hasMoved) return;

    // === LASSO MODE ===
    if (ev.shiftKey || isLassoMode) {
      if (!isLassoMode) {
        isLassoMode = true;
        // Ponto de início do lasso (em coordenadas do mundo)
        lassoStartX = (panRef.current.startX - rect.left - panStateRef.current.x) / zoomRef.current;
        lassoStartY = (panRef.current.startY - rect.top - panStateRef.current.y) / zoomRef.current;
      }

      const worldCurX = (cx - rect.left - panStateRef.current.x) / zoomRef.current;
      const worldCurY = (cy - rect.top - panStateRef.current.y) / zoomRef.current;

      const lx = Math.min(lassoStartX, worldCurX);
      const ly = Math.min(lassoStartY, worldCurY);
      const lw = Math.abs(worldCurX - lassoStartX);
      const lh = Math.abs(worldCurY - lassoStartY);

      lassoRef.current = { x: lx, y: ly, w: lw, h: lh };
      setLasso({ x: lx, y: ly, w: lw, h: lh });
      return;
    }

    // === PAN NORMAL ===
    setPan({
      x: panRef.current.origPanX + dx,
      y: panRef.current.origPanY + dy,
    });
  };

  const onUp = () => {
    const capturedLasso = lassoRef.current;
    lassoRef.current = null;
    setLasso(null);

    if (isLassoMode && capturedLasso && capturedLasso.w > 10 && capturedLasso.h > 10) {
      const { x: lx, y: ly, w: lw, h: lh } = capturedLasso;

      const selectedInLasso = elementsRef.current
        .filter((el) => {
          // Verifica se o elemento está dentro da área do lasso
          return !(
            el.x + el.w < lx ||
            el.x > lx + lw ||
            el.y + el.h < ly ||
            el.y > ly + lh
          );
        })
        .map((el) => el.id);

      setMultiSelected((prev) => {
        const newSelection = isShiftPressed 
          ? [...new Set([...prev, ...selectedInLasso])]
          : selectedInLasso;
        return newSelection;
      });

      if (selectedInLasso.length > 0) {
        setSelectedId(null);
      }
    }

    panRef.current = null;
    window.removeEventListener("mousemove", onMove);
    window.removeEventListener("mouseup", onUp);
    window.removeEventListener("touchmove", onMove);
    window.removeEventListener("touchend", onUp);
  };

  window.addEventListener("mousemove", onMove);
  window.addEventListener("mouseup", onUp);
  window.addEventListener("touchmove", onMove, { passive: false });
  window.addEventListener("touchend", onUp);
};

 const handleElementDragStart = (e, id) => {
  e.stopPropagation();
  const el = elements.find((el) => el.id === id);
  if (!el) return;
  if (el.type === "SALAO" && venueLocked) return;

  const isGroupDrag = multiSelectedRef.current.length > 1 && multiSelectedRef.current.includes(id);
  const { clientX, clientY } = getEventCoords(e);
  const isShift = e.shiftKey;

  // ← NOVO: ref para guardar posições finais durante o drag de grupo
  const finalPositionsRef = { current: {} };

  draggingRef.current = {
    id,
    startX: clientX,
    startY: clientY,
    origX: el.x,
    origY: el.y,
    isGroupDrag,
    ...(isGroupDrag && {
      origPositions: Object.fromEntries(
        multiSelectedRef.current.map((sid) => {
          const sEl = elementsRef.current.find((e) => e.id === sid);
          return [sid, { x: sEl?.x ?? 0, y: sEl?.y ?? 0 }];
        })
      ),
    }),
  };

  if (!isGroupDrag && !isShift) setSelectedId(id);
  setIsDragging(true);

  const onMove = (ev) => {
    if (!draggingRef.current) return;
    if (ev.cancelable) ev.preventDefault();
    const { clientX: cx, clientY: cy } = getEventCoords(ev);
    const dx = (cx - draggingRef.current.startX) / zoomRef.current;
    const dy = (cy - draggingRef.current.startY) / zoomRef.current;

    if (draggingRef.current.isGroupDrag && draggingRef.current.origPositions) {
      // ← NOVO: actualiza finalPositionsRef aqui, de forma síncrona
      setElements((prev) => prev.map((item) => {
        const orig = draggingRef.current.origPositions[item.id];
        if (orig !== undefined) {
          const newX = orig.x + dx;
          const newY = orig.y + dy;
          finalPositionsRef.current[item.id] = { x: newX, y: newY }; // ← guarda posição
          return { ...item, x: newX, y: newY };
        }
        return item;
      }));
    } else {
      setElements((prev) => prev.map((item) =>
        item.id === draggingRef.current?.id
          ? { ...item, x: draggingRef.current.origX + dx, y: draggingRef.current.origY + dy }
          : item
      ));
    }
  };

  const onUp = () => {
    if (draggingRef.current) {
      if (draggingRef.current.isGroupDrag && draggingRef.current.origPositions) {
        // ← MUDANÇA: lê de finalPositionsRef em vez de elementsRef
        const ids = Object.keys(draggingRef.current.origPositions);
        ids.forEach((sid) => {
          const pos = finalPositionsRef.current[sid];
          if (pos) updateMesaDrag.mutate({ id: sid, x: pos.x, y: pos.y });
        });
      } else {
        const currentEl = elementsRef.current.find((el) => el.id === draggingRef.current?.id);
        if (currentEl) updateMesaDrag.mutate({ id: draggingRef.current.id, x: currentEl.x, y: currentEl.y });
      }
      draggingRef.current = null;
      setIsDragging(false);
    }
    window.removeEventListener("mousemove", onMove);
    window.removeEventListener("mouseup", onUp);
    window.removeEventListener("touchmove", onMove);
    window.removeEventListener("touchend", onUp);
  };

  window.addEventListener("mousemove", onMove);
  window.addEventListener("mouseup", onUp);
  window.addEventListener("touchmove", onMove, { passive: false });
  window.addEventListener("touchend", onUp);
};

  const handleElementChange = (patch) => {
    setElements((prev) => prev.map((el) => {
      if (el.id !== selectedId) return el;
      const updated = { ...el, ...patch };
      if (patch.type !== undefined) { const size = getElementSize(patch.type, updated.chairs); updated.w = size.w; updated.h = size.h; }
      else if (patch.chairs !== undefined) { const size = getElementSize(updated.type, updated.chairs); updated.w = size.w; updated.h = size.h; }
      return updated;
    }));
  };

  const handleMobileElementChange = (patch) => {
    if (!mobileEditElement) return;
    const targetId = mobileEditElement.id;
    setElements((prev) => prev.map((el) => {
      if (el.id !== targetId) return el;
      const updated = { ...el, ...patch };
      if (patch.type !== undefined) { const size = getElementSize(patch.type, updated.chairs); updated.w = size.w; updated.h = size.h; }
      else if (patch.chairs !== undefined) { const size = getElementSize(updated.type, updated.chairs); updated.w = size.w; updated.h = size.h; }
      saveElement(updated);
      return updated;
    }));
    setMobileEditElement((prev) => {
      if (!prev) return null;
      const updated = { ...prev, ...patch };
      if (patch.type !== undefined) { const size = getElementSize(patch.type, updated.chairs); updated.w = size.w; updated.h = size.h; }
      else if (patch.chairs !== undefined) { const size = getElementSize(updated.type, updated.chairs); updated.w = size.w; updated.h = size.h; }
      return updated;
    });
  };

  const handleMultiDelete = () => {
    if (multiSelected.length === 0) return;
    multiSelected.forEach((id) => deleteMesaMutation.mutate(id));
    setMultiSelected([]);
    showToast(language === "pt" ? `${multiSelected.length} elementos removidos` : `${multiSelected.length} elements removed`);
  };

  const handleMultiRotate = (delta) => {
    if (multiSelected.length === 0) return;
    setElements((prev) => prev.map((el) => {
      if (!multiSelected.includes(el.id)) return el;
      const newRotation = ((el.rotation || 0) + delta + 360) % 360;
      updateMesa.mutate({ id: el.id, data: { ...el, rotation: Math.round(newRotation) } });
      return { ...el, rotation: newRotation };
    }));
  };

  const handleRotateStart = (e, id) => {
    e.stopPropagation();
    const el = elements.find((item) => item.id === id);
    if (!el) return;
    const startRotation = el.rotation || 0;
    const centerX = el.x + el.w / 2;
    const centerY = el.y + el.h / 2;
    let lastSavedRotation = startRotation;
    let rotationTimeout = null;
    const { clientX: startClientX, clientY: startClientY } = getEventCoords(e);
    const startAngle = Math.atan2((startClientY - panStateRef.current.y) / zoomRef.current - centerY, (startClientX - panStateRef.current.x) / zoomRef.current - centerX);
    const onRotateMove = (ev) => {
      if (ev.cancelable) ev.preventDefault();
      const { clientX, clientY } = getEventCoords(ev);
      const currentAngle = Math.atan2((clientY - panStateRef.current.y) / zoomRef.current - centerY, (clientX - panStateRef.current.x) / zoomRef.current - centerX);
      const newRotation = ((startRotation + (currentAngle - startAngle) * (180 / Math.PI)) % 360 + 360) % 360;
      setElements((prev) => prev.map((item) => item.id === id ? { ...item, rotation: newRotation } : item));
      clearTimeout(rotationTimeout);
      rotationTimeout = setTimeout(() => {
        if (Math.abs(newRotation - lastSavedRotation) > 0.5) {
          lastSavedRotation = newRotation;
          setElements((prev) => { const updatedEl = prev.find((item) => item.id === id); if (updatedEl) updateMesa.mutate({ id: updatedEl.id, data: { ...updatedEl, rotation: Math.round(updatedEl.rotation) } }); return prev; });
        }
      }, 300);
    };
    const onRotateUp = () => {
      clearTimeout(rotationTimeout);
      setElements((prev) => { const finalEl = prev.find((item) => item.id === id); if (finalEl && Math.abs(finalEl.rotation - lastSavedRotation) > 0.5) updateMesa.mutate({ id: finalEl.id, data: { ...finalEl, rotation: Math.round(finalEl.rotation) } }); return prev; });
      window.removeEventListener("mousemove", onRotateMove);
      window.removeEventListener("mouseup", onRotateUp);
      window.removeEventListener("touchmove", onRotateMove);
      window.removeEventListener("touchend", onRotateUp);
    };
    window.addEventListener("mousemove", onRotateMove);
    window.addEventListener("mouseup", onRotateUp);
    window.addEventListener("touchmove", onRotateMove, { passive: false });
    window.addEventListener("touchend", onRotateUp);
  };

  useEffect(() => {
    if (isDragging || !selectedId) return;
    if (resizingId) return;
    const updatedEl = elements.find((el) => el.id === selectedId);
    if (updatedEl) saveElement(updatedEl);
  }, [elements, selectedId, isDragging, resizingId]);

  const handleDelete = () => {
    if (!selectedId) return;
    deleteMesaMutation.mutate(selectedId, {
      onSuccess: () => { setSelectedId(null); showToast(language === "pt" ? "Elemento removido" : "Element removed"); },
    });
  };

  const handleMobileDelete = () => {
    if (!mobileEditElement) return;
    deleteMesaMutation.mutate(mobileEditElement.id, {
      onSuccess: () => { setSelectedId(null); setMobileEditElement(null); showToast(language === "pt" ? "Elemento removido" : "Element removed"); },
    });
  };

  const handleExportImage = async () => {
    if (!viewportEl || isExporting) return;
    setIsExporting(true);
    showToast(language === "pt" ? "A exportar imagem..." : "Exporting image...");
    try {
      const { default: html2canvas } = await import("html2canvas");
      const canvas = await html2canvas(viewportEl, { backgroundColor: "#f5f0e8", scale: 2, useCORS: true, logging: false });
      const link = document.createElement("a");
      link.download = "planta-evento.png";
      link.href = canvas.toDataURL("image/png");
      link.click();
      showToast(language === "pt" ? "Imagem exportada com sucesso!" : "Image exported successfully!", "success");
    } catch (err) {
      showToast(language === "pt" ? "Erro ao exportar imagem" : "Error exporting image", "error");
    } finally { setIsExporting(false); }
  };

  const handleExportPDF = async () => {
    if (!viewportEl || isExporting) return;
    setIsExporting(true);
    showToast(language === "pt" ? "A gerar PDF..." : "Generating PDF...");
    try {
      const { default: html2canvas } = await import("html2canvas");
      const canvas = await html2canvas(viewportEl, { backgroundColor: "#f5f0e8", scale: 2, useCORS: true, logging: false });
      const imgData = canvas.toDataURL("image/png");
      const imgW = canvas.width / 2, imgH = canvas.height / 2;
      const { default: jsPDF } = await import("jspdf");
      const pdf = new jsPDF({ orientation: imgW > imgH ? "landscape" : "portrait", unit: "px", format: [imgW, imgH] });
      pdf.addImage(imgData, "PNG", 0, 0, imgW, imgH);
      pdf.save("planta-evento.pdf");
      showToast(language === "pt" ? "PDF exportado com sucesso!" : "PDF exported successfully!", "success");
    } catch (err) {
      showToast(language === "pt" ? "Erro ao exportar PDF" : "Error exporting PDF", "error");
    } finally { setIsExporting(false); }
  };

  const handleAssignGuest = (guest, table) => {
    const occupied = getOccupiedSeats(table.id, convidadosData);
    const remaining = table.chairs - occupied;
    const guestSeats = guest.validade || 1;
    if (guestSeats > remaining) { showToast(language === "pt" ? `Sem espaço! Precisas de ${guestSeats} lugares, mas só há ${remaining} livres.` : `Not enough space! Need ${guestSeats} seats, only ${remaining} available.`, "error"); return; }
    updateConvidadoMutation.mutate(
      { id: guest.id, data: { nome: guest.nome, contacto: guest.contacto, mesa_name: table.name, validade: guest.validade, status: guest.status } },
      {
        onSuccess: () => { showToast(language === "pt" ? `${guest.nome} alocado a ${table.name}!` : `${guest.nome} assigned to ${table.name}!`, "success"); },
        onError: (err) => { showToast(err?.response?.data?.error || (language === "pt" ? "Erro ao alocar convidado" : "Error assigning guest"), "error"); },
      }
    );
  };

  const handleUnassignGuest = (guest) => {
    updateConvidadoMutation.mutate(
      { id: guest.id, data: { nome: guest.nome, contacto: guest.contacto, mesa_name: null, validade: guest.validade, status: guest.status } },
      { onSuccess: () => { showToast(language === "pt" ? `${guest.nome} removido da mesa` : `${guest.nome} removed from table`, "info"); } }
    );
  };

  const handleResizeStart = (e, id, corner) => {
    e.stopPropagation();
    e.preventDefault();
    const el = elements.find((item) => item.id === id);
    if (!el) return;
    if (el.type === "SALAO" && venueLocked) return;
    const { clientX, clientY } = getEventCoords(e);
    setResizingId(id);
    setResizeStartData({ id, corner, startX: clientX, startY: clientY, origX: el.x, origY: el.y, origW: el.w, origH: el.h });
    setSelectedId(id);
  };

 const handleResizeMove = useCallback((e) => {
  if (!resizingId || !resizeStartData) return;
  if (e.cancelable) e.preventDefault();
  const { clientX, clientY } = getEventCoords(e);
    const dx = (clientX - resizeStartData.startX) / zoom;
    const dy = (clientY - resizeStartData.startY) / zoom;
    setElements((prev) => prev.map((el) => {
      if (el.id !== resizingId) return el;
      let { x, y, w, h } = { x: resizeStartData.origX, y: resizeStartData.origY, w: resizeStartData.origW, h: resizeStartData.origH };
      switch (resizeStartData.corner) {
        case "nw": x += dx; y += dy; w -= dx; h -= dy; break;
        case "ne":           y += dy; w += dx; h -= dy; break;
        case "sw": x += dx;          w -= dx; h += dy; break;
        case "se":                   w += dx; h += dy; break;
        case "n":            y += dy;          h -= dy; break;
        case "s":                              h += dy; break;
        case "w":  x += dx;          w -= dx;          break;
        case "e":                    w += dx;           break;
      }
      return { ...el, x: Math.max(0, x), y: Math.max(0, y), w: Math.max(200, w), h: Math.max(150, h) };
    }));
  }, [resizingId, resizeStartData, zoom]);

  const handleResizeEnd = () => {
    if (resizingId) {
      const updatedEl = elements.find((el) => el.id === resizingId);
      if (updatedEl) updateMesa.mutate({ id: updatedEl.id, data: { x: updatedEl.x, y: updatedEl.y, w: updatedEl.w, h: updatedEl.h } });
    }
    setResizingId(null);
    setResizeStartData(null);
  };

useEffect(() => {
  if (resizingId) {
    window.addEventListener("mousemove", handleResizeMove);
    window.addEventListener("mouseup", handleResizeEnd);
    window.addEventListener("touchmove", handleResizeMove, { passive: false });
    window.addEventListener("touchend", handleResizeEnd);
    return () => {
      window.removeEventListener("mousemove", handleResizeMove);
      window.removeEventListener("mouseup", handleResizeEnd);
      window.removeEventListener("touchmove", handleResizeMove, { passive: false });
      window.removeEventListener("touchend", handleResizeEnd);
    };
  }
}, [resizingId, handleResizeMove]);

  useEffect(() => {
    const handleKeyZoom = (e) => {
      if ((e.ctrlKey || e.metaKey) && (e.key === "+" || e.key === "=")) { e.preventDefault(); setZoom((z) => Math.min(3, +(z + 0.1).toFixed(1))); }
      if ((e.ctrlKey || e.metaKey) && e.key === "-") { e.preventDefault(); setZoom((z) => Math.max(0.1, +(z - 0.1).toFixed(1))); }
      if ((e.ctrlKey || e.metaKey) && e.key === "0") { e.preventDefault(); setZoom(1); }
      if (e.key === "Escape") { setSelectedId(null); setMultiSelected([]); }
      if ((e.key === "Delete" || e.key === "Backspace") && multiSelected.length > 0 && !e.target.matches("input, textarea, select")) {
        e.preventDefault();
        handleMultiDelete();
      }
      if ((e.key === "Delete" || e.key === "Backspace") && selectedId && !e.target.matches("input, textarea, select")) {
        e.preventDefault();
        handleDelete();
      }
    };
    window.addEventListener("keydown", handleKeyZoom);
    return () => window.removeEventListener("keydown", handleKeyZoom);
  }, [multiSelected, selectedId]);

  if (isLoading) return <div className="loading">Carregando planta do evento...</div>;

  return (
    <div className="appNewMesas">
      <div className="landscapeOverlay">
        <div className="landscapeOverlayIcon">📱</div>
        <p className="landscapeOverlayTitle">{language === "pt" ? "Roda o teu dispositivo" : "Rotate your device"}</p>
        <p className="landscapeOverlayText">{language === "pt" ? "A planta do evento é melhor visualizada em modo horizontal." : "The event floor plan works best in landscape mode."}</p>
      </div>

      <div className="mainLayoutNewMesas">
        <aside className={`sidebarNewMesas${sidebarOpen ? " openNewMesas" : ""}`}>
          {SIDEBAR_GROUPS.map((group) => (
            <div key={group.labelPT} className="sidebarGroupNewMesas">
              <p className="sidebarTitleNewMesas">{language === "pt" ? group.labelPT : group.labelEN}</p>
              <div className="sidebarDividerNewMesas" />
              {group.items.map((typeId) => {
                const def = ELEMENT_TYPES[typeId];
                const itemLabel = language === "pt" ? def.labelPT : def.labelEN;
                const isVenueItem = typeId === "SALAO";
                const venueDisabled = isVenueItem && hasSalao;
                return (
                  <div
                    key={typeId}
                    className="sidebarItemNewMesas"
                    draggable={!venueDisabled}
                    onDragStart={(e) => !venueDisabled && handleSidebarDragStart(e, typeId)}
                    title={venueDisabled ? (language === "pt" ? "Já existe um salão. Remove-o primeiro." : "Venue already exists. Delete it first.") : ""}
                    style={venueDisabled ? { opacity: 0.45, cursor: "not-allowed" } : {}}
                    onClick={() => {
                      if (isVenueItem) { openVenuePainter(); setSidebarOpen(false); return; }
                      const chairsVal = typeId === "MESA_CIRCULAR" ? 8 : typeId === "MESA_RETANGULAR" ? 6 : typeId === "MESA_PRINCIPAL" ? 10 : typeId === "MESA_MEIA_LUA" ? 8 : typeId === "MESA_BANQUETE" ? 12 : typeId === "MESA_SERPENTINA" ? 14 : 0;
                      const size = getElementSize(typeId, chairsVal);
                      const newEl = { type: typeId, x: 300 + Math.random() * 300, y: 200 + Math.random() * 200, w: size.w, h: size.h, name: generateUniqueTableName(elements, elementsData, language), chairs: chairsVal, rotation: 0 };
                      createMesa.mutate({ eventoId: eventoId, data: newEl }, {
                        onSuccess: (savedElement) => { setSelectedId(savedElement.id); showToast(language === "pt" ? `${itemLabel} adicionado` : `${itemLabel} added`); },
                      });
                      setSidebarOpen(false);
                    }}
                  >
                    <span className="sidebarIconNewMesas">{def.icon}</span>
                    <span>{itemLabel}</span>
                    {venueDisabled && <span style={{ fontSize: "0.6rem", marginLeft: "auto", color: "#c62828" }}>✓</span>}
                  </div>
                );
              })}
            </div>
          ))}
        </aside>

        <div className="canvasWrapperNewMesas">
          <div className="canvasToolbarNewMesas">
            <button className="zoomBtnNewMesas" onClick={() => setZoom((z) => Math.max(0.1, +(z - 0.05).toFixed(2)))}>−</button>
            <span className="zoomLabelNewMesas">{Math.round(zoom * 100)}%</span>
            <button className="zoomBtnNewMesas" onClick={() => setZoom((z) => Math.min(3, +(z + 0.05).toFixed(2)))}>+</button>
            <button className="zoomBtnNewMesas" onClick={() => setZoom(1)} title="Reset zoom">⊙</button>
            <div className="toolbarSepNewMesas" />
            <button className="btnToolNewMesas reportBtnNewMesas" onClick={() => setShowReport(true)}>
              <FaChartBar style={{ marginRight: 5 }} />{language === "pt" ? "Relatório" : "Report"}
            </button>
            <div className="toolbarSepNewMesas" />
            <button className={`btnToolNewMesas exportImgBtnNewMesas${isExporting ? " exportingNewMesas" : ""}`} onClick={handleExportImage} disabled={isExporting} title={language === "pt" ? "Exportar como Imagem PNG" : "Export as PNG Image"}>
              <FiImage /><span className="exportLabelMobile">{language === "pt" ? "Imagem" : "Image"}</span>
            </button>
            <button className={`btnToolNewMesas exportPdfBtnNewMesas${isExporting ? " exportingNewMesas" : ""}`} onClick={handleExportPDF} disabled={isExporting} title={language === "pt" ? "Exportar como PDF" : "Export as PDF"}>
              <BsFilePdf /><span className="exportLabelMobile">PDF</span>
            </button>
            <Link to="/dashboard" className="btnToolNewMesas">Voltar ao dashboard</Link>
            <div className="toolbarSepNewMesas" />
            {selectedId && (
              <button className="btnToolNewMesas danger" onClick={handleDelete}>
                🗑 {language === "pt" ? "Remover" : "Delete"}
              </button>
            )}
            {multiSelected.length > 1 && (
              <>
                <span style={{ fontSize: "0.8rem", color: "var(--color-text-secondary)", padding: "0 6px", fontWeight: 500 }}>
                  {multiSelected.length} {language === "pt" ? "selecionados" : "selected"}
                </span>
                <button className="btnToolNewMesas" onClick={() => handleMultiRotate(-15)} title={language === "pt" ? "Rodar -15°" : "Rotate -15°"}>↺ -15°</button>
                <button className="btnToolNewMesas" onClick={() => handleMultiRotate(15)} title={language === "pt" ? "Rodar +15°" : "Rotate +15°"}>↻ +15°</button>
                <button className="btnToolNewMesas danger" onClick={handleMultiDelete}>
                  🗑 {language === "pt" ? "Remover todos" : "Delete all"}
                </button>
                <div className="toolbarSepNewMesas" />
              </>
            )}
          </div>

          <div
            ref={viewportRef}
            className="canvasScrollNewMesas"
            onMouseDown={handlePanStart}
            onTouchStart={(e) => { if (!draggingRef.current) handlePanStart(e); }}
            onDragOver={(e) => e.preventDefault()}
            onDrop={handleCanvasDrop}
            onClick={(e) => {if (e.shiftKey || lasso) return; setSelectedId(null); setMobileEditElement(null); setMultiSelected([]); }}
            style={{ touchAction: "none" }}
          >
            <div
              className="canvasInnerNewMesas"
              style={{ position: "absolute", left: 0, top: 0, width: `${VIRTUAL_WIDTH}px`, height: `${VIRTUAL_HEIGHT}px`, transform: `translate(${pan.x}px, ${pan.y}px) scale(${zoom})`, transformOrigin: "top left" }}
            >
              {lasso && (
                <div style={{ position: "absolute", left: lasso.x, top: lasso.y, width: lasso.w, height: lasso.h, border: "2px solid #2563eb", background: "rgba(37, 99, 235, 0.08)", borderRadius: 4, pointerEvents: "none", zIndex: 9999, boxSizing: "border-box" }} />
              )}
              {elements.map((el) => (
                <FloorElement
                  key={el.id}
                  el={el}
                  isSelected={el.id === selectedId}
                  isMultiSelected={multiSelected.includes(el.id)}
                  onSelect={(id) => { setMultiSelected([]); setSelectedId(id); }}
                  onMultiToggle={handleMultiToggle}
                  onDragStart={handleElementDragStart}
                  onRotateStart={handleRotateStart}
                  onResizeStart={handleResizeStart}
                  onEditMobile={(el) => setMobileEditElement(el)}
                  isResizing={resizingId === el.id}
                  language={language}
                  convidados={convidadosData}
                  isMobile={isMobile}
                  locked={el.type === "SALAO" ? venueLocked : false}
                  onToggleLock={toggleVenueLock}
                />
              ))}
            </div>
          </div>
        </div>

        {!isMobile && (
          <PropertiesPanel
            element={selectedEl}
            onChange={handleElementChange}
            onDelete={handleDelete}
            onClose={() => setSelectedId(null)}
            language={language}
            onOpenAllocation={(table) => setAllocationTable(table)}
            convidados={convidadosData}
          />
        )}
      </div>

      <button className={`mobileFab${sidebarOpen ? " open" : ""}`} onClick={() => setSidebarOpen((v) => !v)} aria-label={sidebarOpen ? "Fechar menu" : "Adicionar elemento"}>
        {sidebarOpen ? "✕" : "+"}
      </button>

      {isMobile && mobileEditEl && (
        <MobilePropertiesModal element={mobileEditEl} onChange={handleMobileElementChange} onDelete={handleMobileDelete} onClose={() => setMobileEditElement(null)} language={language} onOpenAllocation={(table) => setAllocationTable(table)} convidados={convidadosData} />
      )}

      {allocationTable && (
        <GuestAllocationModal table={allocationTable} convidados={convidadosData} onClose={() => setAllocationTable(null)} onAssign={handleAssignGuest} onUnassign={handleUnassignGuest} language={language} />
      )}

      {showReport && (
        <ReportPanel elements={elements} convidados={convidadosData} language={language} onClose={() => setShowReport(false)} />
      )}

      {showVenuePainter && (
        <VenuePainter language={language} onConfirm={handleVenueConfirm} onCancel={() => setShowVenuePainter(false)} />
      )}
    </div>
  );
}