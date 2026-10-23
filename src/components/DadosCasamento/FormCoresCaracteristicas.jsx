import { useState, useEffect } from "react";
import axios from "axios";
import { toast } from "react-toastify";
import { ChromePicker } from "react-color";

export default function FormCoresCaracteristicas({ onSuccess }) {
  const MAX_CORES = 3;
  const [cores, setCores] = useState(["", "", ""]);
  const [caracteristicas, setCaracteristicas] = useState("");
  const [dressCode, setDressCode] = useState("");
  const [funcionalidades, setFuncionalidades] = useState([]);
  const [hasDressCode, setHasDressCode] = useState(false);
  const [hasDesignFeatures, setHasDesignFeatures] = useState(false);
  const [loading, setLoading] = useState(false);
  const [showColorPicker, setShowColorPicker] = useState(Array(MAX_CORES).fill(false));
  const token = sessionStorage.getItem("token");

  const handleCoreChange = (index, color) => {
    const updatedCores = [...cores];
    updatedCores[index] = color.hex;
    setCores(updatedCores);
  };

  const toggleColorPicker = (index) => {
    const updatedPickers = [...showColorPicker];
    updatedPickers[index] = !updatedPickers[index];
    setShowColorPicker(updatedPickers);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      setLoading(true);
      const eventoResponse = await fetch(`${import.meta.env.VITE_APP_BACKEND_URL}/api/eventos`, {
        method: 'GET',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        }
      });

      if (!eventoResponse.ok) {
        throw new Error('Failed to fetch event');
      }

      const eventoData = await eventoResponse.json();

      const payload = {
        cores: cores.filter(c => c.trim()),
      };

      if (hasDesignFeatures) {
        payload.caracteristicas_convite = caracteristicas;
      }

      if (hasDressCode) {
        payload.dress_code = dressCode;
      }

      await axios.patch(`${import.meta.env.VITE_APP_BACKEND_URL}/api/eventos/${eventoData.id}`, payload, {
        headers: { Authorization: `Bearer ${token}` }
      });

      onSuccess();
    } catch (error) {
      toast.error("Erro ao salvar dados");
      console.error("Erro ao salvar:", error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    const fetchEventDetails = async () => {
      try {
        setLoading(true);
        const eventoResponse = await fetch(`${import.meta.env.VITE_APP_BACKEND_URL}/api/eventos`, {
          method: 'GET',
          headers: {
            'Authorization': `Bearer ${token}`,
            'Content-Type': 'application/json'
          }
        });

        if (!eventoResponse.ok) {
          throw new Error(`Failed to fetch event: ${eventoResponse.status}`);
        }

        const eventoDataRaw = await eventoResponse.json();
        const eventoData = Array.isArray(eventoDataRaw) ? eventoDataRaw[0] : eventoDataRaw;
        
        if (!eventoData) {
          throw new Error('No event data found');
        }

        if (eventoData.cores) {
          const fetchedCores = [...eventoData.cores, ...Array(MAX_CORES - (eventoData.cores.length || 0)).fill("")];
          setCores(fetchedCores);
        }
        setCaracteristicas(eventoData.caracteristicas_convite || "");
        setDressCode(eventoData.dress_code || "");

        const pacoteId = eventoData.pacote_id;
        if (pacoteId) {
          const pacoteResponse = await fetch(
            `${import.meta.env.VITE_APP_BACKEND_URL}/api/pacotes/${pacoteId}`,
            {
              method: 'GET',
              headers: {
                'Authorization': `Bearer ${token}`,
                'Content-Type': 'application/json'
              }
            }
          );

          if (!pacoteResponse.ok) {
            console.warn(`Failed to fetch package: ${pacoteResponse.status}`);
            throw new Error('Failed to fetch package');
          }

          const pacoteData = await pacoteResponse.json();
          const funcionalidades = pacoteData.funcionalidades || [];
          setFuncionalidades(funcionalidades);

          const normalizedFuncionalidades = funcionalidades.map(f => f.toLowerCase().trim());
          setHasDressCode(normalizedFuncionalidades.some(f =>
            f === "dress code" || f === "todas funcionalidades inclusas no pacote crystal e emerald"
          ));

          setHasDesignFeatures(normalizedFuncionalidades.some(f =>
            f === "design personalizado" || f === "design premium"
          ));
        }
      } catch (error) {
        toast.error("Erro ao carregar dados");
        console.error("Erro ao buscar dados:", error);
      } finally {
        setLoading(false);
      }
    };

    fetchEventDetails();
  }, []);

  const formTitle = `Cores${hasDesignFeatures ? ', Características' : ''}${hasDressCode ? ' e Dress Code' : ''} do Convite`;

  return (
    <form onSubmit={handleSubmit} className="form-popup-form">
      <h3>Personalização do Convite</h3>
      <p style={{marginBottom:"20px"}}>Preencha com cores que gostaria de ver no convite. Clique no quadrado ou coloque o código da cor.</p>

      <div className="form-item-group">
        {Array.from({ length: MAX_CORES }).map((_, index) => (
          <div key={index} className="form-group color-picker-group">
            <label>Cor {index + 1}</label>
            <div className="color-picker-container">
              <div 
                className="color-preview" 
                style={{ backgroundColor: cores[index] || '#ffffff' }}
                onClick={() => toggleColorPicker(index)}
              />
              {showColorPicker[index] && (
                <div className="color-picker-popup">
                  <ChromePicker
                    color={cores[index] || '#ffffff'}
                    onChange={(color) => handleCoreChange(index, color)}
                  />
                  <button 
                    type="button" 
                    className="close-picker-btn"
                    onClick={() => toggleColorPicker(index)}
                  >
                    Fechar
                  </button>
                </div>
              )}
              <input
                type="text"
                value={cores[index] || ""}
                onChange={(e) => handleCoreChange(index, { hex: e.target.value })}
                placeholder="Hex (ex: #FF0000)"
                className="color-hex-input"
              />
            </div>
          </div>
        ))}
      </div>

      {/* Restante do formulário permanece igual */}
      {hasDesignFeatures ? (
        <div className="form-item-group">
          <div className="form-group11">
            <label>Características do Convite</label>
            <textarea
              value={caracteristicas || ""}
              onChange={(e) => setCaracteristicas(e.target.value)}
              placeholder="Oque gostaria de ver no seu convite? Preencha aqui ..."
              rows="4"
            />
          </div>
        </div>
      ) : (
        <p className="info-message"></p>
      )}

      {hasDressCode ? (
        <div className="form-item-group">
          <div className="form-group11">
            <label>Dress Code</label>
            <textarea
              value={dressCode || ""}
              onChange={(e) => setDressCode(e.target.value)}
              placeholder="Descreva o dress code (ex: Traje Formal, Casual, etc.)"
              rows="4"
            />
          </div>
        </div>
      ) : (
        <p className="info-message"></p>
      )}

      <div className="form-actions">
        <button type="submit" disabled={loading} className="submit-btn">
          {loading ? 'Salvando...' : `Salvar Dados`}
        </button>
      </div>
    </form>
  );
}