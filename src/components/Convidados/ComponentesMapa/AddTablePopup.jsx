import { useState } from "react";
import { motion } from "framer-motion";
import { FaSave, FaPlus } from "react-icons/fa";
import axios from "axios";
import { toast } from "react-toastify";

export default function AddTablePopup({ show, setShow, tables, setTables, eventoId, loading, setLoading }) {
  const [newTable, setNewTable] = useState({ name: "", capacity: 5, x: 100, y: 100 });

  const handleAddTable = async () => {
    if (!newTable.name || !newTable.capacity) {
      toast.warning("Por favor, preencha o nome e a capacidade da mesa");
      return;
    }
    try {
      setLoading(true);
      const token = sessionStorage.getItem("token");
      const response = await axios.post(
        `${import.meta.env.VITE_APP_BACKEND_URL}/api/mesas/${eventoId}`,
        newTable,
        { headers: { Authorization: `Bearer ${token}` } }
      );
      setTables([...tables, response.data]);
      setNewTable({ name: "", capacity: 5, x: 100, y: 100 });
      setShow(false);
      toast.success("Mesa adicionada com sucesso!");
    } catch (error) {
      toast.error("Erro ao adicionar mesa");
      console.error("Erro ao adicionar mesa:", error);
    } finally {
      setLoading(false);
    }
  };

  if (!show) return null;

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
        <h3>🍽️ Adicionar nova mesa</h3>
        <div className="form-groupGUEST">
          <label htmlFor="nome_mesa">Nome da Mesa</label>
          <input
            id="nome_mesa"
            type="text"
            value={newTable.name}
            onChange={(e) => setNewTable({ ...newTable, name: e.target.value })}
            placeholder="Ex.: Mesa dos Amigos"
            disabled={loading}
          />
        </div>
        <div className="form-groupGUEST">
          <label htmlFor="capacidade_mesa">Capacidade</label>
          <select
            value={newTable.capacity}
            onChange={(e) => setNewTable({ ...newTable, capacity: parseInt(e.target.value) })}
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
            onClick={handleAddTable}
            disabled={loading}
            whileHover={{ scale: 1.03 }}
            whileTap={{ scale: 0.97 }}
          >
            {loading ? "Salvando..." : (
              <>
                <FaSave /> Salvar Mesa
              </>
            )}
          </motion.button>
        </div>
      </motion.div>
    </motion.div>
  );
}