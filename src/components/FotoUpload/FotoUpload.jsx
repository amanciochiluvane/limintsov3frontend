import { useState, useCallback, useEffect } from "react";
import { useDropzone } from "react-dropzone";
import { toast } from 'react-toastify';
import axios from "axios";
import imageCompression from 'browser-image-compression';
import { FiUpload, FiX, FiLoader, FiPlus } from "react-icons/fi";
import "./FotoUpload.css";

const MAX_POSICIONADAS = 15;
const MAX_GALERIA_LIVRE = 50; 

const FotoUpload = () => {
  const [eventoId, setEventoId] = useState(null);
  const [loading, setLoading] = useState(true);


  const [posicionadas, setPosicionadas] = useState(
    Array(MAX_POSICIONADAS).fill(null).map((_, i) => ({
      posicao: i + 1,
      url: null,
      uploading: false,
      progress: 0,
    }))
  );

 
  const [pendingFiles, setPendingFiles] = useState([]);           
  const [uploadingFiles, setUploadingFiles] = useState({});       
  const [progressFiles, setProgressFiles] = useState({});         
  const [galeriaLivre, setGaleriaLivre] = useState([]);  
  const [contadorFotos,setContadorFotos]=useState("");         

  const [selectedImage, setSelectedImage] = useState(null);

 
  const [selectedPosicao, setSelectedPosicao] = useState("");

const disableBodyScroll = () => {
  const popup = document.querySelector('.form-popup');

  if (!popup) return; // Caso o elemento não exista


  document.body.dataset.scrollY = window.scrollY;

  document.body.style.overflow = 'hidden';

  popup.style.overflow = 'hidden';
};

// Função para restaurar o scroll normal
const enableBodyScroll = () => {
  const popup = document.querySelector('.form-popup');

  // Restaura o overflow do body
  document.body.style.overflow = '';

  // Restaura a posição anterior do scroll (evita o "pulo" para o topo)
  const scrollY = document.body.dataset.scrollY || '0';
  window.scrollTo(0, parseInt(scrollY));

  // Opcional: remove o overflow do popup se você o alterou
  if (popup) {
    popup.style.overflow = '';
  }

  // Limpa o dado salvo
  delete document.body.dataset.scrollY;
};

useEffect(() => {
  if (selectedImage) {
    disableBodyScroll();
  } else {
    enableBodyScroll();
  }

  // Cleanup (importante quando componente desmonta ou modal fecha)
  return () => {
    enableBodyScroll();
  };
}, [selectedImage]);
  // Buscar ID do evento
  useEffect(() => {
    const fetchEventoId = async () => {
      try {
        const token = sessionStorage.getItem('token');
        const res = await axios.get(
          `${import.meta.env.VITE_APP_BACKEND_URL}/api/eventos`,
          { headers: { Authorization: `Bearer ${token}` } }
        );
        setEventoId(res.data.id);
        
        const partes =res.data.site_url.split("/");

    if (partes.length < 6) {
      setContadorFotos(0)

    }else{

      const valor = partes[5].includes('?')
    ? partes[5].split('?')[0]
    : partes[5];


      setContadorFotos(Number(valor) || 0)
    
    }

  
    
      } catch (err) {
        console.error("Erro ao buscar evento", err);
        toast.error("Erro ao carregar dados do evento");
        setLoading(false);
      }
    };
    fetchEventoId();
  }, []);

  // Carregar fotos (ambas as áreas)
  useEffect(() => {
    if (!eventoId) return;

    const fetchAllFotos = async () => {
      try {
        const token = sessionStorage.getItem('token');
        const res = await axios.get(
          `${import.meta.env.VITE_APP_BACKEND_URL}/api/eventos/${eventoId}/fotos`,
          { headers: { Authorization: `Bearer ${token}` } }
        );

        
        const { galeria_livre = [], posicionadas = [] } = res.data;

        setGaleriaLivre(galeria_livre);

        // Atualiza slots posicionados
        const novosSlots = Array(MAX_POSICIONADAS).fill(null).map((_, i) => {
          const pos = i + 1;
          const found = posicionadas.find(p => p.posicao === pos);
          return {
            posicao: pos,
            url: found?.url || null,
            uploading: false,
            progress: 0,
          };
        });
        setPosicionadas(novosSlots);

      } catch (err) {
        console.error("Erro ao carregar fotos", err);
        toast.error("Erro ao carregar galeria");
      } finally {
        setLoading(false);
      }
    };

    fetchAllFotos();
  }, [eventoId]);

  // ── Compressão
  const compressImage = async (file) => {
    try {
      const options = { maxSizeMB: 1, maxWidthOrHeight: 1920, useWebWorker: true };
      return await imageCompression(file, options);
    } catch (err) {
      console.error("Falha na compressão", err);
      return file;
    }
  };

  // ── Galeria Livre ── Dropzone múltiplo
  const onDropLivre = useCallback(async (acceptedFiles) => {
    const currentCount = galeriaLivre.length + pendingFiles.length;
    const remaining = MAX_GALERIA_LIVRE - currentCount;

    if (remaining <= 0) {
      toast.error(`Limite de ${MAX_GALERIA_LIVRE} fotos na galeria atingido`);
      return;
    }

    const toAdd = acceptedFiles.slice(0, remaining);

    const prepared = await Promise.all(
      toAdd.map(async (file) => ({
        file: await compressImage(file),
        preview: URL.createObjectURL(file),
        id: Math.random().toString(36).slice(2, 11),
        status: 'pending',
      }))
    );

    setPendingFiles((prev) => [...prev, ...prepared]);
  }, [galeriaLivre, pendingFiles]);

  const { getRootProps, getInputProps, isDragActive } = useDropzone({
    onDrop: onDropLivre,
    accept: { 'image/*': ['.jpeg', '.jpg', '.png', '.webp'] },
    disabled: galeriaLivre.length + pendingFiles.length >= MAX_GALERIA_LIVRE,
  });

  // ── Upload galeria livre (quase igual ao original)
  const uploadLivrePhoto = async (fileObj) => {
    const id = fileObj.id;
    try {
      setUploadingFiles((prev) => ({ ...prev, [id]: true }));
      setProgressFiles((prev) => ({ ...prev, [id]: 0 }));

      const token = sessionStorage.getItem('token');
      const formData = new FormData();
      formData.append('fotos', fileObj.file);

      const res = await axios.post(
        `${import.meta.env.VITE_APP_BACKEND_URL}/api/eventos/${eventoId}/fotos`,
        formData,
        {
          headers: { Authorization: `Bearer ${token}` },
          onUploadProgress: (e) => {
            const percent = Math.round((e.loaded * 100) / e.total);
            setProgressFiles((prev) => ({ ...prev, [id]: percent }));
          },
        }
      );

      const novaUrl = res.data.urls?.[0];
      if (novaUrl) {
        setGaleriaLivre((prev) => [...prev, novaUrl]);
        return novaUrl;
      }
      throw new Error("URL não retornada");
    } catch (err) {
      console.error("Erro upload livre", err);
      throw err;
    } finally {
      setUploadingFiles((prev) => ({ ...prev, [id]: false }));
    }
  };

  const enviarGaleriaLivre = async () => {
    if (pendingFiles.length === 0) return;

    const concurrency = 3;
    let queue = [...pendingFiles];
    const successes = [];

    while (queue.length > 0) {
      const batch = queue.splice(0, concurrency);
      const promises = batch.map(async (f) => {
        try {
          await uploadLivrePhoto(f);
          successes.push(f);
        } catch {}
      });
      await Promise.all(promises);
    }

    setPendingFiles((prev) => prev.filter((f) => !successes.includes(f)));

    if (successes.length === pendingFiles.length) {
      toast.success("Todas as fotos enviadas!");
    } else {
      toast.warn("Algumas fotos falharam");
    }
  };

  // ── Upload Foto Posicionada (uma de cada vez)
  const uploadPosicionada = async (posicao) => {
    if (!posicao) return;

    const slotIndex = posicao - 1;
    const fileInput = document.createElement("input");
    fileInput.type = "file";
    fileInput.accept = "image/jpeg,image/png,image/webp";
    fileInput.onchange = async (e) => {
      const file = e.target.files?.[0];
      if (!file) return;

      try {
        const compressed = await compressImage(file);

        // Atualiza UI imediatamente (optimistic)
        setPosicionadas((prev) =>
          prev.map((s, i) =>
            i === slotIndex ? { ...s, uploading: true, progress: 0, url: null } : s
          )
        );

        const token = sessionStorage.getItem('token');
        const formData = new FormData();
        formData.append("foto", compressed);

        const res = await axios.post(
          `${import.meta.env.VITE_APP_BACKEND_URL}/api/eventos/${eventoId}/fotos-posicionadas/${posicao}`,
          formData,
          {
            headers: { Authorization: `Bearer ${token}` },
            onUploadProgress: (e) => {
              const percent = Math.round((e.loaded * 100) / e.total) || 0;
              setPosicionadas((prev) =>
                prev.map((s, i) =>
                  i === slotIndex ? { ...s, progress: percent } : s
                )
              );
            },
          }
        );

        const { url } = res.data;

        setPosicionadas((prev) =>
          prev.map((s, i) =>
            i === slotIndex ? { ...s, url, uploading: false, progress: 100 } : s
          )
        );

        toast.success(`Foto ${posicao} enviada com sucesso`);
      } catch (err) {
        console.error("Erro upload posicionada", err);
        toast.error(`Falha ao enviar Foto ${posicao}`);
        setPosicionadas((prev) =>
          prev.map((s, i) => (i === slotIndex ? { ...s, uploading: false } : s))
        );
      }
    };

    fileInput.click();
  };

  // ── Remover posicionada
  const removerPosicionada = async (posicao) => {
    if (!window.confirm(`Remover Foto ${posicao}?`)) return;

    try {
      const token = sessionStorage.getItem('token');
      await axios.delete(
        `${import.meta.env.VITE_APP_BACKEND_URL}/api/eventos/${eventoId}/fotos-posicionadas/${posicao}`,
        { headers: { Authorization: `Bearer ${token}` } }
      );

      setPosicionadas((prev) =>
        prev.map((s) =>
          s.posicao === posicao ? { ...s, url: null } : s
        )
      );
      toast.success(`Foto ${posicao} removida`);
    } catch (err) {
      toast.error("Erro ao remover foto posicionada");
    }
  };

  // ── Remover galeria livre
  const removerLivre = async (url) => {
    if (!window.confirm("Remover esta foto?")) return;
    try {
      const token = sessionStorage.getItem('token');
      await axios.delete(
        `${import.meta.env.VITE_APP_BACKEND_URL}/api/eventos/${eventoId}/fotos`,
        { data: { url }, headers: { Authorization: `Bearer ${token}` } }
      );
      setGaleriaLivre((prev) => prev.filter((u) => u !== url));
      toast.success("Foto removida");
    } catch (err) {
      toast.error("Erro ao remover");
    }
  };

  const openPreview = (url) =>{ setSelectedImage(url);
    document.body.style.overflow = 'hidden';};
  const closePreview = () => setSelectedImage(null);

  if (loading) return <div className="loading">Carregando galeria...</div>;

  return (
    <div className="foto-upload-container">

      {/* ==================== Fotos Posicionadas ==================== */}
      <section className="secao-posicionadas">
        <h2>Fotos Principais / Destaques</h2>
        <p>Escolha a posição e envie uma foto (Em ordem de aparecimento no convite)</p>

        <div className="posicionadas-grid">
          {posicionadas.slice(0, contadorFotos).map((slot) => (
            <div key={slot.posicao} className="slot-posicionado">
              <div className="slot-label">Foto {slot.posicao}</div>

              {slot.url ? (
                <div className="slot-conteudo">
                  <img
                    src={slot.url}
                    alt={`Foto ${slot.posicao}`}
                    onClick={() => openPreview(slot.url)}
                  />
                  <button
                    className="btn-remover"
                    onClick={() => removerPosicionada(slot.posicao)}
                    title="Remover"
                  >
                    <FiX />
                  </button>
                </div>
              ) : slot.uploading ? (
                <div className="slot-uploading">
                  <FiLoader className="spinner" />
                  <span>{slot.progress}%</span>
                </div>
              ) : (
                <button
                  className="btn-adicionar-slot"
                  onClick={() => uploadPosicionada(slot.posicao)}
                >
                  <FiPlus /> Adicionar
                </button>
              )}
            </div>
          ))}
        </div>
      </section>

    
      <section className="secao-galeria-livre">
        <h2>Galeria de Fotos</h2>
        <p>Adicione várias fotos para a galeria</p>

        <div
          {...getRootProps()}
          className={`dropzone ${isDragActive ? "active" : ""}`}
        >
          <input {...getInputProps()} />
          <FiUpload size={42} />
          <p>{isDragActive ? "Solte aqui..." : "Arraste ou clique para adicionar"}</p>
        </div>

        {pendingFiles.length > 0 && (
          <div className="pending-section">
            <h3>Para enviar ({pendingFiles.length})</h3>
            <div className="preview-grid">
              {pendingFiles.map((f) => (
                <div key={f.id} className="preview-item">
                  <img src={f.preview} alt="preview" />
                  {uploadingFiles[f.id] && (
                    <div className="overlay">
                      <FiLoader /> {progressFiles[f.id] || 0}%
                    </div>
                  )}
                  <button
                    className="remove-btn"
                    onClick={() => setPendingFiles((prev) => prev.filter((x) => x.id !== f.id))}
                  >
                    <FiX />
                  </button>
                </div>
              ))}
            </div>
            <button
              onClick={enviarGaleriaLivre}
              disabled={Object.values(uploadingFiles).some(Boolean)}
              className="btn-enviar"
            >
              Enviar Fotos Selecionadas
            </button>
          </div>
        )}

        {galeriaLivre.length > 0 && (
          <div className="galeria-existentes">
            <h3>Suas fotos na galeria ({galeriaLivre.length})</h3>
            <div className="photo-grid">
              {galeriaLivre.map((url, idx) => (
                <div key={idx} className="photo-item">
                  <img src={url} alt="" onClick={() => openPreview(url)} />
                  <button className="remove-btn" onClick={() => removerLivre(url)}>
                    <FiX />
                  </button>
                </div>
              ))}
            </div>
          </div>
        )}
      </section>

      {/* Modal de visualização */}
      {selectedImage && (
        <div className="image-modal" onClick={closePreview}>
          <div className="modal-content" onClick={(e) => e.stopPropagation()}>
            <button className="close-modal" onClick={closePreview}>
              <FiX size={28} />
            </button>
            <img src={selectedImage} alt="Visualização" />
          </div>
        </div>
      )}
    </div>
  );
};

export default FotoUpload;