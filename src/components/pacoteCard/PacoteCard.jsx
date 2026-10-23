// components/PacoteCard.jsx
import { motion, AnimatePresence } from 'framer-motion';
import { FiChevronDown, FiChevronUp, FiX, FiCopy, FiCheck, FiArrowRight } from 'react-icons/fi';
import { useState, useEffect } from 'react';
import { useLanguage } from '../../contexts/LanguageContext';
import { useNavigate } from 'react-router-dom';
import { usePacotes } from '../../hooks/usePacotes';
import "./PacoteCard.css";

const EVENT_CATEGORIES = [
  { id: 'Casamento/Lobolo', name_pt: 'Casamento & Lobolo', name_en: 'Wedding & Lobolo', icon: '💍' },
  { id: 'Noivado', name_pt: 'Noivado', name_en: 'Engagement', icon: '💕' },
  { id: 'Corporativo', name_pt: 'Corporativo', name_en: 'Corporate', icon: '💼' },
  {
    id: 'Aniversário/Graduação/Batismo/Crisma',
    name_pt: 'Outros Eventos',
    name_en: 'Other Events',
    icon: '🎉',
    description: 'Aniversários, Graduações, Baptismos, Crismas'
  }
];

const PAYMENT_INFO = {
  bancos: [{
    banco: 'BIM – Banco Internacional de Mocambique',
    titular: 'Telven G. S. Bila',
    conta: '166823511',
    nib: '0008 0000 1653 6771 1019 5',
    foto:'BIM'
  },
  {
      banco: 'BCI – Banco Comercial e de Investimentos',
      titular: 'Telven Bila',
      conta: '10355409710001',
      nib: '0008 0000 0355 4097 1019 5',
      foto: 'BCI'
    }
  ],
  mpesa: {
    numero: '+258 85 293 2223',
    nome: 'Stela Macuácua ',
  },
  emola: {
    numero: '+258 87 078 1197',
    nome: 'Telven Bila',
  },
};

const formatarPreco = (preco, moeda) => {
  if (!preco) return '0,00';
  const valor = parseFloat(preco).toFixed(2);
  const [inteiro, decimal] = valor.toString().split('.');
  const inteiroFormatado = inteiro.replace(/\B(?=(\d{3})+(?!\d))/g, ',');
  return `${inteiroFormatado}.${decimal}`;
};

