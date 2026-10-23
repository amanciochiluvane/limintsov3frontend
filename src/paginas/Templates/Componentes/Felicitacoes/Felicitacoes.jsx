import { useState, useEffect } from 'react';
import { FaEnvelope } from 'react-icons/fa';

import axios from 'axios';

export default function Felicitacoes({
  fontFamily,
  textColor ,
  textButtonColor,
}) {
  const [nome, setNome] = useState('');
  const [mensagem, setMensagem] = useState('');
  const [felicitacoes, setFelicitacoes] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [success, setSuccess] = useState(false);
  const [mostrarFelicitacoes, setMostrarFelicitacoes]=useState(false);

  const API_BASE = import.meta.env.VITE_APP_BACKEND_URL;


  const api = axios.create({
    baseURL: `${API_BASE}/api`,
    headers: {
      'Content-Type': 'application/json',
    },
  });

  
  useEffect(() => {
    const url = window.location.search; 
    const fixed = url.split('?').slice(1).join('?').replace('?token=', '&token=');
    const params = new URLSearchParams(fixed);
    const eventoId = params.get('id');
   

    fetchFelicitacoes(eventoId);
  }, []);

  const fetchFelicitacoes = async (eventoId) => {
    try {
      setLoading(true);
      setError(null);

      const response = await api.get(`/felicitacoes/${eventoId}`);

      if (response.data.success) {
        setFelicitacoes(response.data.data || []);
      } else {
        setError(response.data.message || 'Erro ao carregar felicitações');
      }
    } catch (err) {
      console.error('Erro ao carregar felicitações:', err);
      setError(
        err.response?.data?.message || 'Falha ao conectar com o servidor'
      );
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError(null);
    setSuccess(false);
    const url = window.location.search; 
    const fixed = url.split('?').slice(1).join('?').replace('?token=', '&token=');
    const params = new URLSearchParams(fixed);
    const eventoId = params.get('id');
   

    if (!nome.trim() || !mensagem.trim()) {
      setError('Por favor preencha nome e mensagem');
      return;
    }

    try {
      setLoading(true);

      const response = await api.post('/felicitacoes', {
        evento_id: eventoId,
        nome_felicitante: nome.trim(),
        mensagem: mensagem.trim(),
      });

      if (response.data.success) {
        setSuccess(true);
        setNome('');
        setMensagem('');
        // Adiciona a nova mensagem no topo da lista
        setFelicitacoes((prev) => [response.data.data, ...prev]);
      } else {
        setError(response.data.message || 'Erro ao enviar a mensagem');
      }
    } catch (err) {
      console.error('Erro ao enviar felicitação:', err);
      setError(
        err.response?.data?.message || 'Erro ao enviar. Tente novamente.'
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <div
      className="FelicitacoesPart"
      style={{
        fontFamily,
        padding: '50px 20px',
        borderRadius: '12px',
        maxWidth: '400px',
        margin: '0 auto',
      }}
    >

      <form onSubmit={handleSubmit}>
        <div style={{ marginBottom: '1.2rem', fontFamily }}>
          <p style={{fontFamily,textAlign:'left',marginBottom:"20px",fontSize:"18px",color:textColor}}>Digite o seu nome e apelido</p>
          <input
            type="text"
            value={nome}
            onChange={(e) => setNome(e.target.value)}
         
            disabled={loading}
            style={{
              width: '100%',
              padding: '0.8rem',
              border:"none",
              fontFamily
            }}
          />
        </div>

        <div style={{ marginBottom: '1.5rem' }}>
          <p style={{fontFamily,textAlign:'left',marginBottom:"20px",fontSize:"18px",color:textColor}}>Por favor, digite uma mensagem de felicitação ao casal.</p>
          <textarea
            value={mensagem}
            onChange={(e) => setMensagem(e.target.value)}
            placeholder="Escreva aqui a sua mensagem..."
            rows={5}
            disabled={loading}
            style={{
              width: '100%',
              padding: '0.8rem',
                border:"none",
              fontFamily,
              resize: 'vertical',
            }}
          />
        </div>

        <button
          type="submit"
          disabled={loading}
          style={{
            backgroundColor: textColor,
            color: textButtonColor,
            padding: '0.9rem 2rem',
            border: 'none',
            fontWeight:"500",
            fontFamily,
            textTransform:"uppercase",
            letterSpacing:"1.2px",
            cursor: loading ? 'not-allowed' : 'pointer',
            fontSize: '1.1rem',
            width: '100%',
          }}
        >
          {loading ? 'A enviar...' : 'Enviar'}
        </button>
      </form>

      <button
  type="button"
  onClick={() => setMostrarFelicitacoes((prev) => !prev)}
  style={{
    backgroundColor: textColor,
            color: textButtonColor,
            padding: '0.9rem 2rem',
            border: 'none',
            fontWeight:"500",
            fontFamily,
            textTransform:"uppercase",
            letterSpacing:"1.2px",
            cursor: loading ? 'not-allowed' : 'pointer',
            fontSize: '1.0rem',
            width: '100%',
            marginTop:"80px",
            display:"flex",
            textAlign:"center",
            gap:"10px",
            justifyContent:"center"
  }}
>
    <FaEnvelope />
<p>
  {mostrarFelicitacoes
    ? 'Ocultar felicitações'
    : `Ver felicitações`}</p>
</button>


      {error && (
        <p style={{ color: 'red', marginTop: '1rem', textAlign: 'center', fontFamily}}>
          {error}
        </p>
      )}

      {success && (
        <p style={{ color: 'green', marginTop: '1rem', textAlign: 'center', fontFamily}}>
          Mensagem enviada com sucesso! Obrigado.
        </p>
      )}


      {mostrarFelicitacoes?(
        
        <div style={{  border:"1px solid #c6c6c6 ",padding:"10px 0px",}}>


        {loading && <p>A carregar mensagens...</p>}

        {!loading && felicitacoes.length === 0 && (
          <p style={{ color: '#777', fontStyle: 'italic' }}>
            Ainda não há mensagens. Seja o primeiro!
          </p>
        )}

        <div style={{ display: 'flex', flexDirection: 'column', gap: '1.2rem', height:"400px" , padding:"10px",overflowY:"auto" }}>
          {felicitacoes.map((fel) => (
            <div
              key={fel.id}
              style={{
                backgroundColor: '#fff',
                padding: '35px 20px',
                borderRadius: '8px',
                boxShadow: '2px 3px 9px rgba(0, 0, 0, 0.2)',
              }}
            >
              <p style={{textAlign:"left",fontWeight:"700", fontSize:"20px",fontFamily}}>{fel.nome_felicitante}</p>
              
              <p style={{ whiteSpace: 'pre-wrap', marginTop: '0.6rem',textAlign:"left", fontSize:"17px",fontFamily }}>
                {fel.mensagem}
              </p>

            <small
  style={{
    color: '#777',
    display: 'block',
    fontFamily,
    marginTop:"30px"
  }}
>
  {new Date(fel.created_at).toLocaleDateString('pt-PT', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  })}
</small>

            </div>
          ))}
        </div>
      </div>):("")}
      
      
    </div>
  );
}