import { useState, useEffect } from "react";
import axios from "axios";
import { toast } from 'react-toastify';
import 'react-toastify/dist/ReactToastify.css';
import './styleForms.css';
import { motion, AnimatePresence } from "framer-motion";

export default function FormDeclaracoesProtagonistas({ onSuccess }) {
  const [declaracoes, setDeclaracoes] = useState({
    protagonista1: { id: null, tipo: '', declaracao: '' },
    protagonista2: { id: null, tipo: 'Noiva', declaracao: '' }
  });
  const [loading, setLoading] = useState(false);
  const [tipoEvento, setTipoEvento] = useState('');
  const token = sessionStorage.getItem('token');

  useEffect(() => {
    const loadData = async () => {
      try {
        await fetchEventData();
        await fetchDeclaracoes();
      } catch (error) {
        toast.error('Erro ao carregar dados');
      }
    };
    loadData();
  }, []);

  const fetchEventData = async () => {
    try {
      const eventoResponse = await axios.get(`${import.meta.env.VITE_APP_BACKEND_URL}/api/eventos`, {
        headers: { Authorization: `Bearer ${token}` }
      });

      const fetchedTipoEvento = eventoResponse.data.tipo_evento;
      setTipoEvento(fetchedTipoEvento);

      const prot1Tipo = fetchedTipoEvento === 'Aniversário/Graduação/Batismo/Crisma' 
        ? 'Aniversariante' 
        : 'Noivo';

      setDeclaracoes(prev => ({
        protagonista1: {
          ...prev.protagonista1,
          tipo: prot1Tipo
        },
        protagonista2: {
          ...prev.protagonista2,
          tipo: prot1Tipo === 'Noivo' ? 'Noiva' : ''
        }
      }));
    } catch (error) {
      throw error;
    }
  };

  const fetchDeclaracoes = async () => {
    try {
      const eventoResponse = await axios.get(`${import.meta.env.VITE_APP_BACKEND_URL}/api/eventos`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      const eventoId = eventoResponse.data.id;

      const response = await axios.get(`${import.meta.env.VITE_APP_BACKEND_URL}/api/protagonistas/${eventoId}`, {
        headers: { Authorization: `Bearer ${token}` }
      });

      const protagonistasData = response.data || [];
      const isSingleProtagonist = eventoResponse.data.tipo_evento === 'Aniversário/Graduação/Batismo/Crisma';
      
      const prot1Data = protagonistasData.find(p => p.tipo === (isSingleProtagonist ? p.tipo : 'Noivo')) || {};
      const prot2Data = !isSingleProtagonist ? protagonistasData.find(p => p.tipo === 'Noiva') || {} : {};

      setDeclaracoes({
        protagonista1: {
          id: prot1Data.id || null,
          tipo: isSingleProtagonist ? prot1Data.tipo : 'Noivo',
          declaracao: prot1Data.declaracao || ''
        },
        protagonista2: {
          id: prot2Data.id || null,
          tipo: 'Noiva',
          declaracao: prot2Data.declaracao || ''
        }
      });
    } catch (error) {
      toast.error('Erro ao carregar declarações');
      console.error('Erro ao buscar declarações:', error);
    }
  };

  const handleChange = (tipo, value) => {
    setDeclaracoes(prev => ({
      ...prev,
      [tipo]: { ...prev[tipo], declaracao: value }
    }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);

    try {
      const eventoResponse = await axios.get(`${import.meta.env.VITE_APP_BACKEND_URL}/api/eventos`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      const eventoId = eventoResponse.data.id;
      const isSingleProtagonist = tipoEvento === 'Aniversário/Graduação/Batismo/Crisma';

      const dataToSend = [
        {
          id: declaracoes.protagonista1.id,
          evento_id: eventoId,
          tipo: declaracoes.protagonista1.tipo,
          declaracao: declaracoes.protagonista1.declaracao
        }
      ];

      if (!isSingleProtagonist) {
        dataToSend.push({
          id: declaracoes.protagonista2.id,
          evento_id: eventoId,
          tipo: declaracoes.protagonista2.tipo,
          declaracao: declaracoes.protagonista2.declaracao
        });
      }

      await axios.post(`${import.meta.env.VITE_APP_BACKEND_URL}/api/protagonistas/declaracoes/${eventoId}`, dataToSend, {
        headers: { Authorization: `Bearer ${token}` }
      });

      toast.success('Declarações salvas com sucesso!');
      await fetchDeclaracoes();
      onSuccess();
    } catch (error) {
      toast.error('Erro ao salvar declarações');
      console.error('Erro ao salvar declarações:', error);
    } finally {
      setLoading(false);
    }
  };

  const isSingleProtagonist = tipoEvento === 'Aniversário/Graduação/Batismo/Crisma';

  return (
    <motion.div 
      className="form-popup-form"
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.5 }}
      aria-labelledby="form-title"
    >
      <div className="form-header">
        <motion.h3 
          id="form-title"
          initial={{ scale: 0.9 }}
          animate={{ scale: 1 }}
          transition={{ delay: 0.2 }}
        >
          Declarações 
          <motion.div 
            className="header-decoration"
            initial={{ width: 0 }}
            animate={{ width: '100%' }}
            transition={{ delay: 0.4, duration: 0.8 }}
          />
        </motion.h3>
      </div>

      <AnimatePresence>
        <motion.section 
          key="protagonist1-section"
          className="protagonista-section"
          initial={{ opacity: 0, x: -20 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ delay: 0.3 }}
        >
          <div className="protagonista-header">
            <div className="protagonista-title">
              <h4>Declaração do {declaracoes.protagonista1.tipo}</h4>
            </div>
          </div>

          <form onSubmit={handleSubmit}>
            <div className="form-group11">
              <motion.div whileHover={{ scale: 1.01 }}>
                <textarea
                  id="declaracao-prot1"
                  name="protagonista1"
                  value={declaracoes.protagonista1.declaracao}
                  onChange={(e) => handleChange('protagonista1', e.target.value)}
                  placeholder={`Escreva a declaração do ${declaracoes.protagonista1.tipo}`}
                  rows="4"
                  required
                  aria-required="true"
                />
              </motion.div>
            </div>

            {!isSingleProtagonist && (
              <>
                <div className="protagonista-header">
                  <div className="protagonista-title">
                    <h4>Declaração da Noiva</h4>
                  </div>
                </div>
                <div className="form-group11">
                  <motion.div whileHover={{ scale: 1.01 }}>
                    <textarea
                      id="declaracao-prot2"
                      name="protagonista2"
                      value={declaracoes.protagonista2.declaracao}
                      onChange={(e) => handleChange('protagonista2', e.target.value)}
                      placeholder="Escreva a declaração da Noiva"
                      rows="4"
                      required
                      aria-required="true"
                    />
                  </motion.div>
                </div>
              </>
            )}

            <motion.div 
              className="form-actions"
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.2 }}
            >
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
                  'Salvar Declarações'
                )}
              </motion.button>
            </motion.div>
          </form>
        </motion.section>
      </AnimatePresence>
    </motion.div>
  );
}