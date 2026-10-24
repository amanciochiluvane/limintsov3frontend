import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { ConviteEditorAdminCard } from '../../convite/painel/ConviteEditorCard';
import JSZip from 'jszip';
import { saveAs } from 'file-saver';
import {
  Typography,
  Grid,
  Paper,
  Tabs,
  Tab,
  Box,
  TextField,
  IconButton,
  Button,
  Avatar,
  Chip,
  Divider,
  Table,
  TableBody,
  TableCell,
  TableRow,
  TableHead,
  FormControl,
  InputLabel,
  Select,
  MenuItem,
  useMediaQuery,
} from '@mui/material';
import { 
  Edit, 
  Save, 
  Cancel,
  Link as LinkIcon,
  LocationOn,
  Schedule,
  MusicNote,
  Checkroom,
  PhotoLibrary,
  Description,
  AccountCircle,
  Payment,
  PhoneAndroid,
  CardGiftcard,
  Event as EventIcon
} from '@mui/icons-material';
import { motion } from 'framer-motion';
import { FaDownload } from 'react-icons/fa';
import { useUpdateSiteUrl, useUpdatePacote, useTabelas } from '../../hooks/useAdmin';
import { usePacotes } from '../../hooks/usePacotes';
import './styles/EventsList.css';

const EventDetails = ({ evento}) => {
  const navigate = useNavigate();
  const [editingSiteUrl, setEditingSiteUrl] = useState(null);
  const [tempSiteUrl, setTempSiteUrl] = useState('');
  const [activeTab, setActiveTab] = useState(0);
  const [editingPacote, setEditingPacote] = useState(false);
  const [selectedPacoteId, setSelectedPacoteId] = useState(evento.pacote_id || '');

  const isMobile = useMediaQuery('(max-width:768px)');

  const updateSiteUrl = useUpdateSiteUrl();
  const updatePacote = useUpdatePacote();
  const { data: pacotes = [] } = usePacotes(); // Reutiliza o hook que já existe para pacotes

  const restrictedPackages = ['Crystal', 'Noivado Essencial', 'Aniversário Essencial'];

  const tabItems = [
    { label: 'Informações', icon: <EventIcon /> },
    { label: 'Protagonistas', icon: <AccountCircle /> },
    ...(restrictedPackages.includes(evento.pacote_nome)
      ? []
      : [
          { label: 'Contas Bancárias', icon: <Payment /> },
          { label: 'Carteiras Móveis', icon: <PhoneAndroid /> },
          { label: 'Lista de Presentes', icon: <CardGiftcard /> },
        ]),
    { label: 'Programa do Evento', icon: <Schedule /> },
    { label: 'Fotos', icon: <PhotoLibrary /> },
    { label: 'Declarações', icon: <Description /> },
    { label: 'Gestores', icon: <AccountCircle /> }
  ];

  useEffect(() => {
    if (editingPacote && evento.tipo_evento === 'Casamento/Lobolo') {
         }
  }, [editingPacote, evento.tipo_evento]);

  const handleEditSiteUrl = (currentUrl) => {
    setEditingSiteUrl(evento.id);
    setTempSiteUrl(currentUrl || '');
  };

  const handleSaveSiteUrl = () => {
    updateSiteUrl.mutate(
      { id: evento.id, site_url: tempSiteUrl },
      {
        onSuccess: () => {
         
          setEditingSiteUrl(null);
        }
      }
    );
  };

  const handleCancelEdit = () => {
    setEditingSiteUrl(null);
    setTempSiteUrl('');
  };

  const handleEditPacote = () => {
    setEditingPacote(true);
    setSelectedPacoteId(evento.pacote_id || '');
  };

  const handleSavePacote = () => {
    updatePacote.mutate(
      { id: evento.id, pacote_id: selectedPacoteId },
      {
        onSuccess: () => {
          const pacoteSelecionado = pacotes.find(p => p.id === Number(selectedPacoteId));
         
          setEditingPacote(false);
        }
      }
    );
  };

  const handleCancelPacoteEdit = () => {
    setEditingPacote(false);
    setSelectedPacoteId(evento.pacote_id || '');
  };

  const formatDate = (dateString) => {
    if (!dateString) return 'N/A';
    const date = new Date(dateString);
    return date.toLocaleDateString('pt-PT', {
      day: '2-digit',
      month: '2-digit',
      year: 'numeric'
    });
  };

  const handleTabChange = (event, newValue) => {
    setActiveTab(newValue);
  };

  const restricted = restrictedPackages.includes(evento.pacote_nome);

  const tabIndexMap = restricted
    ? { 0: 0, 1: 1, 2: 5, 3: 6, 4: 7, 5: 8 }
    : { 0: 0, 1: 1, 2: 2, 3: 3, 4: 4, 5: 5, 6: 6, 7: 7, 8: 8 };

  const renderTabContent = () => {
    switch (tabIndexMap[activeTab]) {
      case 0: // Informações
        return (
          <Grid container spacing={2}>
            <Grid item xs={12} md={6}>
              <Paper elevation={0} className="info-card">
                <div className="info-item">
                  <Typography variant="subtitle2">Tipo:</Typography>
                  <Typography>{evento.tipo_evento}</Typography>
                </div>
                <div className="info-item">
                  <Typography variant="subtitle2">Pacote:</Typography>
                  {editingPacote && evento.tipo_evento === 'Casamento/Lobolo' ? (
                    <div className="pacote-edit">
                      <FormControl fullWidth size="small">
                        <InputLabel>Pacote</InputLabel>
                        <Select
                          value={selectedPacoteId}
                          label="Pacote"
                          onChange={(e) => setSelectedPacoteId(e.target.value)}
                        >
                          {pacotes.map((pacote) => (
                            <MenuItem key={pacote.id} value={pacote.id}>
                              {pacote.nome}
                            </MenuItem>
                          ))}
                        </Select>
                      </FormControl>
                      <IconButton onClick={handleSavePacote} sx={{ color: '#5de97c' }}>
                        <Save />
                      </IconButton>
                      <IconButton onClick={handleCancelPacoteEdit} sx={{ color: '#e95d5d' }}>
                        <Cancel />
                      </IconButton>
                    </div>
                  ) : (
                    <div className="pacote-display">
                      <Typography>{evento.pacote_nome || 'N/A'}</Typography>
                      {evento.tipo_evento === 'Casamento/Lobolo' && (
                        <IconButton 
                          size="small" 
                          onClick={handleEditPacote}
                          sx={{ color: '#e9be5d' }}
                        >
                          <Edit />
                        </IconButton>
                      )}
                    </div>
                  )}
                </div>
                <div className="info-item">
                  <Typography variant="subtitle2">Data:</Typography>
                  <Typography>{formatDate(evento.data_evento)}</Typography>
                </div>
                <div className="info-item">
                  <Typography variant="subtitle2">Local:</Typography>
                  <Typography>
                    {evento.local_evento || 'N/A'}
                    {evento.localizacao_google_maps && (
                      <IconButton 
                        size="small" 
                        onClick={() => window.open(evento.localizacao_google_maps, '_blank')}
                        sx={{ ml: 1 }}
                      >
                        <LocationOn fontSize="small" />
                      </IconButton>
                    )}
                  </Typography>
                </div>
                <div className="info-item">
                  <Typography variant="subtitle2">Organização:</Typography>
                  <Typography>{evento.organizacao || 'N/A'}</Typography>
                </div>
              </Paper>
            </Grid>

            <Grid item xs={12} md={6}>
              <Paper elevation={0} className="info-card">
                <div className="info-item">
                  <Typography variant="subtitle2">Música de Fundo:</Typography>
                  <Typography>{evento.musica_fundo || 'N/A'}</Typography>
                </div>
                <div className="info-item">
                  <Typography variant="subtitle2">Dress Code:</Typography>
                  <Typography>{evento.dress_code || 'N/A'}</Typography>
                </div>
                <div className="info-item">
                  <Typography variant="subtitle2">Site URL:</Typography>
                  {editingSiteUrl === evento.id ? (
                    <div className="site-url-edit">
                      <TextField
                        size="small"
                        value={tempSiteUrl}
                        onChange={(e) => setTempSiteUrl(e.target.value)}
                        fullWidth
                        InputProps={{
                          startAdornment: <LinkIcon sx={{ mr: 1, color: '#e9be5d' }} />
                        }}
                      />
                      <IconButton onClick={handleSaveSiteUrl} sx={{ color: '#5de97c' }}>
                        <Save />
                      </IconButton>
                      <IconButton onClick={handleCancelEdit} sx={{ color: '#e95d5d' }}>
                        <Cancel />
                      </IconButton>
                    </div>
                  ) : (
                    <div className="site-url-display">
                      <Typography>
                        {evento.site_url || 'N/A'}
                        {evento.site_url && (
                          <IconButton 
                            size="small" 
                            onClick={() => window.open(evento.site_url, '_blank')}
                            sx={{ ml: 1 }}
                          >
                            <LinkIcon fontSize="small" />
                          </IconButton>
                        )}
                      </Typography>
                      <IconButton 
                        size="small" 
                        onClick={() => handleEditSiteUrl(evento.site_url)}
                        sx={{ color: '#e9be5d' }}
                      >
                        <Edit />
                      </IconButton>
                    </div>
                  )}
                </div>
              </Paper>
            </Grid>

            <Grid item xs={12} md={6}>
              <ConviteEditorAdminCard eventoId={evento.id} onOpen={() => navigate(`/admin/convites/${evento.id}`)} />
            </Grid>

            <Grid item xs={12} md={6}>
              <Paper elevation={0} className="info-card">
                <div className="info-item">
                  <Typography variant="subtitle2">Versículos:</Typography>
                  <Typography>{evento.versiculos || 'N/A'}</Typography>
                </div>
                <div className="info-item">
                  <Typography variant="subtitle2">Características do Convite:</Typography>
                  <Typography>{evento.caracteristicas_convite || 'N/A'}</Typography>
                </div>
                <div className="info-item">
                  <Typography variant="subtitle2">Cores:</Typography>
                  <Typography>{evento.cores?.join(', ') || 'N/A'}</Typography>
                </div>
              </Paper>
            </Grid>
          </Grid>
        );

      case 1: // Protagonistas
        return (
          <Paper elevation={0} className="info-card">
            {evento.protagonistas?.length > 0 ? (
              <Grid container spacing={2}>
                {evento.protagonistas.map((protagonista, idx) => (
                  <Grid item xs={12} sm={6} key={idx}>
                    <Paper elevation={1} sx={{ p: 2, borderRadius: 2 }}>
                      <div className="protagonista-header">
                        <Avatar sx={{ bgcolor: '#e9be5d', mr: 2 }}>
                          {protagonista.tipo?.charAt(0)}
                        </Avatar>
                        <Typography variant="subtitle1">
                          {protagonista.tipo}: {protagonista.primeiro_nome} {protagonista.ultimo_nome}
                        </Typography>
                      </div>
                      <Divider sx={{ my: 2 }} />
                      <div className="info-grid">
                        <div className="info-item">
                          <Typography variant="subtitle2">Contacto:</Typography>
                          <Typography>{protagonista.contacto || 'N/A'}</Typography>
                        </div>
                        <div className="info-item">
                          <Typography variant="subtitle2">Email:</Typography>
                          <Typography>{protagonista.email || 'N/A'}</Typography>
                        </div>
                        <div className="info-item">
                          <Typography variant="subtitle2">Pai:</Typography>
                          <Typography>{protagonista.nome_pai || 'N/A'}</Typography>
                        </div>
                        <div className="info-item">
                          <Typography variant="subtitle2">Mãe:</Typography>
                          <Typography>{protagonista.nome_mae || 'N/A'}</Typography>
                        </div>
                      </div>
                    </Paper>
                  </Grid>
                ))}
              </Grid>
            ) : (
              <Typography variant="body2" className="empty-text">
                Nenhum protagonista registrado.
              </Typography>
            )}
          </Paper>
        );

      case 2: // Contas Bancárias
        return (
          <Paper elevation={0} className="info-card">
            {evento.contas_bancarias?.length > 0 ? (
              <Grid container spacing={2}>
                {evento.contas_bancarias.map((conta, idx) => (
                  <Grid item xs={12} sm={6} key={idx}>
                    <Paper elevation={1} sx={{ p: 2, borderRadius: 2 }}>
                      <Typography variant="subtitle1" sx={{ mb: 1 }}>
                        {conta.nome_banco || 'Banco não especificado'}
                      </Typography>
                      <Divider sx={{ my: 1 }} />
                      <div className="info-grid">
                        <div className="info-item">
                          <Typography variant="subtitle2">Titular:</Typography>
                          <Typography>{conta.titular}</Typography>
                        </div>
                        <div className="info-item">
                          <Typography variant="subtitle2">NIB:</Typography>
                          <Typography>{conta.nib}</Typography>
                        </div>
                      </div>
                    </Paper>
                  </Grid>
                ))}
              </Grid>
            ) : (
              <Typography variant="body2" className="empty-text">
                Nenhuma conta bancária registrada.
              </Typography>
            )}
          </Paper>
        );

      case 3: // Carteiras Móveis
        return (
          <Paper elevation={0} className="info-card">
            {evento.carteiras_moveis?.length > 0 ? (
              <Grid container spacing={2}>
                {evento.carteiras_moveis.map((carteira, idx) => (
                  <Grid item xs={12} sm={6} md={4} key={idx}>
                    <Paper elevation={1} sx={{ p: 2, borderRadius: 2 }}>
                      <div className="info-item">
                        <Typography variant="subtitle2">Titular:</Typography>
                        <Typography>{carteira.titular}</Typography>
                      </div>
                      <div className="info-item">
                        <Typography variant="subtitle2">Contacto:</Typography>
                        <Typography>{carteira.contacto}</Typography>
                      </div>
                    </Paper>
                  </Grid>
                ))}
              </Grid>
            ) : (
              <Typography variant="body2" className="empty-text">
                Nenhuma carteira móvel registrada.
              </Typography>
            )}
          </Paper>
        );

      case 4: // Lista de Presentes
        return (
          <Paper elevation={0} className="info-card">
            {evento.lista_presentes?.length > 0 ? (
              <div className="presentes-container">
                {evento.lista_presentes.some(p => p.artigo) && (
                  <div className="presentes-section">
                    <Typography variant="h6" className="section-title">Artigos Desejados</Typography>
                    <Grid container spacing={2}>
                      {evento.lista_presentes.filter(p => p.artigo).map((presente, idx) => (
                        <Grid item xs={12} sm={6} md={4} key={`artigo-${idx}`}>
                          <Paper elevation={1} className="presente-card artigo-card">
                            <Typography variant="subtitle1" className="presente-title">
                              {presente.artigo}
                            </Typography>
                          </Paper>
                        </Grid>
                      ))}
                    </Grid>
                  </div>
                )}
                {evento.lista_presentes.some(p => p.loja) && (
                  <div className="presentes-section">
                    <Typography variant="h6" className="section-title">Lojas Sugeridas</Typography>
                    <Grid container spacing={2}>
                      {evento.lista_presentes.filter(p => p.loja).map((presente, idx) => (
                        <Grid item xs={12} sm={6} md={4} key={`loja-${idx}`}>
                          <Paper elevation={1} className="presente-card loja-card">
                            <Typography variant="subtitle1" className="presente-title">
                              {presente.loja}
                            </Typography>
                            {presente.contacto && (
                              <div className="info-detail">
                                <span className="detail-label">Contacto:</span>
                                <span>{presente.contacto}</span>
                              </div>
                            )}
                            {presente.localizacao && (
                              <div className="info-detail">
                                <span className="detail-label">Localização:</span>
                                <span>{presente.localizacao}</span>
                              </div>
                            )}
                          </Paper>
                        </Grid>
                      ))}
                    </Grid>
                  </div>
                )}
              </div>
            ) : (
              <Typography variant="body2" className="empty-text">
                Lista de presentes vazia.
              </Typography>
            )}
          </Paper>
        );

      case 5: // Programa do Evento
        return (
          <Paper elevation={0} className="info-card">
            {evento.programas_evento?.length > 0 ? (
              <Table size="small">
                <TableHead>
                  <TableRow>
                    <TableCell className="table-header">Evento</TableCell>
                    <TableCell className="table-header">Data</TableCell>
                    <TableCell className="table-header">Hora</TableCell>
                    <TableCell className="table-header">Local</TableCell>
                  </TableRow>
                </TableHead>
                <TableBody>
                  {evento.programas_evento
                    .filter((programa, index, self) => 
                      self.findIndex(p => p.id === programa.id) === index
                    )
                    .sort((a, b) => {
                      const dateA = new Date(`${a.data_programa}T${a.hora_programa}`);
                      const dateB = new Date(`${b.data_programa}T${b.hora_programa}`);
                      return dateA - dateB;
                    })
                    .map((programa, idx) => (
                      <TableRow key={idx} hover>
                        <TableCell>{programa.tipo_programa}</TableCell>
                        <TableCell>{formatDate(programa.data_programa)}</TableCell>
                        <TableCell>{programa.hora_programa}</TableCell>
                        <TableCell>{programa.local_programa}</TableCell>
                      </TableRow>
                    ))}
                </TableBody>
              </Table>
            ) : (
              <Typography variant="body2" className="empty-text">
                Nenhum evento programado.
              </Typography>
            )}
          </Paper>
        );

      case 6: // Fotos
        return (
          <Paper elevation={0} className="info-card">
            {evento.galeria_fotos?.length > 0 ? (
              <Button
                variant="contained"
                color="primary"
                startIcon={<FaDownload />}
                onClick={async () => {
                  const zip = new JSZip();
                  const folder = zip.folder('fotos_evento');

                  await Promise.all(
                    evento.galeria_fotos.map(async (fotoUrl, index) => {
                      const response = await fetch(fotoUrl);
                      const blob = await response.blob();
                      folder.file(`foto_evento_${index + 1}.${fotoUrl.split('.').pop()}`, blob);
                    })
                  );

                  zip.generateAsync({ type: 'blob' }).then((content) => {
                    saveAs(content, 'fotos_evento.zip');
                  });
                }}
              >
                Baixar Fotos do Evento
              </Button>
            ) : (
              <Typography variant="body2" className="empty-text">
                Nenhuma foto do evento disponível.
              </Typography>
            )}
          </Paper>
        );

      case 7: // Declarações
        return (
          <Paper elevation={0} className="info-card">
            {evento.protagonistas?.length > 0 ? (
              <Grid container spacing={2}>
                {evento.protagonistas.map((protagonista, idx) => (
                  <Grid item xs={12} key={idx}>
                    <Paper elevation={1} sx={{ p: 2, borderRadius: 2 }}>
                      <Typography variant="subtitle1" sx={{ mb: 1 }}>
                        {protagonista.tipo}: {protagonista.primeiro_nome} {protagonista.ultimo_nome}
                      </Typography>
                      {protagonista.declaracao ? (
                        <Typography className="declaration-text">
                          {protagonista.declaracao}
                        </Typography>
                      ) : (
                        <Typography variant="body2" className="empty-text">
                          Nenhuma declaração fornecida.
                        </Typography>
                      )}
                    </Paper>
                  </Grid>
                ))}
              </Grid>
            ) : (
              <Typography variant="body2" className="empty-text">
                Nenhum protagonista registrado.
              </Typography>
            )}
          </Paper>
        );

      case 8: // Gestores
        return (
          <Paper elevation={0} className="info-card">
            {evento.gestores?.length > 0 ? (
              <Grid container spacing={2}>
                {evento.gestores.map((gestor, idx) => (
                  <Grid item xs={12} sm={6} key={idx}>
                    <Paper elevation={1} sx={{ p: 2, borderRadius: 2 }}>
                      <div className="protagonista-header">
                        <Avatar sx={{ bgcolor: '#5d8ce9', mr: 2 }}>
                          {gestor.primeiro_nome?.charAt(0)}
                        </Avatar>
                        <Typography variant="subtitle1">
                          {gestor.primeiro_nome} {gestor.ultimo_nome}
                        </Typography>
                      </div>
                      <Divider sx={{ my: 2 }} />
                      <div className="info-grid">
                        <div className="info-item">
                          <Typography variant="subtitle2">Email:</Typography>
                          <Typography>{gestor.email}</Typography>
                        </div>
                      </div>
                    </Paper>
                  </Grid>
                ))}
              </Grid>
            ) : (
              <Typography variant="body2" className="empty-text">
                Nenhum gestor registrado.
              </Typography>
            )}
          </Paper>
        );

      default:
        return null;
    }
  };

  return (
    <motion.div 
      className="event-details"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      transition={{ duration: 0.3 }}
    >
      <Box sx={{ borderBottom: 1, borderColor: 'divider', mb: 3 }}>
        <Tabs
          value={activeTab}
          onChange={handleTabChange}
          variant="scrollable"
          scrollButtons="auto"
          allowScrollButtonsMobile
        >
          {tabItems.map((tab, index) => (
            <Tab 
              key={index} 
              label={isMobile ? null : tab.label} 
              icon={tab.icon} 
              iconPosition="start"
              sx={{ minHeight: 48 }}
            />
          ))}
        </Tabs>
      </Box>
      {renderTabContent()}
    </motion.div>
  );
};

export default EventDetails;