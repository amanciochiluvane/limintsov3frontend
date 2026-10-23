import { useState, useEffect } from "react";
import axios from "axios";
import { toast, ToastContainer } from 'react-toastify';
import 'react-toastify/dist/ReactToastify.css';
import './DadosNoivos.css'; // Renomeado de DadosNoivos.css
import FormDadosProtagonistas from "../DadosCasamento/FormDadosBasicos";

export default function DadosProtagonistas() {
  const [loading, setLoading] = useState(false);
  const [eventoId, setEventoId] = useState(null);
  const [tipoEvento, setTipoEvento] = useState("");

  // Carrega o ID e tipo do evento ao montar o componente
  useEffect(() => {
    const fetchEventoDetails = async () => {
      try {
        setLoading(true);
        const token = sessionStorage.getItem('token');
        if (!token) {
          toast.error('Por favor, faça login novamente');
          return;
        }

        const eventoResponse = await axios.get(`${import.meta.env.VITE_APP_BACKEND_URL}/api/eventos`, {
          headers: { Authorization: `Bearer ${token}` }
        });

        if (eventoResponse.data) {
          setEventoId(eventoResponse.data.id);
          setTipoEvento(eventoResponse.data.tipo_evento || "");
        }
      } catch (error) {
        toast.error("Erro ao carregar detalhes do evento");
        console.error("Erro ao buscar detalhes:", error);
      } finally {
        setLoading(false);
      }
    };

    fetchEventoDetails();
  }, []);

  // Função para lidar com o sucesso do envio de formulários
  const handleSuccess = () => {
    toast.success("Dados dos protagonistas salvos com sucesso!");
  };

  if (loading) {
    return (
      <div className="loading-container">
        <p>Carregando detalhes do evento...</p>
      </div>
    );
  }

  return (
    <div className="dadosProtagonistas">
      <ToastContainer position="top-right" autoClose={5000} />

      <section className="dadosProtagonistasPart1">
        <div className="dadosProtagonistasPart1Inicio">
          <h2>Dados Básicos</h2>
          <p>Aqui você pode adicionar ou editar os dados dos protagonistas do seu evento.</p>
        </div>
      </section>

      <section className="dadosProtagonistasPart2">
        <FormDadosProtagonistas onSuccess={handleSuccess} />
      </section>
    </div>
  );
}