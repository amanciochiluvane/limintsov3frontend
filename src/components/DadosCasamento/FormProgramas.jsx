import { useState, useEffect } from "react";
import axios from "axios";
import { toast } from "react-toastify";
import 'react-toastify/dist/ReactToastify.css';
import './styleForms.css';
import { motion, AnimatePresence } from "framer-motion";
import { MapContainer, TileLayer, Marker, useMapEvents } from 'react-leaflet';
import 'leaflet/dist/leaflet.css';
import L from 'leaflet';

delete L.Icon.Default.prototype._getIconUrl;
L.Icon.Default.mergeOptions({
  iconRetinaUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/images/marker-icon-2x.png',
  iconUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/images/marker-icon.png',
  shadowUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/images/marker-shadow.png',
});

const programOptions = [
  "Cerimónia Civil",
  "Nikai",
  "Cerimónia Religiosa",
  "Sessão de Fotos",
  "Copo de Água",
  "Welcome Drink"
];

export default function FormProgramas({ onSuccess }) {
  const MAX_PROGRAMS = 6;
  const [programs, setPrograms] = useState([]);
  const [loading, setLoading] = useState(false);
  const [eventType, setEventType] = useState("");
  const [eventDate, setEventDate] = useState("");
  const [eventId, setEventId] = useState(null);
  const [mapOpenForIndex, setMapOpenForIndex] = useState(null);

  const token = sessionStorage.getItem("token");

  useEffect(() => {
    let isMounted = true;

    const fetchWeddingDetails = async () => {
      if (!token) return;

      try {
        setLoading(true);

        const eventoRes = await fetch(`${import.meta.env.VITE_APP_BACKEND_URL}/api/eventos`, {
          headers: { 'Authorization': `Bearer ${token}` }
        });

        if (!eventoRes.ok) throw new Error("Falha ao carregar evento");

        const evento = await eventoRes.json();

        if (!isMounted) return;

        const dateStr = evento.data_evento
          ? new Date(evento.data_evento).toISOString().split("T")[0]
          : "";

        setEventType(evento.tipo_evento || "");
        setEventDate(dateStr);
        setEventId(evento.id);

        const programasRes = await axios.get(
          `${import.meta.env.VITE_APP_BACKEND_URL}/api/eventos/programas/${evento.id}`,
          { headers: { Authorization: `Bearer ${token}` } }
        );

        let progs = [];

        if (programasRes.data?.length > 0) {
          progs = programasRes.data.map(p => ({
            tipo: p.tipo_programa || "",
            data: dateStr,
            hora: p.hora_programa || "",
            local: p.local_programa || "",
            latitude: p.latitude || null,
            longitude: p.longitude || null,
          }));
        }

        if (progs.length === 0) {
          const isSingle = 
            evento.tipo_evento === "Noivado" ||
            evento.tipo_evento?.includes("Aniversário") ||
            evento.tipo_evento?.includes("Graduação") ||
            evento.tipo_evento?.includes("Batismo") ||
            evento.tipo_evento?.includes("Crisma");

          if (isSingle) {
            progs = [{
              tipo: "Copo de Água",
              data: dateStr,
              hora: "",
              local: "",
              latitude: null,
              longitude: null,
            }];
          }
        }

        setPrograms(progs);
      } catch (err) {
        toast.error("Erro ao carregar dados do evento");
      } finally {
        if (isMounted) setLoading(false);
      }
    };

    fetchWeddingDetails();

    return () => { isMounted = false; };
  }, [token]);

  const isSingleProgramEvent = 
    eventType === "Noivado" ||
    eventType.includes("Aniversário") ||
    eventType.includes("Graduação") ||
    eventType.includes("Batismo") ||
    eventType.includes("Crisma");

  const getAvailableProgramOptions = () => {
    return isSingleProgramEvent ? ["Copo de Água"] : programOptions;
  };

  const getMaxPrograms = () => {
    return isSingleProgramEvent ? 1 : MAX_PROGRAMS;
  };

  const handleAddProgram = () => {
    if (programs.length >= getMaxPrograms()) return;

    setPrograms(prev => [
      ...prev,
      {
        tipo: isSingleProgramEvent ? "Copo de Água" : "",
        data: eventDate,
        hora: "",
        local: "",
        latitude: null,
        longitude: null,
      }
    ]);
  };

  const handleRemoveProgram = (index) => {
    const updated = [...programs];
    updated.splice(index, 1);
    setPrograms(updated);
  };

  const handleProgramChange = (index, field, value) => {
    const updated = [...programs];
    updated[index][field] = value;
    setPrograms(updated);
  };

  function LocationMarker({ index }) {
    useMapEvents({
      click(e) {
        const { lat, lng } = e.latlng;
        handleProgramChange(index, "latitude", lat);
        handleProgramChange(index, "longitude", lng);
        setMapOpenForIndex(null);
        toast.info("Localização selecionada!");
      },
    });
    return programs[index]?.latitude && programs[index]?.longitude ? (
      <Marker position={[programs[index].latitude, programs[index].longitude]} />
    ) : null;
  }

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!eventId) {
      toast.error("ID do evento não encontrado");
      return;
    }

    try {
      setLoading(true);

      await axios.post(
        `${import.meta.env.VITE_APP_BACKEND_URL}/api/eventos/programas/${eventId}`,
        { programas: programs },
        { headers: { Authorization: `Bearer ${token}` } }
      );

      toast.success("Programas salvos com sucesso!");
      onSuccess?.();
    } catch (err) {
      toast.error("Erro ao salvar programas");
    } finally {
      setLoading(false);
    }
  };

  return (
    <motion.div
      className="form-popup-form"
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.5 }}
    >
      <div className="form-header">
        <motion.h3
          initial={{ scale: 0.9 }}
          animate={{ scale: 1 }}
          transition={{ delay: 0.2 }}
        >
          Programas do Evento
          <motion.div
            className="header-decoration"
            initial={{ width: 0 }}
            animate={{ width: '100%' }}
            transition={{ delay: 0.4, duration: 0.8 }}
          />
        </motion.h3>
      </div>

      <AnimatePresence>
        <form onSubmit={handleSubmit}>
          {programs.map((program, index) => (
            <motion.div
              key={index}
              className={`form-item-group ${index % 2 === 0 ? 'odd-program' : 'even-program'}`}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              transition={{ duration: 0.3 }}
            >
              <div className="form-group">
                <label>Escolha o tipo de programa</label>
                <select
                  value={program.tipo}
                  onChange={(e) => handleProgramChange(index, "tipo", e.target.value)}
                  required
                  disabled={isSingleProgramEvent}
                >
                  <option value="">Selecione</option>
                  {getAvailableProgramOptions().map((option) => (
                    <option key={option} value={option}>{option}</option>
                  ))}
                </select>
              </div>

              <div className="form-group">
                <label>Hora</label>
                <input
                  type="time"
                  value={program.hora}
                  onChange={(e) => handleProgramChange(index, "hora", e.target.value)}
                  required
                />
              </div>

              <div className="form-group">
                <label>Local do programa</label>
                <div style={{ display: 'flex', gap: '8px', alignItems: 'flex-end' }}>
                  <input
                    type="text"
                    value={program.local}
                    onChange={(e) => handleProgramChange(index, "local", e.target.value)}
                    placeholder="Insira o local"
                    style={{ flex: 1 }}
                    required
                  />
                  <button
                    type="button"
                    className="secondary-btn"
                    onClick={() => setMapOpenForIndex(index)}
                    style={{ whiteSpace: 'nowrap', padding: '8px 12px' }}
                  >
                    📍 Mapa
                  </button>
                </div>
                {program.latitude && program.longitude && (
                  <small style={{ color: '#555', marginTop: 4, display: 'block' }}>
                    Selecionado: {program.latitude}, {program.longitude}
                  </small>
                )}
              </div>

              {index > 0 && (
                <motion.button
                  type="button"
                  className="remove-btn2"
                  onClick={() => handleRemoveProgram(index)}
                  whileHover={{ scale: 1.05 }}
                  whileTap={{ scale: 0.95 }}
                >
                  Remover
                </motion.button>
              )}
            </motion.div>
          ))}

          <AnimatePresence>
            {mapOpenForIndex !== null && (
              <motion.div
                className="map-modal-overlay"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                style={{
                  position: 'fixed',
                  inset: 0,
                  background: 'rgba(0,0,0,0.6)',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  zIndex: 2000
                }}
              >
                <motion.div
                  initial={{ scale: 0.8 }}
                  animate={{ scale: 1 }}
                  exit={{ scale: 0.8 }}
                  style={{
                    background: 'white',
                    padding: '16px',
                    borderRadius: '12px',
                    width: '90%',
                    maxWidth: '700px',
                    height: '80vh',
                    position: 'relative'
                  }}
                >
                  <button
                    onClick={() => setMapOpenForIndex(null)}
                    style={{ position: 'absolute', top: 10, right: 16, zIndex: 123230 }}
                  >
                    Fechar ×
                  </button>

                  <MapContainer
                    center={[-25.966, 32.583]}
                    zoom={13}
                    style={{ height: '100%', width: '100%', borderRadius: '8px' }}
                  >
                    <TileLayer
                      url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
                      attribution='© <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
                    />
                    <LocationMarker index={mapOpenForIndex} />
                  </MapContainer>

                  <div style={{ marginTop: 12, textAlign: 'center', color: '#555' }}>
                    Clique em qualquer lugar no mapa para definir a localização
                  </div>
                </motion.div>
              </motion.div>
            )}
          </AnimatePresence>

          <motion.div
            className="form-actions"
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.2 }}
          >
            {programs.length < getMaxPrograms() && (
              <motion.button
                type="button"
                className="secondary-btn"
                onClick={handleAddProgram}
                whileHover={{ scale: 1.03 }}
                whileTap={{ scale: 0.97 }}
              >
                Adicionar outro programa
              </motion.button>
            )}
            <motion.button
              type="submit"
              disabled={loading}
              className="submit-btn"
              whileHover={{ scale: 1.03 }}
              whileTap={{ scale: 0.97 }}
            >
              {loading ? (
                <span className="loading">
                  <span className="spinner"></span> Salvando...
                </span>
              ) : (
                'Salvar Programas'
              )}
            </motion.button>
          </motion.div>
        </form>
      </AnimatePresence>
    </motion.div>
  );
}