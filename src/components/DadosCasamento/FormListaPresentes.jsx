import { useState, useEffect } from "react";
import axios from "axios";
import { toast } from "react-toastify";

export default function FormListaPresentes({ onSuccess }) {
  const [artigos, setArtigos] = useState([{ artigo: '' }]);
  const [lojas, setLojas] = useState([{ loja: '', contacto: '', localizacao: '' }]);
  const [activeTab, setActiveTab] = useState('artigos');
  const [loading, setLoading] = useState(false);
  const [fetching, setFetching] = useState(true);
  const [eventoId, setEventoId] = useState(null);
  const token = sessionStorage.getItem("token");

  useEffect(() => {
    const fetchEventoId = async () => {
      try {
        const response = await axios.get(`${import.meta.env.VITE_APP_BACKEND_URL}/api/eventos`, {
          headers: { Authorization: `Bearer ${token}` }
        });
        setEventoId(response.data.id);
      } catch (error) {
        console.error("Erro ao buscar ID do evento:", error);
      }
    };
    fetchEventoId();
  }, [token]);

  useEffect(() => {
    const fetchListaPresentes = async () => {
      if (!eventoId) return;
      
      try {
        setFetching(true);
        const response = await axios.get(
          `${import.meta.env.VITE_APP_BACKEND_URL}/api/eventos/lista_presentes/${eventoId}`,
          { headers: { Authorization: `Bearer ${token}` } }
        );

        const artigosData = response.data.filter(item => item.artigo);
        const lojasData = response.data.filter(item => item.loja);
        
        setArtigos(artigosData.length > 0 ? 
          artigosData.map(a => ({ artigo: a.artigo })) : 
          [{ artigo: '' }]);
        
        setLojas(lojasData.length > 0 ? 
          lojasData.map(l => ({
            loja: l.loja,
            contacto: l.contacto || '',
            localizacao: l.localizacao || ''
          })) : 
          [{ loja: '', contacto: '', localizacao: '' }]);
          
      } catch (error) {
        toast.error("Erro ao carregar lista de presentes");
        console.error("Erro ao buscar dados:", error);
      } finally {
        setFetching(false);
      }
    };

    fetchListaPresentes();
  }, [eventoId, token]);

  const handleArtigoChange = (index, e) => {
    const newArtigos = [...artigos];
    newArtigos[index][e.target.name] = e.target.value;
    setArtigos(newArtigos);
  };

  const addArtigo = () => {
    setArtigos([...artigos, { artigo: '' }]);
  };

  const removeArtigo = (index) => {
    const newArtigos = artigos.filter((_, i) => i !== index);
    setArtigos(newArtigos.length > 0 ? newArtigos : [{ artigo: '' }]);
  };

  const handleLojaChange = (index, e) => {
    const newLojas = [...lojas];
    newLojas[index][e.target.name] = e.target.value;
    setLojas(newLojas);
  };

  const addLoja = () => {
    setLojas([...lojas, { loja: '', contacto: '', localizacao: '' }]);
  };

  const removeLoja = (index) => {
    const newLojas = lojas.filter((_, i) => i !== index);
    setLojas(newLojas.length > 0 ? newLojas : [{ loja: '', contacto: '', localizacao: '' }]);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!eventoId) return;
    
    try {
      setLoading(true);
      
      const listaParaEnviar = [
        ...artigos.filter(item => item.artigo.trim()).map(item => ({
          artigo: item.artigo.trim(),
          loja: null,
          contacto: null,
          localizacao: null
        })),
        ...lojas.filter(item => item.loja.trim()).map(item => ({
          artigo: null,
          loja: item.loja.trim(),
          contacto: item.contacto.trim() || null,
          localizacao: item.localizacao.trim() || null
        }))
      ];
      
      await axios.post(
        `${import.meta.env.VITE_APP_BACKEND_URL}/api/eventos/lista_presentes/${eventoId}`,
        listaParaEnviar,
        { headers: { Authorization: `Bearer ${token}` } }
      );
      
      toast.success("Lista de presentes salva com sucesso!");
      onSuccess();
    } catch (error) {
      toast.error("Erro ao salvar lista de presentes");
      console.error("Erro ao salvar lista:", error);
    } finally {
      setLoading(false);
    }
  };

  if (fetching) {
    return (
      <div className="form-popup-form">
        <h3>Lista de Presentes</h3>
        <div className="loading-message">Carregando lista de presentes...</div>
      </div>
    );
  }

  return (
    <form onSubmit={handleSubmit} className="form-popup-form">
      <h3>Lista de Presentes</h3>
      
      <div className="tabs">
        <button 
          type="button"
          className={`tab ${activeTab === 'artigos' ? 'active' : ''}`}
          onClick={() => setActiveTab('artigos')}
        >
          Artigos
        </button>
        <button 
          type="button"
          className={`tab ${activeTab === 'lojas' ? 'active' : ''}`}
          onClick={() => setActiveTab('lojas')}
        >
          Lojas
        </button>
      </div>
      
      {activeTab === 'artigos' ? (
        <>
          {artigos.map((item, index) => (
            <div key={index} className="form-item-group">
              <div className="form-group">
                <label>Artigo {index + 1}:</label>
                <input
                  type="text"
                  name="artigo"
                  value={item.artigo}
                  onChange={(e) => handleArtigoChange(index, e)}
                  placeholder="Descrição do artigo"
                />
              </div>
              
              {artigos.length > 1 && (
                <button 
                  type="button"
                  className="remove-btn2"
                  onClick={() => removeArtigo(index)}
                  disabled={loading}
                >
                  Remover
                </button>
              )}
            </div>
          ))}
          
          <div className="form-actions">
            <button 
              type="button"
              className="secondary-btn"
              onClick={addArtigo}
              disabled={loading}
            >
              Adicionar Artigo
            </button>
          </div>
        </>
      ) : (
        <>
          {lojas.map((item, index) => (
            <div key={index} className="form-item-group">
              <div className="form-group">
                <label>Loja {index + 1}:</label>
                <input
                  type="text"
                  name="loja"
                  value={item.loja}
                  onChange={(e) => handleLojaChange(index, e)}
                  placeholder="Nome da loja"
                />
              </div>
              <div className="form-group">
                <label>Contacto:</label>
                <input
                  type="text"
                  name="contacto"
                  value={item.contacto}
                  onChange={(e) => handleLojaChange(index, e)}
                  placeholder="Contacto da loja"
                />
              </div>
              <div className="form-group">
                <label>Localização:</label>
                <input
                  type="text"
                  name="localizacao"
                  value={item.localizacao}
                  onChange={(e) => handleLojaChange(index, e)}
                  placeholder="Endereço ou localização da loja"
                />
              </div>
              
              {lojas.length > 1 && (
                <button 
                  type="button"
                  className="remove-btn2"
                  onClick={() => removeLoja(index)}
                  disabled={loading}
                >
                  Remover
                </button>
              )}
            </div>
          ))}
          
          <div className="form-actions">
            <button 
              type="button"
              className="secondary-btn"
              onClick={addLoja}
              disabled={loading}
            >
              Adicionar Loja
            </button>
          </div>
        </>
      )}
      
      <button type="submit" disabled={loading || fetching} className="submit-btn">
        {loading ? 'Salvando...' : 'Salvar Lista'}
      </button>
    </form>
  );
}