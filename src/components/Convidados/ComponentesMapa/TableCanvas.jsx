import { useEffect, useCallback, useRef, useState } from "react";
import { motion } from "framer-motion";
import { toast } from "react-toastify";
import TableCard from "./TableCard";
import ZoomControls from "./ZoomControls";
import { FaPlus } from "react-icons/fa";

export default function TableCanvas({
  tables,
  setTables,
  guests,
  setGuests,
  availableGuests,
  setAvailableGuests,
  updateStats,
  setSelectedGuest,
  setShowGuestPopup,
  setEditTable,
  setShowEditTablePopup,
  loading,
  setLoading,
  searchTerm,
  canvasSize,
  canvasPanelRef,
  canvasRef,
  calculateInitialScale,
  scale,
  setScale,
  position,
  setPosition,
  setSelectedTable,
  setSelectedChair,
  setShowGuestsPanel,
}) {
  const [isPanning, setIsPanning] = useState(false);
  const [panStart, setPanStart] = useState({ x: 0, y: 0 });
  const [touchDistance, setTouchDistance] = useState(null);

  const getTouchDistance = (touches) => {
    const [touch1, touch2] = touches;
    const dx = touch2.clientX - touch1.clientX;
    const dy = touch2.clientY - touch1.clientY;
    return Math.sqrt(dx * dx + dy * dy);
  };

  const handleWheel = useCallback(
    (e) => {
      e.preventDefault();
      const delta = e.deltaY > 0 ? -0.1 : 0.1;
      setScale((prev) => Math.max(0.1, Math.min(3, prev + delta)));
    },
    [setScale]
  );

  const handleTouchStart = useCallback(
    (e) => {
      if (e.touches.length === 1 && canvasPanelRef.current.contains(e.target)) {
        setIsPanning(true);
        const touch = e.touches[0];
        setPanStart({ x: touch.clientX - position.x, y: touch.clientY - position.y });
      } else if (e.touches.length === 2) {
        setIsPanning(false);
        setTouchDistance(getTouchDistance(e.touches));
      }
    },
    [position, canvasPanelRef]
  );

  const handleTouchMove = useCallback(
    (e) => {
      if (e.touches.length === 1 && isPanning) {
        const touch = e.touches[0];
        const newX = touch.clientX - panStart.x;
        const newY = touch.clientY - panStart.y;
        setPosition({ x: newX, y: newY });
      } else if (e.touches.length === 2) {
        const newDistance = getTouchDistance(e.touches);
        if (touchDistance) {
          const scaleChange = newDistance / touchDistance;
          setScale((prev) => Math.max(0.1, Math.min(3, prev * scaleChange)));
        }
        setTouchDistance(newDistance);
      }
    },
    [isPanning, panStart, touchDistance, setPosition, setScale]
  );

  const handleCanvasMouseDown = (e) => {
    if (e.target !== canvasRef.current) return;
    setIsPanning(true);
    setPanStart({ x: e.clientX - position.x, y: e.clientY - position.y });
  };

  const handleCanvasMouseMove = (e) => {
    if (isPanning) {
      const newX = e.clientX - panStart.x;
      const newY = e.clientY - panStart.y;
      setPosition({ x: newX, y: newY });
    }
  };

  const handleCanvasMouseUp = () => {
    setIsPanning(false);
  };

  useEffect(() => {
    const canvasPanel = canvasPanelRef.current;
    if (canvasPanel) {
      canvasPanel.addEventListener("wheel", handleWheel, { passive: false });
      canvasPanel.addEventListener("touchstart", handleTouchStart, { passive: false });
      canvasPanel.addEventListener("touchmove", handleTouchMove, { passive: false });
    }

    return () => {
      if (canvasPanel) {
        canvasPanel.removeEventListener("wheel", handleWheel);
        canvasPanel.removeEventListener("touchstart", handleTouchStart);
        canvasPanel.removeEventListener("touchmove", handleTouchMove);
      }
    };
  }, [handleWheel, handleTouchStart, handleTouchMove, canvasPanelRef]);

  const zoomIn = () => setScale((prev) => Math.min(3, prev + 0.1));
  const zoomOut = () => setScale((prev) => Math.max(0.1, prev - 0.1));
  const resetTransform = () => {
    setScale(calculateInitialScale());
    setPosition({ x: 0, y: 0 });
  };

  const filteredTables = tables.filter((table) =>
    table.name.toLowerCase().includes(searchTerm.toLowerCase())
  );

  const tableSize = 250;
  const spacing = 50;
  const columns = Math.ceil(Math.sqrt(tables.length));
  const rows = Math.ceil(tables.length / columns);

  return (
    <div
      className="canvas-panel"
      ref={canvasPanelRef}
      onMouseDown={handleCanvasMouseDown}
      onMouseMove={handleCanvasMouseMove}
      onMouseUp={handleCanvasMouseUp}
      onMouseLeave={handleCanvasMouseUp}
      style={{ width: "100%", height: "100%", overflow: "auto", touchAction: "none" }}
    >
      <ZoomControls zoomIn={zoomIn} zoomOut={zoomOut} resetTransform={resetTransform} />
      <div
        ref={canvasRef}
        className="canvas"
        style={{
          transform: `scale(${scale}) translate(${position.x}px, ${position.y}px)`,
          transformOrigin: "0 0",
          position: "relative",
          display: "grid",
          gridTemplateColumns: `repeat(${columns}, ${tableSize}px)`,
          gap: `${spacing}px`,
          padding: "50px",
        }}
      >
        {filteredTables.length > 0 ? (
          filteredTables.map((table, index) => (
            <TableCard
              key={table.id}
              table={table}
              guests={guests}
              setEditTable={setEditTable}
              setShowEditTablePopup={setShowEditTablePopup}
              setSelectedGuest={setSelectedGuest}
              setShowGuestPopup={setShowGuestPopup}
              loading={loading}
              setLoading={setLoading}
              setTables={setTables}
              updateStats={updateStats}
              availableGuests={availableGuests}
              setAvailableGuests={setAvailableGuests}
              setGuests={setGuests}
              setSelectedTable={setSelectedTable}
              setSelectedChair={setSelectedChair}
              setShowGuestsPanel={setShowGuestsPanel}
              onDragStart={(table, e) => {
                if (e.target.closest(".table-header, .chair, .edit-table-btn, .delete-table-btn")) {
                  return;
                }
                // Lógica de arrastar mesa aqui
              }}
            />
          ))
        ) : (
          <div className="empty-state">
            {searchTerm ? (
              <p>Nenhuma mesa encontrada para "{searchTerm}"</p>
            ) : (
              <>
                <div className="empty-illustration">
                  <div className="table-illustration">
                    <div className="table-top"></div>
                    <div className="table-leg"></div>
                  </div>
                  <div className="chair-illustration"></div>
                </div>
                <p>Nenhuma mesa criada ainda</p>
                <motion.button
                  className="add-table-btn"
                  onClick={() => setShowEditTablePopup(true)}
                  whileHover={{ scale: 1.05 }}
                  whileTap={{ scale: 0.95 }}
                >
                  <FaPlus /> Criar Primeira Mesa
                </motion.button>
              </>
            )}
          </div>
        )}
      </div>
    </div>
  );
}