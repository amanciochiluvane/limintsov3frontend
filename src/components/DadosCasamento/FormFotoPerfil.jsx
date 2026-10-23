// FormFotoPerfil.jsx
import { useState, useEffect, useRef } from 'react';
import { FaCamera } from 'react-icons/fa';
import { motion } from 'framer-motion';
import './styleForms.css';

function FormFotoPerfil({ onSuccess }) {
  const [fotoPerfil, setFotoPerfil] = useState(null);
  const [uploading, setUploading] = useState(false);
  const [isHovering, setIsHovering] = useState(false);
  const inputFileRef = useRef(null);

  useEffect(() => {
    const fetchEvento = async () => {
      const token = sessionStorage.getItem('token');
      if (!token) return;

      try {
        const res = await fetch(`${import.meta.env.VITE_APP_BACKEND_URL}/api/eventos`, {
          headers: {
            'Authorization': `Bearer ${token}`,
            'Content-Type': 'application/json',
          },
        });

        if (!res.ok) throw new Error('Falha ao buscar evento');

        const data = await res.json();
        if (data?.foto_perfil) {
          setFotoPerfil(data.foto_perfil);
        }
      } catch (err) {
        console.error('Erro ao carregar foto inicial:', err);
      }
    };

    fetchEvento();
  }, []);

  const handlePhotoClick = () => {
    if (!uploading) {
      inputFileRef.current?.click();
    }
  };

  const handlePhotoUpload = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;

    
    if (!file.type.startsWith('image/')) {
      alert('Por favor, selecione uma imagem.');
      return;
    }

    if (file.size > 5 * 1024 * 1024) {
      alert('A imagem deve ter no máximo 5 MB.');
      return;
    }

    const token = sessionStorage.getItem('token');
    if (!token) {
      alert('Sessão expirada. Faça login novamente.');
      return;
    }

    // Busca o ID do evento atual
    let eventoId;
    try {
      const res = await fetch(`${import.meta.env.VITE_APP_BACKEND_URL}/api/eventos`, {
        headers: { 'Authorization': `Bearer ${token}` },
      });
      const data = await res.json();
      eventoId = data?.id;
      if (!eventoId) throw new Error('Evento não encontrado');
    } catch (err) {
      console.error(err);
      alert('Não foi possível identificar o evento.');
      return;
    }

    // Preview local imediato
    const reader = new FileReader();
    reader.onload = () => setFotoPerfil(reader.result);
    reader.readAsDataURL(file);

    // Envio para o backend
    try {
      setUploading(true);

      const formData = new FormData();
      formData.append('foto', file);
      formData.append('eventoId', eventoId);

      const response = await fetch(
        `${import.meta.env.VITE_APP_BACKEND_URL}/api/eventos/${eventoId}/foto-perfil`,
        {
          method: 'POST',
          headers: {
            'Authorization': `Bearer ${token}`,
          },
          body: formData,
        }
      );

      if (!response.ok) throw new Error('Falha no upload');

      const result = await response.json();
    
      setFotoPerfil(result.url); 
    } catch (error) {
      console.error('Erro no upload:', error);
      alert('Erro ao enviar a foto. Tente novamente.');
      // Volta para a foto anterior (ou null)
      setFotoPerfil(null); // ou mantenha a anterior se quiser guardar o valor antigo
    } finally {
      setUploading(false);
      e.target.value = ''; // limpa input file
    }
  };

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
          Foto de Perfil
          <motion.div 
            className="header-decoration"
            initial={{ width: 0 }}
            animate={{ width: '100%' }}
            transition={{ delay: 0.4, duration: 0.8 }}
          />
        </motion.h3>
      </div>

       <div className="profile-photo-wrapper">
      <div
        className="profile-photo-container"
        onClick={handlePhotoClick}
        onMouseEnter={() => setIsHovering(true)}
        onMouseLeave={() => setIsHovering(false)}
      >
        {uploading && (
          <div className="uploading-overlay">
            <div className="spinner"></div>
          </div>
        )}

        {fotoPerfil ? (
          <img
            src={fotoPerfil}
            alt="Foto de perfil do evento"
            className="profile-photo"
          />
        ) : (
          <div className="initials-placeholder">E</div>
        )}

        {(isHovering || !fotoPerfil) && !uploading && (
          <div className="camera-overlay">
            <FaCamera className="camera-icon" />
          </div>
        )}

        <input
          type="file"
          ref={inputFileRef}
          className="photo-input-hidden"
          accept="image/*"
          onChange={handlePhotoUpload}
          disabled={uploading}
        />
      </div>
    </div>
    </motion.div>
  
  );
}

export default FormFotoPerfil;