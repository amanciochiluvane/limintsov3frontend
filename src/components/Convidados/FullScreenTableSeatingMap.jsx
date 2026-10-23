import { useState, useEffect, useRef, useCallback } from "react";
import axios from "axios";
import { toast } from "react-toastify";
import { motion } from "framer-motion";
import GuestsPanel from "./ComponentesMapa/GuestsPanel";
import TableCanvas from "./ComponentesMapa/TableCanvas";
import AddTablePopup from "./ComponentesMapa/AddTablePopup";
import EditTablePopup from "./ComponentesMapa/EditTablePopup";
import GuestPopup from "./ComponentesMapa/GuestPopup";
import { FaTimes, FaPlus, FaSearch, FaEdit, FaTrash } from "react-icons/fa";
import "./FullScreenTableSeatingMap.css";

export default function FullScreenTableSeatingMap({
  eventoId,
  guests,
  setGuests,
  updateStats,
  tables,
  setTables,
  availableGuests,
  setAvailableGuests,
  onClose,
}) {
  const [showAddTablePopup, setShowAddTablePopup] = useState(false);
  const [showEditTablePopup, setShowEditTablePopup] = useState(false);
  const [editTable, setEditTable] = useState(null);
  const [selectedGuest, setSelectedGuest] = useState(null);
  const [showGuestPopup, setShowGuestPopup] = useState(false);
  const [searchTerm, setSearchTerm] = useState("");
  const [loading, setLoading] = useState(false);
  const [scale, setScale] = useState(1);
  const [position, setPosition] = useState({ x: 0, y: 0 });
  const [showGuestsPanel, setShowGuestsPanel] = useState(false);
  const [selectedTable, setSelectedTable] = useState(null);
  const [selectedChair, setSelectedChair] = useState(null);
  const canvasPanelRef = useRef(null);
  const canvasRef = useRef(null);

  const calculateCanvasSize = useCallback((tables) => {
    if (!tables || tables.length === 0) {
      return { width: 1000, height: 1000, centerX: 500, centerY: 500 };
    }
    const padding = 100;
    const tableSize = 250;
    const spacing = 50;
    const columns = Math.ceil(Math.sqrt(tables.length));
    const rows = Math.ceil(tables.length / columns);
    const width = columns * (tableSize + spacing) + padding;
    const height = rows * (tableSize + spacing) + padding;
    const centerX = width / 2;
    const centerY = height / 2;
    return { width, height, centerX, centerY };
  }, []);

  const calculateInitialScale = useCallback(() => {
    if (!tables.length || !canvasPanelRef.current) return 1;
    const canvasSize = calculateCanvasSize(tables);
    const panelWidth = canvasPanelRef.current.offsetWidth;
    const panelHeight = canvasPanelRef.current.offsetHeight;
    const scaleX = panelWidth / canvasSize.width;
    const scaleY = panelHeight / canvasSize.height;
    return Math.min(scaleX, scaleY, 1);
  }, [tables, calculateCanvasSize]);

  const fetchTables = async () => {
    try {
      setLoading(true);
      setTables([]);
      const token = sessionStorage.getItem("token");
      if (!token) throw new Error("Token de autenticação não encontrado");
      const response = await axios.get(
        `${import.meta.env.VITE_APP_BACKEND_URL}/api/mesas/${eventoId}`,
        { headers: { Authorization: `Bearer ${token}` } }
      );
      if (!response.data || !Array.isArray(response.data)) {
        throw new Error("Resposta da API inválida ou sem dados");
      }
      setTables(response.data);
    } catch (error) {
      const errorMessage = error.response
        ? `Erro ${error.response.status}: ${error.response.data.message || error.message}`
        : `Erro de rede: ${error.message}`;
      toast.error(errorMessage);
      console.error("Erro ao buscar mesas:", errorMessage, error);
    } finally {
      setLoading(false);
    }
  };

  const handleAssignGuest = async (guest) => {
    if (!selectedTable || selectedChair === null) return;

    const table = tables.find((t) => t.id === selectedTable.id);
    const validade = guest.validade || 1;
    const occupiedSeats = guests
      .filter((g) => g.mesa_id === table.id)
      .reduce((sum, g) => sum + (g.validade || 1), 0);

    if (occupiedSeats + validade > table.capacity) {
      toast.warning("Não há cadeiras suficientes para este convidado!");
      return;
    }

    if (!window.confirm(`Deseja alocar ${guest.nome} na mesa ${table.name}?`)) {
      return;
    }

    try {
      setLoading(true);
      const token = sessionStorage.getItem("token");
      const response = await axios.put(
        `${import.meta.env.VITE_APP_BACKEND_URL}/api/convidados/${guest.id}`,
        { ...guest, mesa_id: table.id, mesa: table.name },
        { headers: { Authorization: `Bearer ${token}` } }
      );

      const updatedGuests = guests.map((g) =>
        g.id === guest.id ? { ...g, mesa_id: table.id, mesa_name: table.name } : g
      );

      setGuests(updatedGuests);
      setAvailableGuests(updatedGuests.filter((g) => !g.mesa_id));
      updateStats(updatedGuests);
      toast.success("Convidado alocado com sucesso!");
      setShowGuestsPanel(false);
      setSelectedTable(null);
      setSelectedChair(null);
    } catch (error) {
      toast.error("Erro ao alocar convidado");
      console.error("Erro ao alocar convidado:", error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchTables();
  }, [eventoId]);

  useEffect(() => {
    if (tables.length > 0 && canvasPanelRef.current) {
      const { centerX, centerY } = calculateCanvasSize(tables);
      const initialScale = calculateInitialScale();
      const panelWidth = canvasPanelRef.current.offsetWidth;
      const panelHeight = canvasPanelRef.current.offsetHeight;
      const offsetX = -centerX * initialScale + panelWidth / 2;
      const offsetY = -centerY * initialScale + panelHeight / 2;
      setPosition({ x: offsetX, y: offsetY });
      setScale(initialScale);
    }
  }, [tables, calculateCanvasSize, calculateInitialScale]);

  return (
    <motion.div
      className="full-screen-map-modal"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      style={{ width: "100vw", height: "100vh" }}
    >
      <div className="full-screen-map-content">
        <button className="close-popup-btn" onClick={onClose}>
          <FaTimes />
        </button>
        <div className="full-screen-map-header">
          <div className="header-content">
            <h2>Mapa de Mesas - Tela Cheia</h2>
            <p className="instructionsGuest">
              Para organizar os convidados, clique em uma cadeira vazia para abrir o painel de Convidados Sem Mesa. 
              Selecione um convidado e confirme para alocá-lo à mesa. Use o botão <FaPlus /> para criar novas mesas, 
              e clique nos ícones <FaEdit /> ou <FaTrash /> para editar ou remover uma mesa.
            </p>
          </div>
          <div className="full-screen-controls">
            <motion.button
              className="add-table-btn"
              onClick={() => setShowAddTablePopup(true)}
              disabled={loading}
              whileHover={{ scale: 1.05 }}
              whileTap={{ scale: 0.95 }}
            >
              <FaPlus /> Nova Mesa
            </motion.button>
            <div className="search-boxGUEST">
              <input
                type="text"
                placeholder="Buscar mesa..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
              />
              <FaSearch className="search-iconGUEST" />
            </div>
          </div>
        </div>
        <div className="full-screen-map-container">
          <GuestsPanel
            availableGuests={availableGuests}
            handleAssignGuest={handleAssignGuest}
            showGuestsPanel={showGuestsPanel}
            setShowGuestsPanel={setShowGuestsPanel}
            selectedTable={selectedTable}
          />
          <TableCanvas
            tables={tables}
            setTables={setTables}
            guests={guests}
            setGuests={setGuests}
            availableGuests={availableGuests}
            setAvailableGuests={setAvailableGuests}
            updateStats={updateStats}
            setSelectedGuest={setSelectedGuest}
            setShowGuestPopup={setShowGuestPopup}
            setEditTable={setEditTable}
            setShowEditTablePopup={setShowEditTablePopup}
            loading={loading}
            setLoading={setLoading}
            searchTerm={searchTerm}
            canvasSize={calculateCanvasSize(tables)}
            canvasPanelRef={canvasPanelRef}
            canvasRef={canvasRef}
            calculateInitialScale={calculateInitialScale}
            scale={scale}
            setScale={setScale}
            position={position}
            setPosition={setPosition}
            setSelectedTable={setSelectedTable}
            setSelectedChair={setSelectedChair}
            setShowGuestsPanel={setShowGuestsPanel}
          />
        </div>
        <AddTablePopup
          show={showAddTablePopup}
          setShow={setShowAddTablePopup}
          tables={tables}
          setTables={setTables}
          eventoId={eventoId}
          loading={loading}
          setLoading={setLoading}
        />
        <EditTablePopup
          show={showEditTablePopup}
          setShow={setShowEditTablePopup}
          editTable={editTable}
          setEditTable={setEditTable}
          tables={tables}
          setTables={setTables}
          guests={guests}
          loading={loading}
          setLoading={setLoading}
        />
        <GuestPopup
          show={showGuestPopup}
          setShow={setShowGuestPopup}
          selectedGuest={selectedGuest}
          guests={guests}
          setGuests={setGuests}
          availableGuests={availableGuests}
          setAvailableGuests={setAvailableGuests}
          updateStats={updateStats}
          loading={loading}
          setLoading={setLoading}
        />
      </div>
    </motion.div>
  );
}