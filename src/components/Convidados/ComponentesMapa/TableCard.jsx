import { motion } from "framer-motion";
import { FaEdit, FaTrash, FaUserAlt, FaChair } from "react-icons/fa";
import axios from "axios";
import { toast } from "react-toastify";

export default function TableCard({
  table,
  guests,
  onDragStart,
  setEditTable,
  setShowEditTablePopup,
  setSelectedGuest,
  setShowGuestPopup,
  loading,
  setLoading,
  setTables,
  updateStats,
  availableGuests,
  setAvailableGuests,
  setGuests,
  draggedTable,
  setSelectedTable, // Novo: para indicar a mesa selecionada
  setSelectedChair, // Novo: para indicar a cadeira selecionada
  setShowGuestsPanel, // Novo: para mostrar o GuestsPanel
}) {
  const calculateChairPositions = (capacity, radius = 80) => {
    const positions = [];
    for (let i = 0; i < capacity; i++) {
      const angle = (i / capacity) * 2 * Math.PI;
      positions.push({
        left: `calc(50% + ${radius * Math.cos(angle)}px)`,
        top: `calc(50% + ${radius * Math.sin(angle)}px)`,
      });
    }
    return positions;
  };

  const assignChairs = (tableGuests, capacity) => {
    const chairs = Array(capacity).fill(null);
    let chairIndex = 0;
    for (const guest of tableGuests) {
      const validade = guest.validade || 1;
      for (let i = 0; i < validade && chairIndex < capacity; i++) {
        chairs[chairIndex] = guest;
        chairIndex++;
      }
    }
    return chairs;
  };

  const handleDeleteTable = async (tableId) => {
    if (!window.confirm("Tem certeza que deseja remover esta mesa? Os convidados serão desalocados.")) {
      return;
    }
    try {
      setLoading(true);
      const token = sessionStorage.getItem("token");
      await axios.delete(
        `${import.meta.env.VITE_APP_BACKEND_URL}/api/mesas/${tableId}`,
        { headers: { Authorization: `Bearer ${token}` } }
      );
      const updatedGuests = guests.map((guest) =>
        guest.mesa_id === tableId ? { ...guest, mesa_id: null, mesa_name: null } : guest
      );
      setGuests(updatedGuests);
      setTables((prevTables) => prevTables.filter((table) => table.id !== tableId));
      setAvailableGuests(updatedGuests.filter((guest) => !guest.mesa_id));
      updateStats(updatedGuests);
      toast.success("Mesa removida com sucesso!");
    } catch (error) {
      toast.error("Erro ao remover mesa");
      console.error("Erro ao remover mesa:", error);
    } finally {
      setLoading(false);
    }
  };

  const handleChairClick = (chairIndex, guest) => {
    if (guest) {
      // Se a cadeira está ocupada, abrir o popup de detalhes do convidado
      setSelectedGuest(guest);
      setShowGuestPopup(true);
    } else {
      // Se a cadeira está vazia, abrir o GuestsPanel para selecionar um convidado
      setSelectedTable(table);
      setSelectedChair(chairIndex);
      setShowGuestsPanel(true);
    }
  };

  const tableGuests = guests.filter((g) => g.mesa_id === table.id);
  const occupiedSeats = tableGuests.reduce((sum, g) => sum + (g.validade || 1), 0);
  const isOvercapacity = occupiedSeats > table.capacity;
  const excessSeats = isOvercapacity ? occupiedSeats - table.capacity : 0;
  const chairPositions = calculateChairPositions(table.capacity);
  const isFull = occupiedSeats >= table.capacity;
  const fillPercentage = Math.min(100, (occupiedSeats / table.capacity) * 100);
  const chairAssignments = assignChairs(tableGuests, table.capacity);

  return (
    <motion.div
      id={`table-${table.id}`}
      className={`table-card ${isFull ? "full" : ""} ${isOvercapacity ? "overcapacity" : ""} ${draggedTable && draggedTable.id === table.id ? "dragging" : ""}`}
      style={{ left: table.x, top: table.y, transform: "translate(-50%, -50%)" }}
      onMouseDown={(e) => onDragStart(table, e)}
      onTouchStart={(e) => onDragStart(table, e)}
      initial={{ opacity: 0, scale: 0.9 }}
      animate={{ opacity: 1, scale: 1 }}
      transition={{ duration: 0.3 }}
      whileHover={{ scale: 1.02 }}
    >
      <div className="table-header">
        <div className="table-name-wrapper">
          <h4>{table.name}</h4>
        </div>
        <div className="table-header-right">
          <span className="capacity-badge">{occupiedSeats}/{table.capacity}</span>
          <button
            className="edit-table-btn"
            onClick={(e) => {
              e.stopPropagation();
              setEditTable({ id: table.id, name: table.name, capacity: table.capacity, x: table.x, y: table.y });
              setShowEditTablePopup(true);
            }}
            disabled={loading}
          >
            <FaEdit />
          </button>
          <button
            className="delete-table-btn"
            onClick={(e) => {
              e.stopPropagation();
              handleDeleteTable(table.id);
            }}
            disabled={loading}
          >
            <FaTrash />
          </button>
        </div>
      </div>
      {isOvercapacity && (
        <div className="overcapacity-alert">
          <span>
            ⚠️ Mesa {table.name} está superlotada! Excedeu o limite em {excessSeats} convidado
            {excessSeats > 1 ? "s" : ""}. Remova {excessSeats} convidado{excessSeats > 1 ? "s" : ""}.
          </span>
        </div>
      )}
      <div className="capacity-bar">
        <motion.div
          className="capacity-fill"
          initial={{ width: 0 }}
          animate={{ width: `${fillPercentage}%` }}
          transition={{ duration: 0.5 }}
        />
      </div>
      <div className="table-visualization">
        <div className="table-circle">
          {chairPositions.map((pos, index) => {
            const guest = chairAssignments[index];
            return (
              <motion.div
                key={index}
                className={`chair ${guest ? "occupied" : "empty"}`}
                style={pos}
                onClick={(e) => {
                  e.stopPropagation();
                  handleChairClick(index, guest);
                }}
                title={guest ? `${guest.nome} (${guest.validade || 1} cadeiras)` : "Cadeira vazia"}
              >
                <div className="chair-content">{guest ? <FaUserAlt /> : <FaChair />}</div>
              </motion.div>
            );
          })}
          <div className="table-center">
            <span>{table.name}</span>
          </div>
        </div>
      </div>
    </motion.div>
  );
}