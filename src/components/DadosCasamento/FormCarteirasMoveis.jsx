import { useState, useEffect } from "react";
import axios from "axios";
import { toast } from "react-toastify";

export default function FormCarteirasMoveis({ onSuccess }) {
  const [carteirasMoveis, setCarteirasMoveis] = useState([{ contacto: '', titular: '' }]);
  const [loading, setLoading] = useState(false);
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

  const handleCarteiraChange = (index, e) => {
    const newCarteiras = [...carteirasMoveis];
    newCarteiras[index][e.target.name] = e.target.value;
    setCarteirasMoveis(newCarteiras);
  };

  const addCarteira = () => {
    setCarteirasMoveis([...carteirasMoveis, { contacto: '', titular: '' }]);
  };

  const removeCarteira = (index) => {
    const newCarteiras = carteirasMoveis.filter((_, i) => i !== index);
    setCarteirasMoveis(newCarteiras);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!eventoId) return;
    
    try {
      setLoading(true);
      
      await axios.post(
        `${import.meta.env.VITE_APP_BACKEND_URL}/api/eventos/carteiras_moveis/${eventoId}`,
        carteirasMoveis.filter(carteira => 
          carteira.contacto.trim() && carteira.titular.trim()
        ),
        { headers: { Authorization: `Bearer ${token}` } }
      );
      
      toast.success("Carteiras móveis salvas com sucesso!");
      onSuccess();
    } catch (error) {
      toast.error("Erro ao salvar carteiras móveis");
      console.error("Erro ao salvar carteiras:", error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    const fetchCarteirasMoveis = async () => {
      if (!eventoId) return;
      
      try {
        setLoading(true);
        const response = await axios.get(
          `${import.meta.env.VITE_APP_BACKEND_URL}/api/eventos/carteiras_moveis/${eventoId}`,
          { headers: { Authorization: `Bearer ${token}` } }
        );
        
        if (response.data.length > 0) {
          setCarteirasMoveis(response.data.map(carteira => ({
            contacto: carteira.contacto || "",
            titular: carteira.titular || ""
          })));
        } else {
          setCarteirasMoveis([{ contacto: '', titular: '' }]);
        }
      } catch (error) {
        console.error("Erro ao buscar carteiras móveis:", error);
      } finally {
        setLoading(false);
      }
    };

    fetchCarteirasMoveis();
  }, [eventoId, token]);

  return (
    <form onSubmit={handleSubmit} className="form-popup-form">
      <h3>Carteiras Móveis</h3>
      
      {carteirasMoveis.map((carteira, index) => (
        <div key={index}className={`form-item-group ${index % 2 === 0 ? 'odd-program' : 'even-program'}`}>
          <div className="form-group">
            <label>Contacto:</label>
            <input
              type="text"
              name="contacto"
              value={carteira.contacto}
              onChange={(e) => handleCarteiraChange(index, e)}
              placeholder="Número de telefone"
              pattern="\d{9}"
              title="O contacto deve conter exatamente 9 dígitos"
              required
            />
          </div>
          
          <div className="form-group">
            <label>Titular:</label>
            <input
              type="text"
              name="titular"
              value={carteira.titular}
              onChange={(e) => handleCarteiraChange(index, e)}
              placeholder="Nome do titular"
              required
            />
          </div>
          
          {carteirasMoveis.length > 1 && (
            <button 
              type="button"
              className="remove-btn2"
              onClick={() => removeCarteira(index)}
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
          onClick={addCarteira}
          disabled={carteirasMoveis.length >= 5 || loading}
        >
          Adicionar Carteira
        </button>
        
        <button type="submit" disabled={loading} className="submit-btn">
          {loading ? 'Salvando...' : 'Salvar Carteiras'}
        </button>
      </div>
    </form>
  );
}