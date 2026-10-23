import { useState, useEffect } from "react";
import axios from "axios";
import { toast } from "react-toastify";

export default function FormMusica({ onSuccess }) {
  const [musicaUrl, setMusicaUrl] = useState(null);
  const [file, setFile] = useState(null);
  const [loading, setLoading] = useState(false);
  const [uploading, setUploading] = useState(false);

  const token = sessionStorage.getItem("token");

  useEffect(() => {
    const fetchMusica = async () => {
      try {
        setLoading(true);
        const eventoRes = await fetch(`${import.meta.env.VITE_APP_BACKEND_URL}/api/eventos`, {
          headers: { Authorization: `Bearer ${token}` },
        });

        if (!eventoRes.ok) throw new Error("Falha ao obter evento");

        const evento = await eventoRes.json();
        const eventoId = evento.id;

        const musicaRes = await axios.get(
          `${import.meta.env.VITE_APP_BACKEND_URL}/api/eventos/musica/${eventoId}`,
          { headers: { Authorization: `Bearer ${token}` } }
        );

        setMusicaUrl(musicaRes.data.url);
      } catch (err) {
        console.error(err);
      
      } finally {
        setLoading(false);
      }
    };

    fetchMusica();
  }, []);

  const handleFileChange = (e) => {
    const selected = e.target.files[0];
    if (selected) {
   
      setFile(selected);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!file) {
      toast.warn("Selecione um arquivo de áudio primeiro");
      return;
    }

    const formData = new FormData();
    formData.append("musica", file);

    try {
      setUploading(true);
      const eventoRes = await fetch(`${import.meta.env.VITE_APP_BACKEND_URL}/api/eventos`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      const evento = await eventoRes.json();
      const eventoId = evento.id;

      const response = await axios.post(
        `${import.meta.env.VITE_APP_BACKEND_URL}/api/eventos/musica/${eventoId}`,
        formData,
        {
          headers: {
            Authorization: `Bearer ${token}`,
            "Content-Type": "multipart/form-data",
          },
        }
      );

      toast.success("Música de fundo salva com sucesso!");
      setMusicaUrl(response.data.url);
      setFile(null); // limpa o input
      onSuccess?.();
    } catch (error) {
      console.error(error);
      toast.error("Erro ao salvar música de fundo");
    } finally {
      setUploading(false);
    }
  };

  const handleRemover = async () => {
    if (!musicaUrl) return;
    if (!window.confirm("Deseja mesmo remover a música de fundo?")) return;

    try {
      const eventoRes = await fetch(`${import.meta.env.VITE_APP_BACKEND_URL}/api/eventos`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      const evento = await eventoRes.json();
      const eventoId = evento.id;

      await axios.delete(
        `${import.meta.env.VITE_APP_BACKEND_URL}/api/eventos/musica/${eventoId}`,
        { headers: { Authorization: `Bearer ${token}` } }
      );

      toast.success("Música removida");
      setMusicaUrl(null);
    } catch (err) {
      toast.error("Erro ao remover música");
    }
  };

  return (
    <form onSubmit={handleSubmit} className="form-popup-form">
      <h3>Música de fundo</h3>

      {musicaUrl && (
        <div style={{ marginBottom: "1rem" }}>
          <p>Música actual:</p>
          <audio controls src={musicaUrl} style={{ width: "100%" }} />
         
        </div>
      )}

      <div className="form-group">
        <label>Escolher arquivo de áudio (MP3, WAV, OGG)</label>
        <input
          type="file"
          accept="audio/mp3,audio/mpeg,audio/wav,audio/ogg"
          onChange={handleFileChange}
          disabled={uploading}
        />
        {file && <small>Selecionado: {file.name}</small>}
      </div>

      <button
        type="submit"
        disabled={loading || uploading || !file}
        className="submit-btn"
      >
        {uploading ? "Enviando..." : "Salvar Música"}
      </button>
    </form>
  );
}