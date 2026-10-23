import { motion } from "framer-motion";
import { FaTimes, FaUserAlt, FaUserFriends, FaTrash } from "react-icons/fa";
import axios from "axios";
import { toast } from "react-toastify";

export default function GuestPopup({
  show,
  setShow,
  selectedGuest,
  guests,
  setGuests,
  availableGuests,
  setAvailableGuests,
  updateStats,
  loading,
  setLoading,
}) {
  const handleRemoveGuestFromTable = async (guestId) => {
    try {
      setLoading(true);
      const token = sessionStorage.getItem("token");
      const guest = guests.find((g) => g.id === guestId);
      const response = await axios.put(
        `${import.meta.env.VITE_APP_BACKEND_URL}/api/convidados/${guestId}`,
        { ...guest, mesa_id: null, mesa_name: null },
        { headers: { Authorization: `Bearer ${token}` } }
      );
      const updatedGuests = guests.map((g) =>
        g.id === guestId ? { ...g, mesa_id: null, mesa_name: null } : g
      );
      setGuests(updatedGuests);
      setAvailableGuests(updatedGuests.filter((g) => !g.mesa_id));
      updateStats(updatedGuests);
      setShow(false);
      toast.success("Convidado removido da mesa com sucesso!");
    } catch (error) {
      toast.error("Erro ao remover convidado da mesa");
      console.error("Erro ao remover convidado da mesa:", error);
    } finally {
      setLoading(false);
    }
  };

  if (!show || !selectedGuest) return null;

  return (
    <motion.div
      className="modal-overlay"
      onClick={() => setShow(false)}
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
    >
      <motion.div
        className="guest-popup-content"
        onClick={(e) => e.stopPropagation()}
        initial={{ scale: 0.9, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        exit={{ scale: 0.9, opacity: 0 }}
        transition={{ type: "spring", damping: 25 }}
      >
        <button className="close-popup-btn" onClick={() => setShow(false)}>
          <FaTimes />
        </button>
        <div className="guest-popup-header">
          <div className="guest-avatar">
            <FaUserAlt />
          </div>
          <h3>{selectedGuest.nome}</h3>
          <span className="guest-status">Convidado</span>
        </div>
        <div className="guest-details">
          <div className="detail-itemGUEST">
            <span className="detail-label">Mesa:</span>
            <span className="detail-value">{selectedGuest.mesa_name || "Não alocado"}</span>
          </div>
          <div className="detail-itemGUEST">
            <span className="detail-label"> No. Convidados:</span>
            <span className="detail-value">
              <FaUserFriends /> {selectedGuest.validade || 1} pessoa{selectedGuest.validade !== 1 ? "s" : ""}
            </span>
          </div>
          <div className="detail-itemGUEST">
            <span className="detail-label">Status:</span>
            <span className={`detail-value status-${selectedGuest.confirmado ? "confirmed" : "pending"}`}>
              {selectedGuest.status}
            </span>
          </div>
        </div>
        <div className="guest-popup-actions">
          <motion.button
            className="remove-guest-btn"
            onClick={() => handleRemoveGuestFromTable(selectedGuest.id)}
            disabled={loading}
            whileHover={{ scale: 1.03 }}
            whileTap={{ scale: 0.97 }}
          >
            <FaTrash /> Remover da Mesa
          </motion.button>
        </div>
      </motion.div>
    </motion.div>
  );
}