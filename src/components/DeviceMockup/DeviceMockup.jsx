// DeviceMockup.js
import React, { useState, useEffect } from 'react';
import axios from 'axios';
import './DeviceMockup.css';

export default function DeviceMockup(props) {
  const {
    url,
    eventoId,
    paletaescolhida,
    title = "Website Preview",
    width = "390px",
    aspectRatio = "9 / 19.5",
    deviceColor = 'black',
    scale = 0.7,
    refreshKey = 0,
  } = props;

  const [currentUrl, setCurrentUrl] = useState(url);
  const [currentPaleta, setCurrentPaleta] = useState(paletaescolhida);
  const [selectedTemplate, setSelectedTemplate] = useState('');
  const [isLoading, setIsLoading] = useState(true);

  const [customColors, setCustomColors] = useState([]);

  // BUSCAR TEMPLATE PELO SITE
  async function getTemplateFromSite(siteEvento) {
    if (!siteEvento) return null;

    const BACKEND_URL = import.meta.env.VITE_APP_BACKEND_URL;
    try {
      const token = sessionStorage.getItem("token");
      const response = await axios.get(
        `${BACKEND_URL}/api/admin/templates`,
        { headers: { Authorization: `Bearer ${token}` } }
      );

      const templates = response.data;
      const sitePath = new URL(siteEvento).pathname.split("/")[1];

      const templateEncontrado = templates.find((template) => {
        const templatePath = new URL(`${template.base_url_template}/${template.nome_do_template}`).pathname.split("/")[1];
        return templatePath === sitePath;
      });

      return templateEncontrado || null;
    } catch (error) {
      console.error("Erro ao buscar templates:", error);
      return null;
    }
  }
  useEffect(() => {
 
  if (currentPaleta && currentPaleta.length > 0) {
    setCustomColors(currentPaleta);
  }
}, [currentPaleta]);

  useEffect(() => {
    async function carregarTemplateSelecionado() {
      const template = await getTemplateFromSite(url);
      if (template) {
        setSelectedTemplate(template);
      }
    }

    if (url) carregarTemplateSelecionado();
  }, [url]);

  // ATUALIZAR PALETA NO BACKEND
  const handleChangePaleta = async (paleta) => {
    try {
      const BACKEND_URL = import.meta.env.VITE_APP_BACKEND_URL;
      const token = sessionStorage.getItem('token');

      await axios.put(
        `${BACKEND_URL}/api/eventos/paleta-escolhida/${eventoId}`,
        { paleta_escolhida: paleta },
        { headers: { Authorization: `Bearer ${token}` } }
      );

      setCurrentPaleta(paleta);
    } catch (error) {
      console.error("Erro ao atualizar paleta escolhida:", error);
    }
  };

  // CUSTOM PALETA
  const handleCustomColorChange = (index, value) => {
    const newColors = [...customColors];
    newColors[index] = value;
    setCustomColors(newColors);
  };

  const handleAddCustomPaleta = () => {
    const numCores = selectedTemplate?.numero_cores_paleta || 3;
    // valida se todos os inputs foram preenchidos
    if (customColors.length !== numCores || customColors.some(c => !c)) {
      alert("Todos os campos de cor devem ser preenchidos!");
      return;
    }
    handleChangePaleta(customColors);
  };

  return (
    <section style={{ display: "flex", flexDirection: "column", gap: "40px", alignItems: "center" }}>
      {/* DEVICE MOCKUP */}
      <div className="device-mockup-wrapper" style={{ zoom: scale }}>
        <div className={`device-mockup ${deviceColor}`} style={{ width, aspectRatio, position: 'relative' }}>
          <div className="frame">
            <div className="screen">
              {isLoading && (
                <div className="loading-overlay">
                  <div className="spinnerDevice"></div>
                </div>
              )}

              <iframe
                key={refreshKey + currentUrl + JSON.stringify(currentPaleta)}
                src={currentUrl}
                title={title}
                loading="lazy"
                sandbox="allow-scripts allow-same-origin allow-popups allow-forms allow-modals"
                onLoad={() => setIsLoading(false)}
                style={{ opacity: isLoading ? 0 : 1, transition: 'opacity 0.3s' }}
              />
            </div>
          </div>
        </div>
      </div>

      {/* PALETAS DISPONÍVEIS */}
      <section style={{ marginTop: "30px" }}>
        <h2 style={{ textAlign: "center", fontSize: "20px", marginBottom: "20px", fontWeight: "600" }}>
          Paletas disponíveis
        </h2>
        <div style={{ display: "grid", gridTemplateColumns:"auto auto auto", gap: "15px" }}>
          {selectedTemplate?.paletas_de_cores?.map((paleta, index) => (
            <div
              key={index}
              className={`paletaCard ${JSON.stringify(currentPaleta) === JSON.stringify(paleta) ? "paletaSelecionada" : ""}`}
              onClick={() => handleChangePaleta(paleta)}
            >
              <div className="paletaCores">
                {paleta.map((cor, i) => (
                  <div key={i} title={cor} className="corCircle" style={{ backgroundColor: cor }} />
                ))}
              </div>
            </div>
          ))}
        </div>

    
<div style={{ marginTop: "30px", textAlign: "center" }}>
  <h3>Adicionar paleta personalizada</h3>

  <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: "10px", marginTop: "10px" }}>
    {Array.from({ length: selectedTemplate?.numero_cores_paleta || 3 }).map((_, i) => (
      <div key={i} style={{ display: "flex", alignItems: "center", gap: "5px" }}>
        {/* Color Picker */}
        <input
          type="color"
          value={customColors[i] || "#ffffff"}
          onChange={(e) => handleCustomColorChange(i, e.target.value)}
          required
        />
        {/* Hex Input */}
        <input
          type="text"
          value={customColors[i] || "#ffffff"}
          onChange={(e) => {
            let val = e.target.value;
            // garante que começa com # e tem 7 caracteres
            if (!val.startsWith('#')) val = '#' + val;
            if (val.length > 7) val = val.slice(0,7);
            handleCustomColorChange(i, val);
          }}
          placeholder="#FFFFFF"
          style={{ width: "80px", textTransform: "uppercase" }}
          required
        />
      </div>
    ))}
  </div>

  <button
    style={{ marginTop: "15px", padding: "10px 20px", cursor: "pointer" }}
    onClick={handleAddCustomPaleta}
  >
    Adicionar Paleta
  </button>
</div>
      </section>
    </section>
  );
}