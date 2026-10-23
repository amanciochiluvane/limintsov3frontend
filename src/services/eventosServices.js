import axios from 'axios';


const api = axios.create({
  baseURL: import.meta.env.VITE_APP_BACKEND_URL,
  headers: {
    "Content-Type": "application/json"
  },
  withCredentials: true   
});

export const getEventos = async () => {
  const response = await api.get('/api/eventos');
  return response.data;
};


export const createEvento = async (data) => {
  const response = await api.post('/api/eventos', data);
  return response.data;
};

export const getEventoById = async (eventoId) => {
  const response = await api.get(`/api/eventos/${eventoId}`);
  return response.data;
};


export const updateEvento = async (id, data) => {
  const response = await api.put(`/api/eventos/${id}`, data);
  return response.data;
};


export const updateEventoPATCH = async (id, data) => {
  const response = await api.patch(`/api/eventos/${id}`, data);
  return response.data;
};


export const deleteEvento = async (id) => {
  const response = await api.delete(`/api/eventos/${id}`);
  return response.data;
};


export const getProtagonistas = async (eventoId) => {
  const response = await api.get(`/api/eventos/protagonistas/${eventoId}`);
  return response.data;
};

export const getConvidados = async (eventoId) => {
  const response = await api.get(`/api/eventos/convidados?eventoId=${eventoId}`);
  return response.data;
};

export const getProgramasEvento = async (eventoId) => {
  const response = await api.get(`/api/eventos/programas/${eventoId}`);
  return response.data;
};

export const createProgramasEvento = async (eventoId, programas) => {
  const response = await api.post(`/api/eventos/programas/${eventoId}`, { programas });
  return response.data;
};

export const getContasBancarias = async (eventoId) => {
  const response = await api.get(`/api/eventos/contas_bancarias/${eventoId}`);
  return response.data;
};

export const createContaBancaria = async (eventoId, contas) => {
  const response = await api.post(`/api/eventos/contas_bancarias/${eventoId}`, contas);
  return response.data;
};

export const getCarteirasMoveis = async (eventoId) => {
  const response = await api.get(`/api/eventos/carteiras_moveis/${eventoId}`);
  return response.data;
};

export const createCarteiraMovel = async (eventoId, carteiras) => {
  const response = await api.post(`/api/eventos/carteiras_moveis/${eventoId}`, carteiras);
  return response.data;
};

export const getListaPresentes = async (eventoId) => {
  const response = await api.get(`/api/eventos/lista_presentes/${eventoId}`);
  return response.data;
};

export const createListaPresentes = async (eventoId, itens) => {
  const response = await api.post(`/api/eventos/lista_presentes/${eventoId}`, itens);
  return response.data;
};

export const uploadFotosPosicionadas = async (eventoId, posicao, formData) => {
  const response = await api.post(
    `/api/eventos/${eventoId}/fotos-posicionadas/${posicao}`,
    formData,
    {
      headers: { "Content-Type": "multipart/form-data" }
    }
  );
  return response.data;
};

export const removeFotoPosicionada = async (eventoId, posicao) => {
  const response = await api.delete(
    `/api/eventos/${eventoId}/fotos-posicionadas/${posicao}`
  );
  return response.data;
};

export const removeFotoLivre = async (eventoId,url) => {
   
  const response = await api.delete(
    `/api/eventos/${eventoId}/fotos`,{data: { url }}
  );
  return response.data;
};

export const uploadFotos = async (eventoId, formData) => {
  const response = await api.post(`/api/eventos/${eventoId}/fotos`, formData, {
    headers: { "Content-Type": "multipart/form-data" }
  });
  return response.data;
}; 

export const uploadFotoPerfil = async (eventoId, formData) => {
  const response = await api.post(`/api/eventos/${eventoId}/foto-perfil`, formData, {
    headers: { "Content-Type": "multipart/form-data" }
  });
  return response.data;
};


export const getFotos = async (eventoId) => {
  const response = await api.get(`/api/eventos/${eventoId}/fotos`); 
  return response.data;
};


export const getMusica = async (eventoId) => {
  const response = await api.get(`/api/eventos/musica/${eventoId}`);
  return response.data;
};

export const saveMusica = async (eventoId, formData, musicUrl = null) => {
  if (musicUrl) {
    const response = await api.post(`/api/eventos/musica/${eventoId}`, 
      { musicUrl: musicUrl.trim() },
      {
        headers: { "Content-Type": "application/json" }
      }
    );
    return response.data;
  } 
  else if (formData) {
    const response = await api.post(`/api/eventos/musica/${eventoId}`, 
      formData, 
      {
        headers: { "Content-Type": "multipart/form-data" }
      }
    );
    return response.data;
  } 
  else {
    throw new Error("É necessário enviar um arquivo ou um link de música");
  }
};

// Converte um link de partilha do Google Maps em { latitude, longitude, nome, exato }
export const resolverLinkGoogleMaps = async (url) => {
  const response = await api.post(`/api/eventos/maps/resolver-link`, { url: url.trim() });
  return response.data;
};

// Importa música de um link do YouTube. O backend responde em NDJSON (uma linha JSON
// por evento de progresso); onProgress recebe { stage, progress, title }.
// Usa fetch em vez de axios para conseguir ler a resposta à medida que chega.
export const saveMusicaYoutube = async (eventoId, youtubeUrl, onProgress = () => {}, signal) => {
  const response = await fetch(
    `${import.meta.env.VITE_APP_BACKEND_URL}/api/eventos/musica/${eventoId}/youtube`,
    {
      method: "POST",
      credentials: "include",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ youtubeUrl: youtubeUrl.trim() }),
      signal,
    }
  );

  if (!response.ok || !response.body) {
    const data = await response.json().catch(() => ({}));
    const error = new Error(data.error || "Erro ao importar música");
    error.code = data.code || "INTERNAL";
    throw error;
  }

  const reader = response.body.getReader();
  const decoder = new TextDecoder();
  let buffer = "";

  while (true) {
    const { value, done } = await reader.read();
    if (done) break;

    buffer += decoder.decode(value, { stream: true });
    const lines = buffer.split("\n");
    buffer = lines.pop();

    for (const line of lines) {
      if (!line.trim()) continue;
      const event = JSON.parse(line);
      if (event.stage === "ping") continue;
      if (event.stage === "error") {
        const error = new Error("Erro ao importar música");
        error.code = event.code;
        throw error;
      }
      if (event.stage === "done") return event;
      onProgress(event);
    }
  }

  // A ligação fechou sem 'done' (ex.: servidor reiniciou ou proxy cortou)
  const error = new Error("Ligação interrompida");
  error.code = "INTERRUPTED";
  throw error;
};

export const deleteMusica = async (eventoId) => {
  const response = await api.delete(`/api/eventos/musica/${eventoId}`);
  return response.data;
};


export const updatePaletaEscolhida = async (eventoId, paleta_escolhida) => {
  const response = await api.put(`/api/eventos/paleta-escolhida/${eventoId}`, { paleta_escolhida });
  return response.data;
};


export const updateEventoSiteUrl = async (eventoId, site_url) => {
  const response = await api.put(`/api/eventos/atualizar-site-url/${eventoId}`, { site_url });
  return response.data;
};