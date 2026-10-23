import { useState, useEffect, useRef } from "react";
import axios from "axios";
import { toast } from "react-toastify";
import "./SimpleTableSeatingMap.css";

export default function SimpleTableSeatingMap({ eventoId, guests, highlightedTableId }) {
  const [tables, setTables] = useState([]);
  const [loading, setLoading] = useState(false);
  const tableRefs = useRef({}); // Objeto para armazenar referências das mesas

  useEffect(() => {
    if (eventoId) {
      fetchTables();
    }
  }, [eventoId]);

  const fetchTables = async () => {
    try {
      setLoading(true);
      const token = sessionStorage.getItem("token");
      if (!token) throw new Error("Token de autenticação não encontrado");
      const response = await axios.get(
        `${import.meta.env.VITE_APP_BACKEND_URL}/api/mesas/${eventoId}`,
        { headers: { Authorization: `Bearer ${token}` } }
      );
      if (!response.data || !Array.isArray(response.data)) {
        throw new Error("Resposta da API inválida ou sem dados");
      }
      const tablesWithPosition = response.data.map(table => ({
        ...table,
        x: table.x ?? 100,
        y: table.y ?? 100
      }));
      setTables(tablesWithPosition);
    } catch (error) {
      console.error("Erro ao buscar mesas:", error);
      toast.error("Erro ao buscar mesas: " + error.message);
    } finally {
      setLoading(false);
    }
  };

  // Efeito para rolar até a mesa destacada
  useEffect(() => {
    if (highlightedTableId && tableRefs.current[highlightedTableId]) {
      tableRefs.current[highlightedTableId].scrollIntoView({
        behavior: "smooth",
        block: "center", // Centraliza verticalmente
        inline: "center" // Centraliza horizontalmente
      });
    }
  }, [highlightedTableId]);

  return (
    <section className="simple-table-seating-map">
      <div className="header">
        <h2>Visualização do Mapa de Mesas</h2>
        <p>Veja a disposição das mesas</p>
      </div>
      <div className="seating-container">
        <div className="tables-panel">
          {loading ? (
            <div className="loading-state">
              <div className="loading-spinner"></div>
              <p>Carregando mesas...</p>
            </div>
          ) : tables.length === 0 ? (
            <div className="no-tables-message">
              <p>Nenhuma mesa criada ainda.</p>
            </div>
          ) : (
            tables.map(table => (
              <div
                key={table.id}
                className={`table-card ${table.shape} ${highlightedTableId === table.id ? 'highlighted' : ''}`}
                style={{
                  left: `${table.x}px`,
                  top: `${table.y}px`,
                }}
                ref={(el) => (tableRefs.current[table.id] = el)} // Associa a referência à mesa
              >
                <div className="table-header">
                  <h4>{table.name}</h4>
                  <span>
                    Cap:
                    {table.capacity}
                  </span>
                </div>
                <div className={table.shape === "circular" ? "table-circle" : "table-rectangular"} />
              </div>
            ))
          )}
        </div>
      </div>
    </section>
  );
}