// ─── Payment Popup ───────────────────────────────────────────────────────────
const PaymentPopup = ({ pacote, precoFinal, moeda, language, onClose, onAdvance }) => {
  const [activeTab, setActiveTab] = useState('banco');
  const [copiedKey, setCopiedKey] = useState(null);

  const copy = (text, key) => {
    navigator.clipboard.writeText(text);
    setCopiedKey(key);
    setTimeout(() => setCopiedKey(null), 2000);
  };

  const CopyBtn = ({ text, id }) => (
    <button
      onClick={() => copy(text, id)}
      className="copy-btn"
    >
      {copiedKey === id ? <FiCheck size={14} /> : <FiCopy size={14} />}
      {copiedKey === id
        ? (language === 'en' ? 'Copied!' : 'Copiado!')
        : (language === 'en' ? 'Copy' : 'Copiar')}
    </button>
  );

  const tabs = [
    { id: 'banco', label: language === 'en' ? 'Bank' : 'Banco' },
    { id: 'mpesa', label: 'M-Pesa' },
    { id: 'emola', label: 'e-Mola' },
  ];

  return (
    <AnimatePresence>
      <motion.div
        className="payment-overlay"
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        onClick={onClose}
      >
        <motion.div
          className="payment-modal"
          initial={{ opacity: 0, scale: 0.93, y: 24 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          exit={{ opacity: 0, scale: 0.93, y: 24 }}
          transition={{ type: 'spring', damping: 22, stiffness: 280 }}
          onClick={e => e.stopPropagation()}
        >
          {/* Header */}
          <div className="payment-header">
            <button className="close-btn" onClick={onClose}>
              <FiX size={18} />
            </button>
            <p className="payment-subtitle">
              {language === 'en' ? 'Payment Details' : 'Dados de Pagamento'}
            </p>
            <h2 className="payment-title">{pacote.nome}</h2>
          </div>

          {/* Package Summary */}
          <div className="package-summary">
            <div>
              <p className="summary-label">
                {language === 'en' ? 'Total to pay' : 'Total a pagar'}
              </p>
              {pacote.nome !== 'Corporativo' ? (
                <p className="summary-price">
                  {precoFinal} <span className="summary-currency">{moeda}</span>
                </p>
              ) : (
                <p className="summary-quote">
                  {language === 'en' ? 'Quote on request' : 'Cotação sob pedido'}
                </p>
              )}
            </div>
           
          </div>

          {/* Tabs */}
          <div className="payment-tabs-container">
            <div className="payment-tabs">
              {tabs.map(tab => (
                <button
                  key={tab.id}
                  onClick={() => setActiveTab(tab.id)}
                  className={`tab-btnPacoteCard ${activeTab === tab.id ? 'active' : ''}`}
                >
                  {tab.label}
                </button>
              ))}
            </div>
          </div>

          {/* Tab Content */}
          <div className="payment-content">
            {activeTab === 'banco' && (
              <div className="payment-info-grid">
                {PAYMENT_INFO.bancos.map((banco, idx) => (
                  <div key={idx} className="bank-section">
                    <MobilePayIcon label={banco.banco} nome_foto={banco.foto} />
                    {[
                      { label: language === 'en' ? 'Account Holder' : 'Titular', value: banco.titular, id: `banco-titular-${idx}` },
                      { label: language === 'en' ? 'Account Number' : 'N.º de Conta', value: banco.conta, id: `banco-conta-${idx}` },
                      { label: 'NIB', value: banco.nib, id: `banco-nib-${idx}` },
                    ].map(item => (
                      <Row key={item.id} label={item.label} value={item.value}>
                        <CopyBtn text={item.value} id={item.id} />
                      </Row>
                    ))}
                  </div>
                ))}
              </div>
            )}

            {activeTab === 'mpesa' && (
              <div className="payment-info-grid">
                <MobilePayIcon  label="M-Pesa" nome_foto="mpesa" />
                {[
                  { label: language === 'en' ? 'Number' : 'Número', value: PAYMENT_INFO.mpesa.numero, id: 'mpesa-num' },
                  { label: language === 'en' ? 'Name' : 'Nome', value: PAYMENT_INFO.mpesa.nome, id: 'mpesa-nome' },
                ].map(item => (
                  <Row key={item.id} label={item.label} value={item.value}>
                    <CopyBtn text={item.value} id={item.id} />
                  </Row>
                ))}
                <p className="mobile-pay-note">
                  {language === 'en'
                    ? 'Send payment and use your full name as reference.'
                    : 'Envie o pagamento e use o seu nome completo como referência.'}
                </p>
              </div>
            )}

            {activeTab === 'emola' && (
              <div className="payment-info-grid">
                <MobilePayIcon label="e-Mola" nome_foto="emola"/>
                {[
                  { label: language === 'en' ? 'Number' : 'Número', value: PAYMENT_INFO.emola.numero, id: 'emola-num' },
                  { label: language === 'en' ? 'Name' : 'Nome', value: PAYMENT_INFO.emola.nome, id: 'emola-nome' },
                ].map(item => (
                  <Row key={item.id} label={item.label} value={item.value}>
                    <CopyBtn text={item.value} id={item.id} />
                  </Row>
                ))}
                <p className="mobile-pay-note">
                  {language === 'en'
                    ? 'Send payment and use your full name as reference.'
                    : 'Envie o pagamento e use o seu nome completo como referência.'}
                </p>
              </div>
            )}
          </div>

          {/* Note */}
          <div className="payment-note">
            <p>
              {language === 'en'
                ? '⚠️ After payment, create your account and upload the proof of payment in our whatsapp(+258 85 293 2223) to activate the account.'
                : '⚠️ Após o pagamento, crie a sua conta e faça o upload do comprovativo no nosso whatsapp(+258 85 293 2223) para activar a conta.'}
            </p>
          </div>

          {/* Footer CTA */}
          <div className="payment-footer">
            <motion.button
              whileHover={{ scale: 1.02 }}
              whileTap={{ scale: 0.98 }}
              onClick={onAdvance}
              className="continue-btn"
            >
              {language === 'en' ? 'Continue to Create Account' : 'Avançar para Criar Conta'}
              <FiArrowRight size={18} />
            </motion.button>
          </div>
        </motion.div>
      </motion.div>
    </AnimatePresence>
  );
};

// ─── Helper sub-components ───────────────────────────────────────────────────
const Row = ({ label, value, children }) => (
  <div className="info-row">
    <p className="info-label">{label}</p>
    <div className="info-value-row">
      <p className="info-value">{value}</p>
      {children}
    </div>
  </div>
);

const MobilePayIcon = ({  label,nome_foto }) => (
  <div className="mobile-pay-icon">
    <img src={`/${nome_foto}.png`} alt="" />
    <span className="mobile-pay-label">{label}</span>
  </div>
);

// ─── Main Component ──────────────────────────────────────────────────────────
export const PacoteCard = () => {
  const [showAllFeatures, setShowAllFeatures] = useState(false);
  const [moeda, setMoeda] = useState('MZN');
  const [taxas, setTaxas] = useState({ MZN: 1, AOA: 0, EUR: 0, USD: 0, ZAR: 0 });
  const [loadingRates, setLoadingRates] = useState(true);
  const [errorRates, setErrorRates] = useState(null);
  const [activeCategory, setActiveCategory] = useState('Casamento/Lobolo');
  const [selectedPacote, setSelectedPacote] = useState(null);

  const navigate = useNavigate();
  const { language } = useLanguage();

  const { data: pacotes = [], isLoading: loadingPacotes, error: errorPacotes } = usePacotes();

  const pacotesPorCategoria = pacotes.reduce((acc, pacote) => {
    const categoria = pacote.tipo_evento || 'outros';
    if (!acc[categoria]) acc[categoria] = [];
    acc[categoria].push(pacote);
    return acc;
  }, {});

  useEffect(() => {
    const fetchExchangeRates = async () => {
      try {
        setLoadingRates(true);
        const response = await fetch(`${import.meta.env.VITE_APP_BACKEND_URL}/api/exchange-rates`);
        const data = await response.json();
        if (response.ok) {
          setTaxas({
            MZN: parseFloat(data.MZN) || 1,
            AOA: parseFloat(data.AOA) || 0,
            EUR: parseFloat(data.EUR) || 0,
            USD: parseFloat(data.USD) || 0,
            ZAR: parseFloat(data.ZAR) || 0,
          });
        } else throw new Error('Erro ao buscar taxas');
      } catch (err) {
        setErrorRates(language === 'en' ? 'Could not load exchange rates.' : 'Não foi possível carregar as taxas de câmbio.');
      } finally {
        setLoadingRates(false);
      }
    };
    fetchExchangeRates();
  }, [language]);

  const getFeatureText = (feature) => {
    if (!feature) return '';
    if (typeof feature === 'object' && feature !== null) {
      return feature[language] || feature.pt || feature.en || (language === 'en' ? 'Feature' : 'Funcionalidade');
    }
    return String(feature);
  };

  const precoConvertido = (preco) => {
    if (loadingRates || errorRates || !taxas[moeda]) return preco;
    return (preco * taxas[moeda]).toFixed(2);
  };

  const handleChoosePackage = (pacote) => {
    setSelectedPacote(pacote);
  };

  const handleAdvance = () => {
    if (!selectedPacote) return;
    navigate('/criar-conta', {
      state: {
        tipo_evento: selectedPacote.tipo_evento,
        pacote_id: selectedPacote.id,
        pacoteNome: selectedPacote.nome,
      },
    });
    setSelectedPacote(null);
  };

  if (loadingPacotes) {
    return <div className="loading-pacotes"> {language === 'en' ? 'Loading packages...' : 'Carregando pacotes...'} </div>;
  }

  if (errorPacotes) {
    return <div className="error-message"> {language === 'en' ? 'Error loading packages. Please try again later.' : 'Erro ao carregar os pacotes. Tente novamente mais tarde.'} </div>;
  }

  return (
    <>
      {selectedPacote && (
        <PaymentPopup
          pacote={selectedPacote}
          precoFinal={formatarPreco(precoConvertido(selectedPacote.preco))}
          moeda={moeda}
          language={language}
          onClose={() => setSelectedPacote(null)}
          onAdvance={handleAdvance}
        />
      )}

      <div className="pricingTabsLandingPage">
        <select
          className="pricingSelectLandingPage"
          value={activeCategory}
          onChange={(e) => setActiveCategory(e.target.value)}
        >
          {EVENT_CATEGORIES.map(category => (
            <option key={category.id} value={category.id}>
              {language === 'pt' ? category.name_pt : category.name_en}
            </option>
          ))}
        </select>
      </div>

      {EVENT_CATEGORIES.map(category => (
        <div
          key={category.id}
          className={`category-content ${activeCategory === category.id ? 'active' : ''}`}
        >
          {pacotesPorCategoria[category.id]?.length > 0 ? (
            <div className="plansGridLandingPage">
              {pacotesPorCategoria[category.id].map(pacote => (
                <motion.div
                  key={pacote.id}
                  className="planCardLandingPage"
                  whileHover={{ y: -5 }}
                  transition={{ duration: 0.2 }}
                >
                  <h3 className="planNameLandingPage">{pacote.nome}</h3>

                  {loadingRates ? (
                    <div className="loading-spinner">
                      <div className="spinner"></div>
                      <p>{language === 'en' ? 'Loading rates...' : 'Carregando taxas...'}</p>
                    </div>
                  ) : errorRates ? (
                    <div className="error-message">{errorRates}</div>
                  ) : (
                    <>
                      <div className="planPriceLandingPage">
                        <span className="planAmountLandingPage">
                          {pacote.nome !== 'Corporativo' ? (
                            <>
                              {formatarPreco(precoConvertido(pacote.preco))}
                              <span className="planCurrencyLandingPage">{moeda}</span>
                            </>
                          ) : (
                            <>{language === 'en' ? 'Request Quote' : 'Pedir Cotação'}</>
                          )}
                        </span>
                      </div>

                      {pacote.nome !== 'Corporativo' && (
                        <select
                          className="planCtaBtnLandingPage"
                          value={moeda}
                          onChange={(e) => setMoeda(e.target.value)}
                        >
                          <option value="MZN">Metical (MT)</option>
                          <option value="AOA">Kwanza (AOA)</option>
                          <option value="EUR">Euro (EUR)</option>
                          <option value="USD">Dólar (USD)</option>
                          <option value="ZAR">Rand (ZAR)</option>
                        </select>
                      )}
                    </>
                  )}

                  <hr className="planDividerLandingPage" />

                  <h2 className="planIncludedLabelLandingPage">
                    {pacote.nome === 'Corporativo'
                      ? ''
                      : language === 'en' ? 'Included in the Package' : 'Incluso no Pacote'}
                  </h2>

                  <ul className="pacote-card-features">
                    {(pacote.funcionalidades || []).slice(0, showAllFeatures ? undefined : 5).map((feature, index) => (
                      <li key={index}>
                        <span className="feature-icon">✓</span>
                        <span className="feature-text">{getFeatureText(feature)}</span>
                      </li>
                    ))}
                  </ul>

                  {pacote.funcionalidades?.length > 5 && (
                    <button
                      className="show-more-btn"
                      onClick={() => setShowAllFeatures(!showAllFeatures)}
                    >
                      {showAllFeatures ? (
                        <><FiChevronUp /> {language === 'en' ? 'Show less' : 'Mostrar menos'}</>
                      ) : (
                        <><FiChevronDown /> {language === 'en' ? 'Show more' : 'Mostrar mais'} {pacote.funcionalidades.length - 5} {language === 'en' ? 'items' : 'itens'}</>
                      )}
                    </button>
                  )}

                  <div className="pacote-card-footer">
                    <button
                      className="pacote-card-button"
                      onClick={() => handleChoosePackage(pacote)}
                    >
                      {language === 'en' ? 'Choose Package' : 'Escolher Pacote'}
                    </button>
                  </div>
                </motion.div>
              ))}
            </div>
          ) : (
            <p className="no-packages">
              {language === 'pt' ? 'Nenhum pacote disponível nesta categoria' : 'No packages available in this category.'}
            </p>
          )}
        </div>
      ))}
    </>
  );
};