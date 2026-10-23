import { useState, useEffect } from 'react';
import { FaUserCircle, FaCheck, FaTimes } from 'react-icons/fa';
import { ToastContainer, toast } from 'react-toastify';
import 'react-toastify/dist/ReactToastify.css';
import check from '../../assets/check.png';
import logicon from '../../assets/limintso.png';
import './DadosCasamento.css';
import "./EditorSiteBuilder.css"
import './TutorialChecklist.css';
import { usePreviewRefresh } from '../../store/previewRefreshStore';


import FormDadosBasicos from './FormDadosBasicos';
import FormProgramas from './FormProgramas';
import FormMusica from './FormMusica';
import FormDeclaracoes from './FormDeclaracoes';
import FormContasBancarias from './FormContasBancarias';
import FormCarteirasMoveis from './FormCarteirasMoveis';
import FormListaPresentes from './FormListaPresentes';
import FormVersiculos from './FormVersiculos';
import FormCoresCaracteristicas from './FormCoresCaracteristicas';
import FotoUpload from '../FotoUpload/FotoUpload';
import FormFotoPerfil from './FormFotoPerfil';
import DeviceMockup from '../DeviceMockup/DeviceMockup';

export default function DadosEvento() {
  const [loading, setLoading] = useState(true);
  const [showWelcomePopup, setShowWelcomePopup] = useState(
    !localStorage.getItem('welcomePopupShown')
  );
  const [activeForm, setActiveForm] = useState(null);
  const [evento, setEvento] = useState(null);
  const [tipoEvento, setTipoEvento] = useState('');
  const [hasGiftFeatures, setHasGiftFeatures] = useState(false);
  const [hasDesignFeatures, setHasDesignFeatures] = useState(false);
  const [hasDressCode, setHasDressCode] = useState(false);
  const [isTutorialActive, setIsTutorialActive] = useState(false);
  const { triggerRefresh,refreshKey } = usePreviewRefresh();



  const [completedSteps, setCompletedSteps] = useState({
    foto_perfil: false,
    protagonistas: false,
    versiculos: false,
    declaracoes: false,
    musica_fundo: false,
    programas_evento: false,
    galeria_fotos: false,
    cores: false,
    contas_bancarias: false,
    carteiras_moveis: false,
    lista_presentes: false,
  });

  const token = sessionStorage.getItem('token');

  const fetchData = async () => {
    if (!token) {
      toast.error('Por favor, faça login novamente');
      return;
    }

    try {
      setLoading(true);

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
      if (!eventoData) throw new Error('No event data found');
     

      setEvento(eventoData);
      setTipoEvento(eventoData.tipo_evento);

      const pacoteId = eventoData.pacote_id;
      let hasGifts = false;
      if (pacoteId) {
        const pacoteResponse = await fetch(
          `${import.meta.env.VITE_APP_BACKEND_URL}/api/pacotes/${pacoteId}`,
          {
            method: 'GET',
            headers: {
              'Authorization': `Bearer ${token}`,
              'Content-Type': 'application/json'
            }
          }
        );
        const pacoteData = await pacoteResponse.json();
        const funcionalidades = pacoteData.funcionalidades || [];

        const giftPackages = ['Emerald', 'Diamond', 'Noivado Completo', 'Thousand Things', 'Graduação'];
        hasGifts = pacoteData.nome && giftPackages.includes(pacoteData.nome.trim());
        setHasGiftFeatures(hasGifts);

        const normalizedFuncionalidades = funcionalidades.map(f => f.toLowerCase().trim());
        setHasDesignFeatures(normalizedFuncionalidades.some(f =>
          f === 'design personalizado' || f === 'design premium'
        ));
        setHasDressCode(normalizedFuncionalidades.some(f =>
          f === 'dress code' || f === 'todas funcionalidades inclusas no pacote crystal e emerald'
        ));
      }

      setCompletedSteps(prev => ({
        ...prev,
        foto_perfil: !!eventoData.foto_perfil && eventoData.foto_perfil.trim() !== '',
        versiculos: !!eventoData.versiculos && eventoData.versiculos.trim() !== '',
        cores: !!eventoData.cores && eventoData.cores.some(c => c && c.trim() !== '') &&
               (!hasDesignFeatures || (eventoData.caracteristicas_convite && eventoData.caracteristicas_convite.trim() !== '')) &&
               (!hasDressCode || (eventoData.dress_code && eventoData.dress_code.trim() !== '')),
      }));

      const protagonistasResponse = await fetch(`${import.meta.env.VITE_APP_BACKEND_URL}/api/protagonistas/${eventoData.id}`, {
        method: 'GET',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        }
      });
      const protagonistas = await protagonistasResponse.json();
      const camposObrigatorios = ['primeiro_nome', 'ultimo_nome', 'nome_pai', 'nome_mae'];
      const todosCamposPreenchidos = protagonistas.every(p =>
        camposObrigatorios.every(campo => p[campo] && p[campo] !== '')
      );
      setCompletedSteps(prev => ({
        ...prev,
        protagonistas: protagonistas.length >= 1 && todosCamposPreenchidos,
        declaracoes: protagonistas.some(p => p.declaracao && p.declaracao !== ''),
      }));

      const programasResponse = await fetch(`${import.meta.env.VITE_APP_BACKEND_URL}/api/eventos/programas/${eventoData.id}`, {
        method: 'GET',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        }
      });
      const programas = await programasResponse.json();
      setCompletedSteps(prev => ({ ...prev, programas_evento: programas.length > 0 }));

      setCompletedSteps(prev => ({ ...prev, musica_fundo: !!eventoData.musica_fundo }));

      const fotosResponse = await fetch(`${import.meta.env.VITE_APP_BACKEND_URL}/api/eventos/${eventoData.id}/fotos`, {
        method: 'GET',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        }
      });
      const fotos = await fotosResponse.json();
      setCompletedSteps(prev => ({ ...prev, galeria_fotos: fotos.length > 0 }));

      if (hasGifts) {
        const contasResponse = await fetch(`${import.meta.env.VITE_APP_BACKEND_URL}/api/eventos/contas_bancarias/${eventoData.id}`, {
          method: 'GET',
          headers: { 'Authorization': `Bearer ${token}`, 'Content-Type': 'application/json' }
        });
        const contas = await contasResponse.json();
        setCompletedSteps(prev => ({ ...prev, contas_bancarias: contas.length > 0 }));

        const carteirasResponse = await fetch(`${import.meta.env.VITE_APP_BACKEND_URL}/api/eventos/carteiras_moveis/${eventoData.id}`, {
          method: 'GET',
          headers: { 'Authorization': `Bearer ${token}`, 'Content-Type': 'application/json' }
        });
        const carteiras = await carteirasResponse.json();
        setCompletedSteps(prev => ({ ...prev, carteiras_moveis: carteiras.length > 0 }));

        const presentesResponse = await fetch(`${import.meta.env.VITE_APP_BACKEND_URL}/api/eventos/lista_presentes/${eventoData.id}`, {
          method: 'GET',
          headers: { 'Authorization': `Bearer ${token}`, 'Content-Type': 'application/json' }
        });
        const presentes = await presentesResponse.json();
        setCompletedSteps(prev => ({ ...prev, lista_presentes: presentes.length > 0 }));
      }

    } catch (error) {
      console.error('Error fetching data:', error);
      toast.error(error.message || 'Error loading data');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, []);

  useEffect(() => {
    if (!isTutorialActive) return;

    const checklistItems = document.querySelectorAll('.checklist-item');
    const tutorialMessage = document.querySelector('.tutorial-message');

    checklistItems.forEach((item, index) => {
      setTimeout(() => {
        item.scrollIntoView({ behavior: 'smooth', block: 'center' });

        if (tutorialMessage) {
          const itemRect = item.getBoundingClientRect();
          const offset = -150;
          const newTop = itemRect.top + window.scrollY + offset;
          tutorialMessage.style.top = `${newTop}px`;
        }
      }, index * 500);
    });

    const totalDelay = checklistItems.length * 500 + 1000;
    setTimeout(() => {
      if (tutorialMessage) {
        tutorialMessage.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }
    }, totalDelay);

  }, [isTutorialActive]);

  const handleStepCompletion = (stepName) => {
    setCompletedSteps(prev => ({ ...prev, [stepName]: true }));
    setActiveForm(null);
    triggerRefresh();
  };

  const getStepDisplayName = (step) => {
    const stepNames = {
      foto_perfil: 'Foto de Perfil',
      protagonistas: 'Dados Básicos',
      versiculos: 'Versículos/Frases',
      declaracoes: 'Declarações',
      musica_fundo: 'Música de Fundo',
      programas_evento: 'Programas do Evento',
      galeria_fotos: 'Fotos',
      cores: 'Personalização do Convite',
      contas_bancarias: 'Contas Bancárias',
      carteiras_moveis: 'Carteiras Móveis',
      lista_presentes: 'Lista de Presentes',
    };
    return stepNames[step] || step;
  };

 
  const getStepNumber = (step) => {
    const stepsOrder = [
      'foto_perfil',
      'protagonistas',
      'versiculos',
      'declaracoes',
      'musica_fundo',
      'programas_evento',
      'galeria_fotos',
      ...(hasDesignFeatures?['cores']:[]),
      ...(hasGiftFeatures ? ['contas_bancarias', 'carteiras_moveis', 'lista_presentes'] : []),
    ];
    return stepsOrder.indexOf(step) + 1;
  };

  const openFormPopup = (formName) => {
    setActiveForm(formName);
  };

  const handleCloseWelcomePopup = () => {
    setShowWelcomePopup(false);
    localStorage.setItem('welcomePopupShown', 'true');
    setIsTutorialActive(true);

    setTimeout(() => {
      const checklistSection = document.querySelector('.checklist-section');
      if (checklistSection) {
        checklistSection.scrollIntoView({ behavior: 'smooth' });
      }
    }, 100);

    const checklistItems = document.querySelectorAll('.checklist-item');
    const tutorialDuration = checklistItems.length * 500 + 6000;
    setTimeout(() => setIsTutorialActive(false), tutorialDuration);
  };

  const renderForm = () => {
    if (!evento) return null;

    switch (activeForm) {
      case 'foto_perfil':
        return <FormFotoPerfil onSuccess={() => handleStepCompletion('foto_perfil')} />;
      case 'protagonistas':
        return <FormDadosBasicos onSuccess={() => handleStepCompletion('protagonistas')} />;
      case 'versiculos':
        return <FormVersiculos onSuccess={() => handleStepCompletion('versiculos')} />;
      case 'declaracoes':
        return <FormDeclaracoes onSuccess={() => handleStepCompletion('declaracoes')} />;
      case 'musica_fundo':
        return <FormMusica onSuccess={() => handleStepCompletion('musica_fundo')} />;
      case 'programas_evento':
        return <FormProgramas onSuccess={() => handleStepCompletion('programas_evento')} />;
      case 'galeria_fotos':
        return <FotoUpload onSuccess={() => handleStepCompletion('galeria_fotos')} />;
      case 'cores':
        return hasDesignFeatures? <FormCoresCaracteristicas onSuccess={() => handleStepCompletion('cores')} />:null;
      case 'contas_bancarias':
        return hasGiftFeatures ? <FormContasBancarias onSuccess={() => handleStepCompletion('contas_bancarias')} /> : null;
      case 'carteiras_moveis':
        return hasGiftFeatures ? <FormCarteirasMoveis onSuccess={() => handleStepCompletion('carteiras_moveis')} /> : null;
      case 'lista_presentes':
        return hasGiftFeatures ? <FormListaPresentes onSuccess={() => handleStepCompletion('lista_presentes')} /> : null;
      default:
        return null;
    }
  };

  const visibleSteps = hasGiftFeatures ? 10 : 7;
  const completedCount = Object.entries(completedSteps)
    .filter(([step]) => hasGiftFeatures || !['contas_bancarias', 'carteiras_moveis', 'lista_presentes'].includes(step))
    .filter(([, isCompleted]) => isCompleted).length;

  const progressPercentage = (completedCount / visibleSteps) * 100;

  if (loading) {
    return (
      <div className="company-logo-container">
        <img src={logicon} className="company-logo" alt="Logotipo Limintso" />
      </div>
    );
  }

  return ( 
    <div className="dadosEvento">
      <ToastContainer position="top-right" autoClose={3000} />

      {showWelcomePopup && (
        <div className="welcome-popup-overlay">
          <div className="welcome-popup1234">
            <div className="popup-header1234">
              <h2>Bem-vindo a LIMÏNTSO!</h2>
              <button className="close-popup1234" onClick={handleCloseWelcomePopup}>×</button>
            </div>
            <div className="popup-content1234">
              <p>Ficamos muito felizes por você escolher organizar o seu evento connosco!</p>
              <br />
              <p>Siga estes passos para começar:</p>
              <br />
              <div className="welcome-step1234">
                <div className="step-number1234">1</div>
                <div className="step-content1234">
                  <h3>Foto de Perfil</h3>
                  <p>Adicione uma foto principal do evento ou dos noivos.</p>
                </div>
              </div>
              <div className="welcome-step1234">
                <div className="step-number1234">2</div>
                <div className="step-content1234">
                  <h3>Complete os Dados</h3>
                  <p>Preencha as informações essenciais das pessoas que tornam o evento especial.</p>
                </div>
              </div>
              <div className="welcome-step1234">
                <div className="step-number1234">3</div>
                <div className="step-content1234">
                  <h3>Versículo ou Frase</h3>
                  <p>Adicione um versículo ou frase especial para o convite.</p>
                </div>
              </div>
              <p className="final-tip1234">Dica: Acesse estas opções a qualquer momento no menu lateral.</p>
            </div>
            <div className="popup-footer1234">
              <button className="start-button1234" onClick={handleCloseWelcomePopup}>
                Vamos começar?
              </button>
            </div>
          </div>
        </div>
      )}

    {activeForm && (
  <div className="form-popup-overlay">
    <div className="form-popup">
      <FaTimes 
        className="close-popup" 
        onClick={() => {
          setActiveForm(null);
          triggerRefresh();    
        }} 
      />
      <div className="form-popup-content">{renderForm()}</div>
    </div>
  </div>
)}
      <section className="dashboard-container" id='editorSiteBuilder'>
        <DeviceMockup url={evento.site_url} eventoId={evento.id} paletaescolhida={evento.paleta_escolhida} refreshKey={refreshKey}/>
       
        {evento?.tipo_evento !== "Corporativo" && (
          <section className={`checklist-section ${isTutorialActive ? 'tutorial-active' : ''}`}>
            {isTutorialActive && (
              <div className="tutorial-message">
                Complete todas as etapas enquanto visualiza o seu convite
              </div>
            )}
            <h2>Edite seu convite</h2>
            <p>{completedCount === visibleSteps ? 'Etapas concluídas com sucesso, verifique o seu convite' : 'Complete todas as etapas e visualize o convite'}</p>
            <div className="progress-bar-container">
              <div className="progress-bar" style={{ width: `${progressPercentage}%` }}></div>
            </div>
            <p className="progress-text">
              {completedCount} de {visibleSteps} etapas concluídas
            </p>
            <div className="checklist-grid">
              {[
                'foto_perfil',
                'protagonistas',
                'versiculos',
                'declaracoes',
                'musica_fundo',
                'programas_evento',
                'galeria_fotos',
                ...(hasDesignFeatures?['cores']:[]),
                ...(hasGiftFeatures ? ['contas_bancarias', 'carteiras_moveis', 'lista_presentes'] : []),
              ].map((step, index) => (
                <div
                  key={step}
                  className={`checklist-item ${completedSteps[step] ? 'completed' : ''}`}
                  onClick={() => openFormPopup(step)}
                  style={{ '--item-index': index }}
                >
                  <div className="checklist-icon">
                    {completedSteps[step] ? <FaCheck /> : <span>{getStepNumber(step)}</span>}
                  </div>
                  <div className="checklist-content">
                    <h3>{getStepDisplayName(step)}</h3>
                  </div>
                  {!completedSteps[step] && <button className="checklist-action">Preencher</button>}
                </div>
              ))}
            </div>
          </section>
        )}
      </section>
    </div>
  );
}