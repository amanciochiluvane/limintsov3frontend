import { useState, useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { FaTimes, FaCamera, FaSignOutAlt, FaHome, FaCalendarAlt, FaUsers } from 'react-icons/fa';
import { usePreviewRefresh } from '../../store/previewRefreshStore';
import './Sidebar.css';

function Sidebar({ isOpen, setIsOpen, setSection, activeSection }) {
  const [protagonistas, setProtagonistas] = useState([]);
  const [evento, setEvento] = useState(null);
  const [fotoPerfil, setFotoPerfil] = useState(null);
  const [timeLeft, setTimeLeft] = useState({ dias: '00', horas: '00', min: '00', sec: '00' });
  const [loading, setLoading] = useState(true);
  const [uploading, setUploading] = useState(false);
  const [isHoveringProfile, setIsHoveringProfile] = useState(false);

  const inputFileRef = useRef(null);
  const navigate = useNavigate();
  const { refreshKey } = usePreviewRefresh();

  const isLargeScreen = window.innerWidth >= 1025;

  const fetchData = async () => {
    const token = sessionStorage.getItem('token');
  

    setLoading(true);

    try {
      const eventoResponse = await fetch(`${import.meta.env.VITE_APP_BACKEND_URL}/api/eventos`, {
        method: 'GET',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        }
      });

      if (!eventoResponse.ok) throw new Error('Failed to fetch event');

      const eventoDataRaw = await eventoResponse.json();
      const eventoData = Array.isArray(eventoDataRaw) ? eventoDataRaw[0] : eventoDataRaw;

      if (eventoData) {
        setEvento(eventoData);
        startCountdown(eventoData.data_evento);
        setFotoPerfil(eventoData.foto_perfil || null);

        const protagonistasResponse = await fetch(
          `${import.meta.env.VITE_APP_BACKEND_URL}/api/protagonistas/${eventoData.id}`,
          {
            method: 'GET',
            headers: {
              'Authorization': `Bearer ${token}`,
              'Content-Type': 'application/json'
            }
          }
        );

        if (protagonistasResponse.ok) {
          const protagonistasData = await protagonistasResponse.json();
          setProtagonistas(protagonistasData);
        }
      }
    } catch (error) {
      console.error('Erro ao carregar dados:', error);
      if (error?.response?.status === 401) {
        handleLogout();
      }
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, [navigate, refreshKey]);

  const startCountdown = (targetDate) => {
    const updateCountdown = () => {
      const now = new Date();
      const target = new Date(targetDate);
      const difference = target - now;

      if (difference <= 0) {
        setTimeLeft({ dias: '00', horas: '00', min: '00', sec: '00' });
        return;
      }

      const dias = Math.floor(difference / (1000 * 60 * 60 * 24));
      const horas = Math.floor((difference / (1000 * 60 * 60)) % 24);
      const min = Math.floor((difference / (1000 * 60)) % 60);
      const sec = Math.floor((difference / 1000) % 60);

      setTimeLeft({
        dias: String(dias).padStart(2, '0'),
        horas: String(horas).padStart(2, '0'),
        min: String(min).padStart(2, '0'),
        sec: String(sec).padStart(2, '0'),
      });
    };

    updateCountdown();
    const timer = setInterval(updateCountdown, 1000);
    return () => clearInterval(timer);
  };

  const handleLogout = () => {
    if (window.confirm("Tem certeza que deseja sair?")) {
      sessionStorage.removeItem('token');
      sessionStorage.removeItem('user');
      navigate('/login');
    }
  };

  const handlePhotoClick = () => {
    if (!uploading) {
      inputFileRef.current?.click();
    }
  };

  const handlePhotoUpload = async (event) => {
    const file = event.target.files[0];
    if (!file || !evento?.id) return;

    if (!file.type.match('image.*')) {
      alert('Por favor, selecione um arquivo de imagem.');
      return;
    }

    if (file.size > 5 * 1024 * 1024) {
      alert('A imagem deve ter no máximo 5MB.');
      return;
    }

    const formData = new FormData();
    formData.append('foto', file);
    formData.append('eventoId', evento.id);

    try {
      setUploading(true);
      const reader = new FileReader();
      reader.onload = (e) => setFotoPerfil(e.target.result);
      reader.readAsDataURL(file);

      const response = await fetch(`${import.meta.env.VITE_APP_BACKEND_URL}/api/eventos/${evento.id}/foto-perfil`, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${sessionStorage.getItem('token')}`
        },
        body: formData
      });

      if (!response.ok) {
        throw new Error('Upload failed');
      }

      const data = await response.json();
      setFotoPerfil(data.url);
    } catch (error) {
      console.error('Erro ao enviar foto:', error);
      alert('Erro ao enviar foto. Tente novamente.');
      setFotoPerfil(evento?.foto_perfil || null);
    } finally {
      setUploading(false);
      event.target.value = '';
    }
  };

  const menuItems = [
    { icon: <FaHome />, label: 'Convite', section: 'dashboard' },
    ...(evento?.tipo_evento !== 'Corporativo' ? [
      { icon: <FaCalendarAlt />, label: 'Templates', section: 'detalhesEvento' },
    ] : []),
    { icon: <FaUsers />, label: 'Convidados', section: 'convidados' },
  ];

  return (
    <>
      <div className={`sidebar ${isOpen ? 'open' : ''}`}>
        {!isLargeScreen && (
          <button 
            className="sidebar-close" 
            onClick={() => setIsOpen(false)} 
            aria-label="Fechar menu"
          >
            <FaTimes />
          </button>
        )}

        <div className="sidebar-profile">
          <div 
            className="profile-photo-container"
            onClick={handlePhotoClick}
            onMouseEnter={() => setIsHoveringProfile(true)}
            onMouseLeave={() => setIsHoveringProfile(false)}
          >
            {uploading && (
              <div className="spinnerFotoDePerfil">
                <div className="spinnerfoto"></div>
              </div>
            )}
            {fotoPerfil && !uploading ? (
              <>
                <img src={fotoPerfil} alt="Foto do evento" className="profile-photo" />
                <FaCamera className="camera-icon" />
              </>
            ) : !uploading ? (
              <>
                <div className="initials-circle">
                  {protagonistas.length > 0 ? protagonistas.map(p => p.primeiro_nome.charAt(0)).join('/') : 'E'}
                </div>
                <FaCamera className="camera-icon" />
              </>
            ) : null}
            <input
              type="file"
              ref={inputFileRef}
              className="photo-input"
              onChange={handlePhotoUpload}
              accept="image/*"
              disabled={uploading}
              aria-hidden="true"
            />
          </div>
          <div className='TextProfile'>
            <h2 className="profile-welcome">Bem-Vindo</h2>
            <h3 className="profile-protagonistas">
              {protagonistas.length > 0 ? protagonistas.map(p => p.primeiro_nome).join(' & ') : 'Sem protagonistas'}
            </h3>
          </div>
        </div>

        {evento && (
          <div className="sidebar-countdown">
            <h3>Contagem regressiva</h3>
            <div className="countdown-timer">
              {Object.entries(timeLeft).map(([unit, value]) => (
                <div key={unit}>
                  <span>{value}</span>
                  <small>{unit}</small>
                </div>
              ))}
            </div>
          </div>
        )}

        <nav className="sidebar-menu">
          <ul>
            {menuItems.map((item) => (
              <li key={item.section}>
                <button
                  className={`menu-item ${activeSection === item.section ? 'active' : ''}`}
                  onClick={() => { 
                    setSection(item.section); 
                    if (!isLargeScreen) setIsOpen(false); 
                  }}
                  aria-current={activeSection === item.section ? 'page' : undefined}
                >
                  <span className="menu-icon">{item.icon}</span>
                  <p>{item.label}</p> 
                </button>
              </li>
            ))}
            
            <li>
              <button 
                className="menu-item" 
                onClick={handleLogout}
              >
                <span className="menu-icon"><FaSignOutAlt /></span>
                <p>Sair</p> 
              </button>
            </li>
          </ul>
        </nav>
      </div>

      {!isLargeScreen && (
        <div className={`overlay ${isOpen ? 'active' : ''}`} onClick={() => setIsOpen(false)} />
      )}
    </>
  );
}

export default Sidebar;