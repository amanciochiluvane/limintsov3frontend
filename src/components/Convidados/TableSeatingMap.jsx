import { useState, useEffect, useRef } from "react";
import { FaPlus, FaTrash, FaSave, FaUserAlt, FaEdit, FaDownload } from "react-icons/fa";
import { motion, AnimatePresence } from "framer-motion";
import axios from "axios";
import { toast, ToastContainer } from "react-toastify";
import "react-toastify/dist/ReactToastify.css";
import html2canvas from "html2canvas";
import Cropper from "react-cropper";
import "cropperjs/dist/cropper.css";
import "./TableSeatingMap.css";

export default function TableSeatingMap({ eventoId, guests, setGuests, updateStats }) {
  const [tables, setTables] = useState([]);
  const [showAddTablePopup, setShowAddTablePopup] = useState(false);
  const [showEditTablePopup, setShowEditTablePopup] = useState(false);
  const [showGuestInfoPopup, setShowGuestInfoPopup] = useState(false);
  const [showAssignGuestPopup, setShowAssignGuestPopup] = useState(false);
  const [showCropperModal, setShowCropperModal] = useState(false);
  const [imageToCrop, setImageToCrop] = useState(null);
  const [selectedGuest, setSelectedGuest] = useState(null);
  const [selectedTableId, setSelectedTableId] = useState(null);
  const [newTable, setNewTable] = useState({ name: "", capacity: 5, shape: "circular", x: 100, y: 100 });
  const [editTable, setEditTable] = useState(null);
  const [availableGuests, setAvailableGuests] = useState([]);
  const [draggingTableId, setDraggingTableId] = useState(null);
  const [offset, setOffset] = useState({ x: 0, y: 0 });
  const [loading, setLoading] = useState(false);
  const containerRef = useRef(null);
  const cropperRef = useRef(null);

  useEffect(() => {
    fetchTables();
  }, [eventoId]);

  useEffect(() => {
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

  const handleAddTable = async () => {
    if (!newTable.name || !newTable.capacity || !["circular", "rectangular"].includes(newTable.shape)) {
      toast.warning("Por favor, preencha corretamente o nome, capacidade e formato da mesa");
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
      setNewTable({ name: "", capacity: 5, shape: "circular", x: 100, y: 100 });
      setShowAddTablePopup(false);
      toast.success("Mesa adicionada com sucesso!");
    } catch (error) {
      console.error("Erro ao adicionar mesa:", error);
      toast.error("Erro ao adicionar mesa: " + error.message);
    } finally {
      setLoading(false);
    }
  };

  const handleEditTable = async () => {
    if (!editTable.name || !editTable.capacity || !["circular", "rectangular"].includes(editTable.shape)) {
      toast.warning("Por favor, preencha corretamente o nome, capacidade e formato da mesa");
      return;
    }

    const occupiedSeats = guests
      .filter(g => g.mesa_id === editTable.id)
      .reduce((sum, g) => sum + (g.validade || 1), 0);
    if (editTable.capacity < occupiedSeats) {
      toast.warning(`A nova capacidade não pode ser menor que ${occupiedSeats} cadeiras ocupadas!`);
      return;
    }

    try {
      setLoading(true);
      const token = sessionStorage.getItem("token");
      const response = await axios.put(
        `${import.meta.env.VITE_APP_BACKEND_URL}/api/mesas/${editTable.id}`,
        { name: editTable.name, capacity: editTable.capacity, x: editTable.x, y: editTable.y, shape: editTable.shape },
        { headers: { Authorization: `Bearer ${token}` } }
      );
      setTables(tables.map(table => table.id === editTable.id ? response.data : table));
      setEditTable(null);
      setShowEditTablePopup(false);
      toast.success("Mesa atualizada com sucesso!");
    } catch (error) {
      console.error("Erro ao atualizar mesa:", error);
      toast.error("Erro ao atualizar mesa: " + error.message);
    } finally {
      setLoading(false);
    }
  };

  const handleDeleteTable = async (tableId, e) => {
    e.stopPropagation();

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
      console.error("Erro ao remover mesa:", error);
      toast.error("Erro ao remover mesa: " + error.message);
    } finally {
      setLoading(false);
    }
  };

 const handleDragStart = (e, tableId) => {
  e.preventDefault(); // Evita comportamento padrão (como seleção de texto ou rolagem)
  const table = tables.find(t => t.id === tableId);
  const rect = e.currentTarget.getBoundingClientRect();

  // Verifica se é um evento de toque ou de mouse
  const isTouch = e.type === "touchstart";
  const clientX = isTouch ? e.touches[0].clientX : e.clientX;
  const clientY = isTouch ? e.touches[0].clientY : e.clientY;

  setOffset({
    x: clientX - rect.left,
    y: clientY - rect.top,
  });
  setDraggingTableId(tableId);
};

const handleDrag = (e) => {
  if (!draggingTableId || !containerRef.current) return;

  e.preventDefault(); // Impede rolagem padrão em dispositivos touch

  const containerRect = containerRef.current.getBoundingClientRect();
  const panelRect = containerRef.current.querySelector('.tables-panel').getBoundingClientRect();

  // Verifica se é um evento de toque ou de mouse
  const isTouch = e.type === "touchmove";
  const clientX = isTouch ? e.touches[0].clientX : e.clientX;
  const clientY = isTouch ? e.touches[0].clientY : e.clientY;

  const newX = clientX - offset.x - containerRect.left + containerRef.current.scrollLeft;
  const newY = clientY - offset.y - containerRect.top + containerRef.current.scrollTop;

  const maxX = 2000 - 160; // Largura do tables-panel menos a largura da mesa
  const maxY = 1200 - 160; // Altura do tables-panel menos a altura da mesa
  const boundedX = Math.max(0, Math.min(newX, maxX));
  const boundedY = Math.max(0, Math.min(newY, maxY));

  setTables(tables.map(t =>
    t.id === draggingTableId
      ? { ...t, x: boundedX, y: boundedY }
      : t
  ));
};

const handleDragEnd = async (e) => {
  e.preventDefault(); // Evita comportamento padrão
  if (!draggingTableId) return;

  const table = tables.find(t => t.id === draggingTableId);

  try {
    setLoading(true);
    const token = sessionStorage.getItem("token");
    await axios.put(
      `${import.meta.env.VITE_APP_BACKEND_URL}/api/mesas/drag/${table.id}`,
      { name: table.name, capacity: table.capacity, x: table.x, y: table.y, shape: table.shape },
      { headers: { Authorization: `Bearer ${token}` } }
    );
  } catch (error) {
    console.error("Erro ao salvar posição da mesa:", error);
    toast.error("Erro ao salvar posição da mesa: " + error.message);
  } finally {
    setLoading(false);
    setDraggingTableId(null);
  }
};

  const assignGuest = async (guestId, tableId) => {
    const table = tables.find(t => t.id === tableId);
    const guest = guests.find(g => g.id === guestId);

    if (!guest) {
      toast.error("Convidado não encontrado");
      return;
    }

    const occupiedSeats = guests
      .filter(g => g.mesa_id === tableId)
      .reduce((sum, g) => sum + (g.validade || 1), 0);

    if (occupiedSeats + (guest.validade || 1) > table.capacity) {
      toast.warning("Não há cadeiras suficientes nesta mesa!");
      return;
    }

    if (!window.confirm(`Tem certeza que deseja alocar ${guest.nome} à mesa ${table.name}?`)) {
      return;
    }

    const updatedGuests = guests.map(g =>
      g.id === guestId
        ? { ...g, mesa_id: tableId, mesa_name: table.name }
        : g
    );

    setGuests(updatedGuests);
    setAvailableGuests(updatedGuests.filter(guest => !guest.mesa_id));
    updateStats(updatedGuests);
    setShowAssignGuestPopup(false);
    setSelectedTableId(null);
    toast.success(`${guest.nome} alocado à mesa ${table.name}!`);
  };

  const removeGuest = (guestId) => {
    if (!window.confirm(`Tem certeza que deseja remover o convidado da mesa?`)) {
      return;
    }

    const updatedGuests = guests.map(g =>
      g.id === guestId
        ? { ...g, mesa_id: null, mesa_name: null }
        : g
    );

    setGuests(updatedGuests);
    setAvailableGuests(updatedGuests.filter(guest => !guest.mesa_id));
    updateStats(updatedGuests);
    setShowGuestInfoPopup(false);
    setSelectedGuest(null);
    toast.success("Convidado removido da mesa!");
  };

  const openEditTable = (table, e) => {
    e.stopPropagation();
    setEditTable(table);
    setShowEditTablePopup(true);
  };

  const openGuestInfo = (guest, e) => {
    e.stopPropagation();
    setSelectedGuest(guest);
    setShowGuestInfoPopup(true);
  };

  const openAssignGuest = (tableId, e) => {
    e.stopPropagation();
    setSelectedTableId(tableId);
    setShowAssignGuestPopup(true);
  };

  const handleGenerateImage = async () => {
    if (!containerRef.current) return;

    try {
      setLoading(true);
      const panel = containerRef.current.querySelector('.tables-panel');
      const canvas = await html2canvas(panel, {
        scale: 2,
        useCORS: true,
        backgroundColor: '#ffffff',
        width: panel.scrollWidth,
        height: panel.scrollHeight
      });
      setImageToCrop(canvas.toDataURL('image/png'));
      setShowCropperModal(true);
      toast.info("Ajuste a área de recorte e clique em 'Salvar' para baixar a imagem.");
    } catch (error) {
      console.error("Erro ao gerar imagem:", error);
      toast.error("Erro ao gerar imagem: " + error.message);
    } finally {
      setLoading(false);
    }
  };

  const handleCropAndDownload = () => {
    if (!cropperRef.current) return;

    try {
      const cropper = cropperRef.current.cropper;
      const croppedCanvas = cropper.getCroppedCanvas({
        imageSmoothingQuality: 'high'
      });

      const link = document.createElement('a');
      link.href = croppedCanvas.toDataURL('image/png');
      link.download = `disposicao_mesas_do_evento.png`;
      link.click();
      setShowCropperModal(false);
      setImageToCrop(null);
      toast.success("Imagem recortada baixada com sucesso!");
    } catch (error) {
      console.error("Erro ao recortar imagem:", error);
      toast.error("Erro ao recortar imagem: " + error.message);
    }
  };

  const renderChairs = (table) => {
    const tableGuests = guests.filter(g => g.mesa_id === table.id);
    const occupiedSeats = tableGuests.reduce((sum, g) => sum + (g.validade || 1), 0);
    const seats = Array(table.capacity).fill(null);
    let pos = 0;
    tableGuests.forEach(guest => {
      const cadeiras = guest.validade || 1;
      for (let j = 0; j < cadeiras && pos < seats.length; j++) {
        seats[pos] = guest;
        pos++;
      }
    });

    if (table.shape === "circular") {
      const radius = 80;
      return seats.map((guest, i) => {
        const angle = (i / table.capacity) * 2 * Math.PI - Math.PI / 2;
        const chairX = radius * Math.cos(angle);
        const chairY = radius * Math.sin(angle);
        return (
          <div
            key={i}
            className={`chair ${guest ? "occupied" : "empty"}`}
            style={{
              transform: `translate(${chairX}px, ${chairY}px)`,
            }}
            onClick={(e) => (guest ? openGuestInfo(guest, e) : openAssignGuest(table.id, e))}
            title={guest ? `Ver informações de ${guest.nome}` : "Adicionar convidado"}
          >
            <FaUserAlt />
          </div>
        );
      });
    } else {
      const width = 160;
      const height = 100;
      const chairSize = 28;
      const spacing = 10;
      const totalSeats = table.capacity;
      const seatsPerSide = Math.ceil(totalSeats / 4);
      const chairs = [];

      const addChairs = (side, count, startX, startY, dx, dy) => {
        for (let i = 0; i < count && chairs.length < totalSeats; i++) {
          const guest = seats[chairs.length];
          const chairX = startX + i * dx;
          const chairY = startY + i * dy;
          chairs.push(
            <div
              key={chairs.length}
              className={`chair ${guest ? "occupied" : "empty"}`}
              style={{
                transform: `translate(${chairX}px, ${chairY}px)`,
              }}
              onClick={(e) => (guest ? openGuestInfo(guest, e) : openAssignGuest(table.id, e))}
              title={guest ? `Ver informações de ${guest.nome}` : "Adicionar convidado"}
            >
              <FaUserAlt />
            </div>
          );
        }
      };

      addChairs(
        "top",
        Math.min(seatsPerSide, totalSeats),
        -(width / 2) + chairSize / 2 + spacing,
        -(height / 2 + chairSize + 5),
        (width - chairSize - 2 * spacing) / (seatsPerSide - 1 || 1),
        0
      );

      addChairs(
        "bottom",
        Math.min(seatsPerSide, totalSeats - chairs.length),
        -(width / 2) + chairSize / 2 + spacing,
        height / 2 + 32,
        (width - chairSize - 2 * spacing) / (seatsPerSide - 1 || 1),
        0
      );

      addChairs(
        "left",
        Math.min(seatsPerSide, totalSeats - chairs.length),
        -(width / 2 + chairSize + 5),
        -(height / 2) + chairSize / 2 -2,
        0,
        (height - chairSize - 2 * -3) / (seatsPerSide - 1 || 1)
      );

      addChairs(
        "right",
        Math.min(seatsPerSide, totalSeats - chairs.length),
        width / 2 + 32,
        -(height / 2) + chairSize / 2 -2,
        0,
        (height - chairSize - 2 * -3) / (seatsPerSide - 1 || 1)
      );

      return chairs;
    }
  };

  return (
    <motion.section className="table-seating-map" initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ duration: 0.5 }}>
      <ToastContainer />
      <div className="header">
        <h2>Mapa de Mesas</h2>
        <p>Arraste as mesas para posicioná-las e clique nas cadeiras para gerenciar convidados</p>
        <div className="header-buttons">
          <button
            className="add-table-btn "
            onClick={() => setShowAddTablePopup(true)}
            disabled={loading}
          >
            <FaPlus /> {loading ? "Carregando..." : "Nova Mesa"}
          </button>
          <button
            className="generate-image-btn"
            onClick={handleGenerateImage}
            disabled={loading || tables.length === 0}
          >
            <FaDownload /> {loading ? "Gerando..." : "Gerar Imagem"}
          </button>
        </div>
      </div>

      <div
  className="seating-container"
  ref={containerRef}
  onMouseMove={handleDrag}
  onMouseUp={handleDragEnd}
  onMouseLeave={handleDragEnd}
  onTouchMove={handleDrag}
  onTouchEnd={handleDragEnd}
  onTouchCancel={handleDragEnd}
>
  <div className="tables-panel">
    {tables.length === 0 ? (
      <div className="no-tables-message">
        <p>Nenhuma mesa criada ainda. Clique em "Nova Mesa" para começar.</p>
      </div>
    ) : (
      tables.map(table => (
        <motion.div
          key={table.id}
          className={`table-card ${table.shape}`}
          style={{
            left: `${table.x}px`,
            top: `${table.y}px`,
            cursor: draggingTableId === table.id ? 'grabbing' : 'grab'
          }}
          draggable={false}
          onMouseDown={(e) => handleDragStart(e, table.id)}
          onTouchStart={(e) => handleDragStart(e, table.id)} // Adiciona evento de toque
          whileHover={{ scale: 1.02 }}
          whileTap={{ scale: 0.98 }}
        >
          <div className="table-header">
            <h4>{table.name}</h4>
            <span>
              {guests.filter(g => g.mesa_id === table.id).reduce((sum, g) => sum + (g.validade || 1), 0)}/{table.capacity}
            </span>
            <div>
              <button
                className="delete-btn"
                onClick={(e) => handleDeleteTable(table.id, e)}
                title="Remover mesa"
              >
                <FaTrash />
              </button>
              <button className="edit-btn" onClick={(e) => openEditTable(table, e)} title="Editar mesa">
                <FaEdit />
              </button>
            </div>
          </div>
          <div className={table.shape === "circular" ? "table-circle" : "table-rectangular"} />
          {renderChairs(table)}
        </motion.div>
      ))
    )}
  </div>
</div>

      <AnimatePresence>
        {showAddTablePopup && (
          <motion.div
            className="modal-overlay"
            onClick={() => setShowAddTablePopup(false)}
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
          >
            <motion.div
              className="modal-content-editar-mesa"
              onClick={(e) => e.stopPropagation()}
              initial={{ scale: 0.9, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.9, opacity: 0 }}
            >
              <h3>Adicionar Mesa</h3>
              <input
                type="text"
                value={newTable.name}
                onChange={(e) => setNewTable({ ...newTable, name: e.target.value })}
                placeholder="Nome da mesa"
                disabled={loading}
              />
              <select
                value={newTable.capacity}
                onChange={(e) => setNewTable({ ...newTable, capacity: parseInt(e.target.value) })}
                disabled={loading}
              >
                <option value={5}>5 cadeiras</option>
                <option value={10}>10 cadeiras</option>
                <option value={15}>15 cadeiras</option>
                <option value={20}>20 cadeiras</option>
              </select>
              <select
                value={newTable.shape}
                onChange={(e) => setNewTable({ ...newTable, shape: e.target.value })}
                disabled={loading}
              >
                <option value="circular">Circular</option>
                <option value="rectangular">Retangular</option>
              </select>
              <div className="modal-actions">
                <button
                  onClick={() => setShowAddTablePopup(false)}
                  disabled={loading}
                >
                  Cancelar
                </button>
                <button
                  onClick={handleAddTable}
                  disabled={loading}
                >
                  {loading ? "Salvando..." : <><FaSave /> Salvar Mesa</>}
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      <AnimatePresence>
        {showEditTablePopup && editTable && (
          <motion.div
            className="modal-overlay"
            onClick={() => setShowEditTablePopup(false)}
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
          >
            <motion.div
              className="modal-content-editar-mesa"
              onClick={(e) => e.stopPropagation()}
              initial={{ scale: 0.9, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.9, opacity: 0 }}
            >
              <h3>Editar Mesa</h3>
              <input
                type="text"
                value={editTable.name}
                onChange={(e) => setEditTable({ ...editTable, name: e.target.value })}
                placeholder="Nome da mesa"
                disabled={loading}
              />
              <select
                value={editTable.capacity}
                onChange={(e) => setEditTable({ ...editTable, capacity: parseInt(e.target.value) })}
                disabled={loading}
              >
                <option value={5}>5 cadeiras</option>
                <option value={10}>10 cadeiras</option>
                <option value={15}>15 cadeiras</option>
                <option value={20}>20 cadeiras</option>
              </select>
              <select
                value={editTable.shape}
                onChange={(e) => setEditTable({ ...editTable, shape: e.target.value })}
                disabled={loading}
              >
                <option value="circular">Circular</option>
                <option value="rectangular">Retangular</option>
              </select>
              <div className="modal-actions">
                <button
                  onClick={() => setShowEditTablePopup(false)}
                  disabled={loading}
                >
                  Cancelar
                </button>
                <button
                  onClick={handleEditTable}
                  disabled={loading}
                >
                  {loading ? "Salvando..." : <><FaSave /> Salvar Alterações</>}
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      <AnimatePresence>
        {showGuestInfoPopup && selectedGuest && (
          <motion.div
            className="modal-overlay"
            onClick={() => setShowGuestInfoPopup(false)}
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
          >
            <motion.div
              className="modal-content-editar-mesa"
              onClick={(e) => e.stopPropagation()}
              initial={{ scale: 0.9, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.9, opacity: 0 }}
            >
              <h3>Informações do Convidado</h3>
              <p><strong>Nome:</strong> {selectedGuest.nome}</p>
              <p><strong>Cadeiras Ocupadas:</strong> {selectedGuest.validade || 1}</p>
              <p><strong>Mesa:</strong> {selectedGuest.mesa_name || "Nenhuma"}</p>
              <div className="modal-actions">
                <button
                  onClick={() => setShowGuestInfoPopup(false)}
                  disabled={loading}
                >
                  Fechar
                </button>
                <button
                  onClick={() => removeGuest(selectedGuest.id)}
                  disabled={loading}
                >
                  Remover da Mesa
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      <AnimatePresence>
        {showAssignGuestPopup && selectedTableId && (
          <motion.div
            className="modal-overlay"
            onClick={() => setShowAssignGuestPopup(false)}
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
          >
            <motion.div
              className="modal-content-editar-mesa"
              onClick={(e) => e.stopPropagation()}
              initial={{ scale: 0.9, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.9, opacity: 0 }}
            >
              <h3>Selecionar Convidado</h3>
              {availableGuests.length === 0 ? (
                <p>Nenhum convidado disponível. Todos já têm mesas!</p>
              ) : (
                <ul className="guest-list">
                  {availableGuests.map(guest => (
                    <li
                      key={guest.id}
                      onClick={() => assignGuest(guest.id, selectedTableId)}
                      style={{ cursor: "pointer", padding: "10px", borderBottom: "1px solid #ddd" }}
                    >
                      {guest.nome} ({guest.validade || 1} {guest.validade > 1 ? "cadeiras" : "cadeira"})
                    </li>
                  ))}
                </ul>
              )}
              <div className="modal-actions">
                <button
                  onClick={() => setShowAssignGuestPopup(false)}
                  disabled={loading}
                >
                  Cancelar
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      <AnimatePresence>
        {showCropperModal && imageToCrop && (
          <motion.div
            className="modal-overlay"
            onClick={() => setShowCropperModal(false)}
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
          >
            <motion.div
              className="modal-content-cropper"
              onClick={(e) => e.stopPropagation()}
              initial={{ scale: 0.9, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.9, opacity: 0 }}
            >
              <h3>Recortar Imagem</h3>
              <p>Ajuste a área de recorte e clique em "Salvar" para baixar.</p>
              <Cropper
                src={imageToCrop}
                style={{ maxHeight: "500px", width: "100%" }}
                initialAspectRatio={16 / 9}
                aspectRatio={null}
                viewMode={1}
                guides={true}
                minCropBoxWidth={100}
                minCropBoxHeight={100}
                background={false}
                responsive={true}
                autoCropArea={0.8}
                checkOrientation={false}
                ref={cropperRef}
              />
              <div className="modal-actions">
                <button
                  onClick={() => setShowCropperModal(false)}
                  disabled={loading}
                >
                  Cancelar
                </button>
                <button
                  onClick={handleCropAndDownload}
                  disabled={loading}
                >
                  {loading ? "Salvando..." : <><FaSave /> Salvar</>}
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </motion.section>
  );
}