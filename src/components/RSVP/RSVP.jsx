import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import axios from 'axios';
import { toast, ToastContainer } from 'react-toastify';
import 'react-toastify/dist/ReactToastify.css';
import { useZxing } from 'react-zxing';
import { FaSearch, FaCheckCircle, FaQrcode, FaUsers, FaUserCheck, FaStopCircle, FaChair, FaClock } from 'react-icons/fa';
import ExportButtons from './ExportButtons';
import SimpleTableSeatingMap from './SimpleTableSeatingMap';
import './RSVP.css';

function RSVP() {
  const [guests, setGuests] = useState([]);
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedGuest, setSelectedGuest] = useState(null);
  const [loading, setLoading] = useState(false);
  const [scanning, setScanning] = useState(false);
  const [eventoId, setEventoId] = useState(null);
  const [stats, setStats] = useState({ total: 0, checkedIn: 0 });
  const [statusFilter, setStatusFilter] = useState('all');
  const [highlightedTableId, setHighlightedTableId] = useState(null); // Novo estado para destacar mesa
  const navigate = useNavigate();

  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async () => {
    const token = sessionStorage.getItem('token');
    if (!token) {
      navigate('/login');
      return;
    }

    try {
      setLoading(true);
      const eventoResponse = await axios.get(`${import.meta.env.VITE_APP_BACKEND_URL}/api/eventos`, {
          headers: { Authorization: `Bearer ${token}` },
        });

      if (eventoResponse.data) {
        setEventoId(eventoResponse.data.id);
      } else {
        toast.error('Nenhum evento encontrado.');
      }
    } catch (error) {
      console.error('Erro ao buscar evento:', error);
      toast.error('Erro ao buscar evento: ' + error.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (eventoId) {
      fetchGuests();
    }
  }, [eventoId]);

  const fetchGuests = async () => {
    try {
      setLoading(true);
      const token = sessionStorage.getItem('token');
      const response = await axios.get(
        `${import.meta.env.VITE_APP_BACKEND_URL}/api/convidados/${eventoId}`,
        { headers: { Authorization: `Bearer ${token}` } }
      );
      setGuests(response.data);
      
      const total = response.data.length;
      const checkedIn = response.data.filter(guest => guest.checkin).length;
      setStats({ total, checkedIn });
    } catch (error) {
      console.error('Erro ao buscar convidados:', error);
      toast.error('Erro ao buscar convidados: ' + error.message);
    } finally {
      setLoading(false);
    }
  };

  const handleCheckIn = async (guestId) => {
    try {
      setLoading(true);
      const token = sessionStorage.getItem('token');
      await axios.patch(
        `${import.meta.env.VITE_APP_BACKEND_URL}/api/convidados/${guestId}/checkin`,
        { checkin: true },
        { headers: { Authorization: `Bearer ${token}` } }
      );
      
      const updatedGuests = guests.map(guest =>
        guest.id === guestId
          ? { ...guest, checkin: true, checkin_time: new Date().toISOString() }
          : guest
      );
      
      setGuests(updatedGuests);
      
      const checkedIn = updatedGuests.filter(guest => guest.checkin).length;
      setStats(prev => ({ ...prev, checkedIn }));
      
      // Destacar a mesa do convidado que fez check-in
      const guest = updatedGuests.find(g => g.id === guestId);
      if (guest.mesa_id) {
        setHighlightedTableId(guest.mesa_id);
        // Remover o destaque após 5 segundos
        setTimeout(() => setHighlightedTableId(null), 5000);
      }
      
      toast.success('Check-in realizado com sucesso!');
      setSelectedGuest(null);
      setSearchTerm('');
    } catch (error) {
      console.error('Erro ao realizar check-in:', error);
      toast.error('Erro ao realizar check-in: ' + error.message);
    } finally {
      setLoading(false);
    }
  };

  const handleScan = async (result) => {

    if (result) {
      try {
        let token;
        const backendUrl = `${import.meta.env.VITE_APP_BACKEND_URL}/api/convidados/s/`;
        
        if (result.includes(backendUrl)) {
          const shortCode = result.split('/s/')[1];
    
          const response = await axios.get(
            `${import.meta.env.VITE_APP_BACKEND_URL}/api/convidados/showoriginalurl/${shortCode}`
          );
     
          const originalUrl = response.data.original_url;
          token = originalUrl.split('token=')[1];
        } else {
          token = result.split('token=')[1];
        }

        if (token) {
          const response = await axios.get(
            `${import.meta.env.VITE_APP_BACKEND_URL}/api/convidados/verificar-convite/${token}`
          );
          const guest = response.data.convidado;
          
          setSelectedGuest(guest);
          setScanning(false);
          if (guest.checkin) {
            toast.info(`${guest.nome} já realizou check-in.`);
            if (guest.mesa_id) {
              setHighlightedTableId(guest.mesa_id);
              setTimeout(() => setHighlightedTableId(null), 5000);
            }
          }
        } else {
          throw new Error('Token não encontrado');
        }
      } catch (error) {
        console.error('Erro ao verificar QR Code:', error);
        toast.error('Erro ao verificar QR Code: ' + error.message);
        setScanning(false);
      }
    }
  };

  const handleError = (err) => {
    console.error('Erro ao escanear QR Code:', err);
    toast.error('Erro ao escanear QR Code.');
    setScanning(false);
  };

  const { ref } = useZxing({
    onDecodeResult(result) {
    
      if (result) {
        const text = result.getText();
        handleScan(text);
      }
    },
    onError: handleError,
    paused: !scanning,
  });

  const filteredGuests = guests.filter(guest => {
    const matchesSearch = guest.nome.toLowerCase().includes(searchTerm.toLowerCase());
    const matchesStatus = 
      statusFilter === 'all' ? true :
      statusFilter === 'checked-in' ? guest.checkin :
      statusFilter === 'pending' ? !guest.checkin : true;
    return matchesSearch && matchesStatus;
  });

  return (
    <div className="rsvp-container">
      <ToastContainer 
        position="top-right"
        autoClose={5000}
        hideProgressBar={false}
        newestOnTop={false}
        closeOnClick
        rtl={false}
        pauseOnFocusLoss
        draggable
        pauseOnHover
        theme="light"
        toastClassName="custom-toast"
      />
      
      {/* Header */}
      <div className="rsvp-header">
        <div className="header-content">
          <h2>RSVP de Convidados</h2>
          <p>Gerencie o rsvp dos seus convidados de forma rápida e eficiente</p>
        </div>
      </div>

      {/* Stats Cards */}
      <div className="stats-container-rsvp">
        <div className="stat-card-rsvp">
          <div className="stat-icon-container">
            <div className="stat-icon total-guests">
              <FaUsers />
            </div>
            <div className="stat-glow"></div>
          </div>
          <div className="stat-info">
            <h3>{stats.total}</h3>
            <p>Total de Convidados</p>
          </div>
        </div>
        
        <div className="stat-card-rsvp">
          <div className="stat-icon-container">
            <div className="stat-icon checked-in">
              <FaUserCheck />
            </div>
            <div className="stat-glow"></div>
          </div>
          <div className="stat-info">
            <h3>{stats.checkedIn}</h3>
            <p>Presentes</p>
          </div>
        </div>
        
        <div className="stat-card-rsvp">
          <div className="stat-icon-container">
            <div className="stat-icon pending">
              <FaClock />
            </div>
            <div className="stat-glow"></div>
          </div>
          <div className="stat-info">
            <h3>{stats.total - stats.checkedIn}</h3>
            <p>Não Presentes</p>
          </div>
        </div>
      </div>

      {/* Controls */}
      <div className="rsvp-controls">
        <button
          className={`scan-button ${scanning ? 'scanning' : ''}`}
          onClick={() => setScanning(!scanning)}
          disabled={loading}
        >
          <div className="button-content">
            <div className="button-icon">
              {scanning ? <FaStopCircle /> : <FaQrcode />}
            </div>
            <span>{scanning ? 'Parar Escaneamento' : 'Escanear QR Code'}</span>
          </div>
          <div className="button-shine"></div>
        </button>
        
        <div className="search-container">
          <div className="search-bar">
            <FaSearch className="search-icon" />
            <input
              type="text"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder="Pesquisar por nome"
              disabled={loading}
            />
          </div>
        </div>

        <div className="status-filter">
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            disabled={loading}
          >
            <option value="all">Todos</option>
            <option value="checked-in">Confirmados</option>
            <option value="pending">Pendentes</option>
          </select>
        </div>
      </div>

     
      {/* QR Scanner */}
      {scanning && (
        <div className="qr-scanner-container">
          <div className="scanner-card">
            <div className="scanner-header">
              <h3>Escaneador de QR Code</h3>
              <p>Posicione o código dentro da área destacada</p>
            </div>
            <div className="qr-scanner">
              <div className="scanner-overlay">
                <div className="scanner-frame">
                  <div className="corner top-left"></div>
                  <div className="corner top-right"></div>
                  <div className="corner bottom-left"></div>
                  <div className="corner bottom-right"></div>
                  <div className="scanning-animation"></div>
                </div>
              </div>
              <video 
                ref={ref} 
                className="scanner-video"
              />
            </div>
          </div>
        </div>
      )}

      {/* Selected Guest */}
      {selectedGuest && (
        <div className="selected-guest-card">
          <button
            className="close-button"
            onClick={() => setSelectedGuest(null)}
            aria-label="Fechar"
          >
            <span>✕</span>
          </button>
          <div className="guest-card-header">
            <div className="guest-avatar">
              {selectedGuest.nome.split(' ').map(n => n[0]).join('').toUpperCase()}
            </div>
            <div className="guest-title">
              <h3>{selectedGuest.nome}</h3>
              <span className={`status-badge ${selectedGuest.checkin ? 'checked-in' : 'pending'}`}>
                {selectedGuest.checkin ? 'Check-in Realizado' : 'Pendente'}
              </span>
            </div>
          </div>
          <div className="guest-details">
            <div className="detail-row">
              <div className="detail-item-rsvp">
                <FaChair className="detail-icon" />
                <div className="detail-content">
                  <span className="label">Mesa</span>
                  <span className="value">{selectedGuest.mesa_name || 'Não atribuída'}</span>
                </div>
              </div>
              <div className="detail-item-rsvp">
                <FaUsers className="detail-icon" />
                <div className="detail-content">
                  <span className="label">Validade</span>
                  <span className="value">{selectedGuest.validade} pessoa(s)</span>
                </div>
              </div>
            </div>
            <div className="detail-row">
              <div className="detail-item-rsvp">
                <div className="detail-content">
                  <span className="label">Status</span>
                  <span className="value status-value">{selectedGuest.status}</span>
                </div>
              </div>
              {selectedGuest.checkin && (
                <div className="detail-item-rsvp">
                  <FaClock className="detail-icon" />
                  <div className="detail-content">
                    <span className="label">Check-in realizado</span>
                    <span className="value">{new Date(selectedGuest.checkin_time).toLocaleString()}</span>
                  </div>
                </div>
              )}
            </div>
          </div>
          {!selectedGuest.checkin && (
            <div className="action-section">
              <button
                className="checkin-button primary"
                onClick={() => handleCheckIn(selectedGuest.id)}
                disabled={loading}
              >
                <FaCheckCircle className="button-icon" />
                <span>Marcar Presença</span>
                <div className="button-shine"></div>
              </button>
            </div>
          )}
        </div>
      )}

      {/* Guest List */}
      <div className="guest-list-rsvp">
        <div className="guest-list-header">
          <div className="list-title">
            <h3>Lista de Convidados</h3>
            <span className="guest-count">{filteredGuests.length} convidado(s)</span>
          </div>
          <div className="list-actions">
            <ExportButtons guests={guests} />
          </div>
        </div>
        
        {loading ? (
          <div className="loading-state">
            <div className="loading-spinner"></div>
            <p>Carregando convidados...</p>
          </div>
        ) : filteredGuests.length === 0 ? (
          <div className="empty-state">
            <div className="empty-icon">
              <FaUsers />
            </div>
            <h4>Nenhum convidado encontrado</h4>
            <p>Tente ajustar seus termos de pesquisa</p>
          </div>
        ) : (
          <div className="guest-grid">
            {filteredGuests.map(guest => (
              <div
                key={guest.id}
                className={`guest-card ${guest.checkin ? 'checked-in' : ''} ${selectedGuest?.id === guest.id ? 'selected' : ''}`}
                onClick={() => setSelectedGuest(guest)}
              >
                <div className="guest-avatar-small">
                  {guest.nome.split(' ').map(n => n[0]).join('').toUpperCase()}
                </div>
                <div className="guest-info-rsvp">
                  <h4 className="guest-name">{guest.nome}</h4>
                  <div className="guest-meta">
                    <span className="meta-item">
                      <FaChair className="meta-icon" />
                      {guest.mesa_name || 'Sem mesa'}
                    </span>
                    <span className="meta-divider">•</span>
                    <span className="meta-item">
                      {guest.validade} pessoa(s)
                    </span>
                  </div>
                </div>
                <div className="guest-status">
                  <span className={`status-indicator ${guest.checkin ? 'checked-in' : 'pending'}`}>
                    {guest.checkin ? '✓' : '●'}
                  </span>
                  <span className="status-text">
                    {guest.checkin ? 'Confirmado' : 'Pendente'}
                  </span>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

       {/* Simple Table Seating Map */}
      {eventoId && (
        <SimpleTableSeatingMap 
          eventoId={eventoId} 
          guests={guests} 
          highlightedTableId={highlightedTableId} 
        />
      )}

    </div>
  );
}

export default RSVP;