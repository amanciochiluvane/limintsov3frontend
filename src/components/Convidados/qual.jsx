import { useState, useEffect, useRef } from "react";
import axios from "axios";
import { toast } from "react-toastify";
import { FaPlus, FaTrash, FaSave, FaChair, FaUserAlt, FaTimes, FaUserFriends, FaEdit, FaSearch, FaMap } from "react-icons/fa";
import { motion, AnimatePresence } from "framer-motion";
//import FullScreenTableSeatingMap from "./FullScreenTableSeatingMap";
import "./TableSeatingMap.css";

export default function TableSeatingMap({ eventoId, guests, setGuests, updateStats }) {
  const [tables, setTables] = useState([]);
  const [showAddTablePopup, setShowAddTablePopup] = useState(false);
  const [showEditTablePopup, setShowEditTablePopup] = useState(false);
  const [showFullScreenMap, setShowFullScreenMap] = useState(false);
  const [showGuestSelectionPopup, setShowGuestSelectionPopup] = useState(false);
  const [newTable, setNewTable] = useState({ name: "", capacity: 5 });
  const [editTable, setEditTable] = useState(null);
  const [availableGuests, setAvailableGuests] = useState([]);
  const [loading, setLoading] = useState(false);
  const [selectedGuest, setSelectedGuest] = useState(null);
  const [showGuestPopup, setShowGuestPopup] = useState(false);
  const [searchTerm, setSearchTerm] = useState("");
  const [currentPage, setCurrentPage] = useState(1);
  const [selectedTableId, setSelectedTableId] = useState(null);
  const [guestSearchTerm, setGuestSearchTerm] = useState("");
  const tablesPerPage = 8;
  const tablesContainerRef = useRef(null);

  useEffect(() => {
    fetchTables();
    setAvailableGuests(guests.filter(guest => !guest.mesa_id));
  }, [guests]);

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

      const tablesWithPosition = response.data.map((table) => {
        const existingTable = tables.find((t) => t.id === table.id);
        return {
          ...table,
          x: existingTable?.x ?? 100,
          y: existingTable?.y ?? 100,
        };
      });

      setTables(tablesWithPosition);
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

  const filteredTables = tables.filter(table =>
    table.name.toLowerCase().includes(searchTerm.toLowerCase())
  );

  const indexOfLastTable = currentPage * tablesPerPage;
  const indexOfFirstTable = indexOfLastTable - tablesPerPage;
  const currentTables = filteredTables.slice(indexOfFirstTable, indexOfLastTable);
  const totalPages = Math.ceil(filteredTables.length / tablesPerPage);

  const paginate = (pageNumber) => {
    setCurrentPage(pageNumber);
    tablesContainerRef.current?.scrollTo({ top: 0, behavior: 'smooth' });
  };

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
      setTables([response.data, ...tables]);
      setNewTable({ name: "", capacity: 5 });
      setShowAddTablePopup(false);
      setCurrentPage(1);
      toast.success("Mesa adicionada com sucesso!");
    } catch (error) {
      toast.error("Erro ao adicionar mesa");
      console.error("Erro ao adicionar mesa:", error);
    } finally {
      setLoading(false);
    }
  };

  const handleEditTable = async () => {
    if (!editTable.name || !editTable.capacity) {
      toast.warning("Por favor, preencha o nome e a capacidade da mesa");
      return;
    }
    const occupiedSeats = guests
      .filter(g => g.mesa_id === editTable.id)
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
        { name: editTable.name, capacity: editTable.capacity },
        { headers: { Authorization: `Bearer ${token}` } }
      );
      setTables(tables.map(table => table.id === editTable.id ? response.data : table));
      setEditTable(null);
      setShowEditTablePopup(false);
      toast.success("Mesa atualizada com sucesso!");
    } catch (error) {
      toast.error("Erro ao atualizar mesa");
      console.error("Erro ao atualizar mesa:", error);
    } finally {
      setLoading(false);
    }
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
      const updatedGuests = guests.map(guest =>
        guest.mesa_id === tableId ? { ...guest, mesa_id: null, mesa_name: null } : guest
      );
      setGuests(updatedGuests);
      setTables(tables.filter(table => table.id !== tableId));
      setAvailableGuests(updatedGuests.filter(guest => !guest.mesa_id));
      updateStats(updatedGuests);
      toast.success("Mesa removida com sucesso!");
    } catch (error) {
      toast.error("Erro ao remover mesa");
      console.error("Erro ao remover mesa:", error);
    } finally {
      setLoading(false);
    }
  };

  const handleAssignGuest = async (guestId, tableId) => {
    const table = tables.find(t => t.id === tableId);
    const guest = guests.find(g => g.id === guestId);
    const validade = guest.validade || 1;
    const occupiedSeats = guests
      .filter(g => g.mesa_id === tableId)
      .reduce((sum, g) => sum + (g.validade || 1), 0);
    
    if (occupiedSeats + validade > table.capacity) {
      toast.warning("Não há cadeiras suficientes para este convidado!", {
        style: { zIndex: 100001010112 }
      });
      return;
    }
    try {
      setLoading(true);
      const token = sessionStorage.getItem("token");
      const response = await axios.put(
        `${import.meta.env.VITE_APP_BACKEND_URL}/api/convidados/${guestId}`,
        { ...guest, mesa_id: tableId, mesa: table.name },
        { headers: { Authorization: `Bearer ${token}` } }
      );
      const updatedGuests = guests.map(g =>
        g.id === guestId ? { ...g, mesa_id: tableId, mesa_name: table.name } : g
      );
      setGuests(updatedGuests);
      setAvailableGuests(updatedGuests.filter(g => !g.mesa_id));
      updateStats(updatedGuests);
      toast.success("Convidado alocado com sucesso!");
      setShowGuestSelectionPopup(false);
    } catch (error) {
      toast.error("Erro ao alocar convidado");
      console.error("Erro ao alocar convidado:", error);
    } finally {
      setLoading(false);
    }
  };

  const handleRemoveGuestFromTable = async (guestId) => {
    try {
      setLoading(true);
      const token = sessionStorage.getItem("token");
      const guest = guests.find(g => g.id === guestId);
      const response = await axios.put(
        `${import.meta.env.VITE_APP_BACKEND_URL}/api/convidados/${guestId}`,
        { ...guest, mesa_id: null, mesa_name: null },
        { headers: { Authorization: `Bearer ${token}` } }
      );
      const updatedGuests = guests.map(g =>
        g.id === guestId ? { ...g, mesa_id: null, mesa_name: null } : g
      );
      setGuests(updatedGuests);
      setAvailableGuests(updatedGuests.filter(g => !g.mesa_id));
      updateStats(updatedGuests);
      setShowGuestPopup(false);
      toast.success("Convidado removido da mesa com sucesso!");
    } catch (error) {
      toast.error("Erro ao remover convidado da mesa");
      console.error("Erro ao remover convidado da mesa:", error);
    } finally {
      setLoading(false);
    }
  };

  const calculateChairPositions = (capacity, radius = 60) => {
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

  const handleChairClick = (guest, tableId) => {
    if (guest) {
      setSelectedGuest(guest);
      setShowGuestPopup(true);
    } else {
      setSelectedTableId(tableId);
      setShowGuestSelectionPopup(true);
    }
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

  const openEditTablePopup = (table) => {
    setEditTable({ id: table.id, name: table.name, capacity: table.capacity });
    setShowEditTablePopup(true);
  };

  const getOvercapacityTables = () => {
    return tables.filter(table => {
      const tableGuests = guests.filter(g => g.mesa_id === table.id);
      const occupiedSeats = tableGuests.reduce((sum, g) => sum + (g.validade || 1), 0);
      return occupiedSeats > table.capacity;
    });
  };

  const filteredAvailableGuests = availableGuests.filter(guest =>
    guest.nome.toLowerCase().includes(guestSearchTerm.toLowerCase())
  );

  const renderTablesGrid = () => {
    return (
      <>
        <div className="tables-grid">
          {currentTables.map((table) => {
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
                key={table.id}
                id={`table-${table.id}`}
                className={`table-card ${isFull ? 'full' : ''} ${isOvercapacity ? 'overcapacity' : ''}`}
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
                    <span className="capacity-badge">
                      {occupiedSeats}/{table.capacity}
                    </span>
                    <button
                      className="edit-table-btn"
                      onClick={(e) => {
                        e.stopPropagation();
                        openEditTablePopup(table);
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
                    <span>⚠️ Mesa {table.name} está superlotada! Excedeu o limite em {excessSeats} convidado{excessSeats > 1 ? 's' : ''}. Remova {excessSeats} convidado{excessSeats > 1 ? 's' : ''}.</span>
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
                            handleChairClick(guest, table.id);
                          }}
                          title={guest ? `${guest.nome} (${guest.validade || 1} cadeiras)` : "Cadeira vazia"}
                        >
                          <div className="chair-content">
                            {guest ? <FaUserAlt /> : <FaChair />}
                          </div>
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
          })}
        </div>

        {totalPages > 1 && (
          <div className="pagination-controls">
            <button
              onClick={() => paginate(Math.max(1, currentPage - 1))}
              disabled={currentPage === 1}
            >
              &lt;
            </button>
            
            {Array.from({ length: Math.min(5, totalPages) }, (_, i) => {
              let pageNum;
              if (totalPages <= 5) {
                pageNum = i + 1;
              } else if (currentPage <= 3) {
                pageNum = i + 1;
              } else if (currentPage >= totalPages - 2) {
                pageNum = totalPages - 4 + i;
              } else {
                pageNum = currentPage - 2 + i;
              }
              return (
                <button
                  key={pageNum}
                  onClick={() => paginate(pageNum)}
                  className={currentPage === pageNum ? "active" : ""}
                >
                  {pageNum}
                </button>
              );
            })}
            
            <button
              onClick={() => paginate(Math.min(totalPages, currentPage + 1))}
              disabled={currentPage === totalPages}
            >
              &gt;
            </button>
          </div>
        )}
      </>
    );
  };

  return (
    <motion.section
      className="table-seating-map"
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.5 }}
    >
      <div className="header">
        <div>
          <h2 style={{color:"#333"}}>Mapa de Mesas</h2>
          <p>Clique em uma cadeira vazia para alocar um convidado ou abra o mapa em tela cheia</p>
        </div>
        <div className="header-buttons">
          <motion.button
            className="add-table-btn"
            onClick={() => setShowAddTablePopup(true)}
            disabled={loading}
            whileHover={{ scale: 1.05 }}
            whileTap={{ scale: 0.95 }}
          >
            <FaPlus /> Nova Mesa
          </motion.button>
          <motion.button
            className="open-map-btn"
            //onClick={() => setShowFullScreenMap(true)}
            disabled={loading}
            whileHover={{ scale: 1.05 }}
            whileTap={{ scale: 0.95 }}
          >
            <FaMap /> Abrir Mapa
          </motion.button>
        </div>
      </div>

      {getOvercapacityTables().length > 0 && (
        <div className="overcapacity-log">
          <h3 style={{color: "#d32f2f"}}>⚠️ Mesas Superlotadas</h3>
          <ul>
            {getOvercapacityTables().map(table => {
              const tableGuests = guests.filter(g => g.mesa_id === table.id);
              const occupiedSeats = tableGuests.reduce((sum, g) => sum + (g.validade || 1), 0);
              const excessSeats = occupiedSeats - table.capacity;
              return (
                <li key={table.id}>
                  Mesa {table.name}: {occupiedSeats}/{table.capacity} ({excessSeats} convidado{excessSeats > 1 ? 's' : ''} a mais)
                  <button
                    className="edit-table-btn12"
                    onClick={() => openEditTablePopup(table)}
                    disabled={loading}
                  >
                    <FaEdit /> 
                  </button>
                </li>
              );
            })}
          </ul>
        </div>
      )}

      <AnimatePresence>
        {showAddTablePopup && (
          <motion.div
            className="modal-overlay"
            onClick={(e) => e.target === e.currentTarget && setShowAddTablePopup(false)}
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
                  placeholder="Ex.: Amigos"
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
                  {[5, 10, 15, 20].map(num => (
                    <option key={num} value={num}>{num} pessoas</option>
                  ))}
                </select>
              </div>
              <div className="popup-actions">
                <motion.button
                  className="cancel-btn"
                  onClick={() => setShowAddTablePopup(false)}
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
                  {loading ? "Salvando..." : <><FaSave /> Salvar Mesa</>}
                </motion.button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      <AnimatePresence>
        {showEditTablePopup && editTable && (
          <motion.div
            className="modal-overlay"
            onClick={(e) => e.target === e.currentTarget && setShowEditTablePopup(false)}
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
                  placeholder="Ex: Mesa dos Amigos"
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
                  {[5, 10, 15, 20].map(num => (
                    <option key={num} value={num}>{num} pessoas</option>
                  ))}
                </select>
              </div>
              <div className="popup-actions">
                
                <motion.button
                  className="cancel-btn"
                  onClick={() => setShowEditTablePopup(false)}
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
                  {loading ? "Salvando..." : <><FaSave /> Salvar Alterações</>}
                </motion.button>
              </div>
               <motion.button
            className="open-map-btn"
           // onClick={() => setShowFullScreenMap(true)}
            disabled={loading}
            whileHover={{ scale: 1.05 }}
            whileTap={{ scale: 0.95 }}
          >
            <FaMap /> Abrir Mapa
          </motion.button>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      <AnimatePresence>
        {showGuestPopup && selectedGuest && (
          <motion.div
            className="modal-overlay"
            onClick={() => setShowGuestPopup(false)}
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
              <button 
                className="close-popup-btn"
                onClick={() => setShowGuestPopup(false)}
              >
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
                    <FaUserFriends /> {selectedGuest.validade || 1} pessoa{selectedGuest.validade !== 1 ? 's' : ''}
                  </span>
                </div>
                
                <div className="detail-itemGUEST">
                  <span className="detail-label">Status:</span>
                  <span className={`detail-value status-${selectedGuest.confirmado ? 'confirmed' : 'pending'}`}>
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
        )}
      </AnimatePresence>

      <AnimatePresence>
        {showGuestSelectionPopup && (
          <motion.div
            className="modal-overlay"
            onClick={() => setShowGuestSelectionPopup(false)}
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
          >
            <motion.div
              className="modal-contentGUEST"
              onClick={(e) => e.stopPropagation()}
              initial={{ scale: 0.9, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.9, opacity: 0 }}
              transition={{ type: "spring", damping: 25 }}
            >
              <h3>👥 Selecionar Convidado</h3>
              <div className="search-boxGUEST">
                <input
                  type="text"
                  placeholder="Buscar convidado..."
                  value={guestSearchTerm}
                  onChange={(e) => setGuestSearchTerm(e.target.value)}
                />
                <FaSearch className="search-iconGUEST" />
              </div>
              <div className="guest-list-selection">
                {filteredAvailableGuests.length > 0 ? (
                  filteredAvailableGuests.map(guest => (
                    <motion.div
                      key={guest.id}
                      className="guest-item"
                      onClick={() => handleAssignGuest(guest.id, selectedTableId)}
                      whileHover={{ scale: 1.02 }}
                      whileTap={{ scale: 0.98 }}
                    >
                      <div className="guest-avatar">
                        <FaUserAlt />
                      </div>
                      <div className="guest-info">
                        <span className="guest-name">{guest.nome}</span>
                        <span className="guest-people">
                          <FaUserFriends /> {guest.validade || 1}
                        </span>
                      </div>
                    </motion.div>
                  ))
                ) : (
                  <div className="empty-state">
                    <p>Nenhum convidado disponível</p>
                  </div>
                )}
              </div>
              <div className="popup-actions">
                <motion.button
                  className="cancel-btn"
                  onClick={() => setShowGuestSelectionPopup(false)}
                  whileHover={{ scale: 1.03 }}
                  whileTap={{ scale: 0.97 }}
                >
                  Cancelar
                </motion.button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
