import { useState, useEffect } from "react";
import axios from "axios";
import { toast } from "react-toastify";
import "./styleForms.css"
export default function FormContasBancarias({ onSuccess }) {
 const [contasBancarias, setContasBancarias] = useState([
  { nib: '', titular: '', nome_banco: '', numero_conta: '' }
]);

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

  const handleBancoChange = (index, e) => {
    const newBancos = [...contasBancarias];
    newBancos[index][e.target.name] = e.target.value;
    setContasBancarias(newBancos);
  };

  const addBanco = () => {
    setContasBancarias([...contasBancarias, { nib: '', titular: '', nome_banco: '' ,numero_conta: ''}]);
  };

  const removeBanco = (index) => {
    const newBancos = contasBancarias.filter((_, i) => i !== index);
    setContasBancarias(newBancos);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!eventoId) return;
    
    try {
      setLoading(true);
      
      await axios.post(
        `${import.meta.env.VITE_APP_BACKEND_URL}/api/eventos/contas_bancarias/${eventoId}`,
        contasBancarias.filter(conta => 
          conta.nib.trim() && conta.titular.trim() && conta.nome_banco.trim() && conta.numero_conta.trim()
        ),
        { headers: { Authorization: `Bearer ${token}` } }
      );
      
      toast.success("Contas bancárias salvas com sucesso!");
      onSuccess();
    } catch (error) {
      toast.error("Erro ao salvar contas bancárias");
      console.error("Erro ao salvar contas bancárias:", error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    const fetchContasBancarias = async () => {
      if (!eventoId) return;
      
      try {
        setLoading(true);
        const response = await axios.get(
          `${import.meta.env.VITE_APP_BACKEND_URL}/api/eventos/contas_bancarias/${eventoId}`,
          { headers: { Authorization: `Bearer ${token}` } }
        );
        
        if (response.data.length > 0) {
          setContasBancarias(response.data.map(conta => ({
            nib: conta.nib || "",
            titular: conta.titular || "",
            nome_banco: conta.nome_banco || "",
            numero_conta:conta.numero_conta || ""
          })));
        } else {
          setContasBancarias([{ nib: '', titular: '', nome_banco: '',numero_conta:'' }]);
        }
      } catch (error) {
        console.error("Erro ao buscar contas bancárias:", error);
      } finally {
        setLoading(false);
      }
    };

    fetchContasBancarias();
  }, [eventoId, token]);

  return (
    <form onSubmit={handleSubmit} className="form-popup-form">
      <h3>Contas Bancárias</h3>
      
      {contasBancarias.map((conta, index) => (
        <div key={index} className={`form-item-group ${index % 2 === 0 ? 'odd-program' : 'even-program'}`}>
               <div className="form-group">
            <label>Nome do Banco:</label>
            <input
              type="text"
              name="nome_banco"
              value={conta.nome_banco}
              onChange={(e) => handleBancoChange(index, e)}
              placeholder="Nome do banco"
              required
            />
          </div>

             <div className="form-group">
            <label>Titular:</label>
            <input
              type="text"
              name="titular"
              value={conta.titular}
              onChange={(e) => handleBancoChange(index, e)}
              placeholder="Nome do titular"
              required
            />
          </div>
          
          <div className="form-group">
            <label>NIB:</label>
            <input
              type="text"
              name="nib"
              value={conta.nib}
              onChange={(e) => handleBancoChange(index, e)}
              placeholder="Número de identificação bancária"

              required
            />
          </div>
          

              <div className="form-group">
            <label>Número da Conta:</label>
            <input
              type="text"
              name="numero_conta"
              value={conta.numero_conta}
              onChange={(e) => handleBancoChange(index, e)}
              placeholder="Número da Conta"
              required
            />
          </div>
          
          {contasBancarias.length > 1 && (
            <button 
              type="button"
              className="remove-btn2"
              onClick={() => removeBanco(index)}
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
          onClick={addBanco}
          disabled={contasBancarias.length >= 5 || loading}
        >
          Adicionar Conta
        </button>
        
        <button type="submit" disabled={loading} className="submit-btn">
          {loading ? 'Salvando...' : 'Salvar Contas'}
        </button>
      </div>
    </form>
  );
}