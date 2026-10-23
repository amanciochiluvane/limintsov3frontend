import { motion } from "framer-motion";
import { FaSave } from "react-icons/fa";
import axios from "axios";
import { toast } from "react-toastify";

export default function EditTablePopup({
  show,
  setShow,
  editTable,
  setEditTable,
  tables,
  setTables,
  guests,
  loading,
  setLoading,
}) {
  const handleEditTable = async () => {
    if (!editTable.name || !editTable.capacity) {
      toast.warning("Por favor, preencha o nome e a capacidade da mesa");
      return;
    }
    const occupiedSeats = guests
      .filter((g) => g.mesa_id === editTable.id)
      .reduce((sum, g) => sum + (g.validade || 1), 0);
    if (editTable.capacity < occupiedSeats) {
      toast.warning("A nova capacidade não pode ser menor que o número de cadeiras ocupadas!");
      return;
    }
    try {
      setLoading(true);
      const token = sessionStorage.getItem("token");
      const response = await axios.put(
        `${import.meta.env.VITE_APP_BACKEND_URL}/api/mesas/${editTable.id}`,
        { name: editTable.name, capacity: editTable.capacity, x: editTable.x, y: editTable.y },
        { headers: { Authorization: `Bearer ${token}` } }
      );
      setTables(tables.map((table) => (table.id === editTable.id ? response.data : table)));
      setEditTable(null);
      setShow(false);
      toast.success("Mesa atualizada com sucesso!");
    } catch (error) {
      toast.error("Erro ao atualizar mesa");
      console.error("Erro ao atualizar mesa:", error);
    } finally {
      setLoading(false);
    }
  };

  if (!show || !editTable) return null;

  return (
    <motion.div
      className="modal-overlay"
      onClick={(e) => e.target === e.currentTarget && setShow(false)}
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
    >
      <motion.div
        className="modal-contentGUEST"
        initial={{ scale: 0.9, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        exit={{ scale: 0.9, opacity: 0 }}
        transition={{ type: "spring", damping: 25 }}
      >
        <h3>✏️ Editar Mesa</h3>
        <div className="form-groupGUEST">
          <label>Nome da Mesa</label>
          <input
            type="text"
            value={editTable.name}
            onChange={(e) => setEditTable({ ...editTable, name: e.target.value })}
            placeholder="Ex:Amigos"
            disabled={loading}
          />
        </div>
        <div className="form-groupGUEST">
          <label>Capacidade</label>
          <select
            value={editTable.capacity}
            onChange={(e) => setEditTable({ ...editTable, capacity: parseInt(e.target.value) })}
            disabled={loading}
          >
            {[5, 10, 15, 20].map((num) => (
              <option key={num} value={num}>{num} pessoas</option>
            ))}
          </select>
        </div>
        <div className="popup-actions">
          <motion.button
            className="cancel-btn"
            onClick={() => setShow(false)}
            whileHover={{ scale: 1.03 }}
            whileTap={{ scale: 0.97 }}
          >
            Cancelar
          </motion.button>
          <motion.button
            className="save-btn"
            onClick={handleEditTable}
            disabled={loading}
            whileHover={{ scale: 1.03 }}
            whileTap={{ scale: 0.97 }}
          >
            {loading ? "Salvando..." : (
              <>
                <FaSave /> Salvar Alterações
              </>
            )}
          </motion.button>
        </div>
      </motion.div>
    </motion.div>
  );
}