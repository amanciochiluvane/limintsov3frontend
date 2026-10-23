import { useState, useEffect } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import toast, { Toaster } from 'react-hot-toast';
import Logo from '../../assets/Logo.png';
import './SignUp.css';
import { FiEye, FiEyeOff } from 'react-icons/fi';
import { TermosDeUso } from '../../components/TermosDeUso/TermosDeUso';
import { useLanguage } from '../../contexts/LanguageContext';
import { usePacotesByTipo, useSignupRequest, useVerifySignup, useResendOtp } from '../../hooks/useSignup';

const messages = {
  pt: {
    stepTitle: ['Crie a sua conta', 'Detalhes do evento', 'Verifique o seu email'],
    stepSubtitle: ['Comece inserindo o seu email', 'Insira os detalhes do evento', 'Insira o código recebido'],
    enterEmail: 'Por favor, informe o seu email',
    acceptTerms: 'Deve aceitar os Termos de Uso para continuar',
    selectEventType: 'Por favor, selecione o tipo de evento',
    selectPackage: 'Por favor, selecione um pacote',
    fillProtagonists: 'Por favor, preencha o primeiro nome de todos os protagonistas',
    enterEventDate: 'Por favor, informe a data do evento',
    fillCode: 'Por favor, preencha todos os dígitos do código',
    passwordMismatch: 'As senhas não coincidem',
    passwordLength: 'A senha deve ter pelo menos 8 caracteres',
    codeSent: (email) => `Código de verificação enviado para ${email}`,
    codeResent: (email) => `Novo código enviado para ${email}`,
    signupSuccess: 'Cadastro realizado com sucesso! A sua conta será aprovada em até 24h',
    email: 'Email',
    eventManager: 'Sou gestor de eventos',
    termsText: 'Li e concordo com os',
    termsLink: 'Termos de Uso',
    continue: 'Continuar',
    sendCode: 'Enviar Código',
    completeSignup: 'Completar Cadastro',
    sending: 'A enviar...',
    verifying: 'A verificar...',
    resendCode: 'Reenviar Código',
    resendIn: (s) => `Reenviar em ${s}s`,
    selectedPackage: 'Pacote Selecionado',
    eventDate: 'Data do Evento',
    verificationCode: 'Código de Verificação',
    password: 'Senha',
    confirmPassword: 'Confirmar Senha',
    passwordPlaceholder: 'Senha',
    confirmPasswordPlaceholder: 'Confirmar Senha',
    eventNameLabel: 'Nome do evento:',
    firstName: 'Primeiro Nome',
    lastName: 'Último Nome',
    name: 'Nome',
    hasAccount: 'Tem uma conta?',
    login: 'Fazer Login',
    digit: (n) => `Dígito ${n} do código de verificação`,
    loadingPackages: 'A carregar pacotes...',
    errorPackages: 'Erro ao carregar pacotes',

    protagonistTypes: {
      Aniversariante: 'Aniversariante',
      Graduado: 'Graduado',
      Batizado: 'Batizado',
      Crismado: 'Crismado',
      Noivo: 'Noivo',
      Noiva: 'Noiva',
      Protagonista: 'Protagonista',
    },
  },
  en: {
    stepTitle: ['Create your account', 'Event details', 'Verify your email'],
    stepSubtitle: ['Start by entering your email', 'Enter your event details', 'Enter the code you received'],
    enterEmail: 'Please enter your email',
    acceptTerms: 'You must accept the Terms of Use to continue',
    selectEventType: 'Please select the event type',
    selectPackage: 'Please select a package',
    fillProtagonists: 'Please fill in the first name of all protagonists',
    enterEventDate: 'Please enter the event date',
    fillCode: 'Please fill in all code digits',
    passwordMismatch: 'Passwords do not match',
    passwordLength: 'Password must be at least 8 characters',
    codeSent: (email) => `Verification code sent to ${email}`,
    codeResent: (email) => `New code sent to ${email}`,
    signupSuccess: 'Registration successful! Your account will be approved within 24h',
    email: 'Email',
    eventManager: 'I am an event manager',
    termsText: 'I have read and agree to the',
    termsLink: 'Terms of Use',
    continue: 'Continue',
    sendCode: 'Send Code',
    completeSignup: 'Complete Registration',
    sending: 'Sending...',
    verifying: 'Verifying...',
    resendCode: 'Resend Code',
    resendIn: (s) => `Resend in ${s}s`,
    selectedPackage: 'Selected Package',
    eventDate: 'Event Date',
    verificationCode: 'Verification Code',
    password: 'Password',
    confirmPassword: 'Confirm Password',
    passwordPlaceholder: 'Password',
    confirmPasswordPlaceholder: 'Confirm Password',
    eventNameLabel: 'Event name:',
    firstName: 'First Name',
    lastName: 'Last Name',
    name: 'Name',
    hasAccount: 'Already have an account?',
    login: 'Sign In',
    digit: (n) => `Digit ${n} of the verification code`,
    loadingPackages: 'Loading packages...',
    errorPackages: 'Error loading packages',

    protagonistTypes: {
      Aniversariante: 'Birthday Person',
      Graduado: 'Graduate',
      Batizado: 'Baptised',
      Crismado: 'Confirmed',
      Noivo: 'Groom',
      Noiva: 'Bride',
      Protagonista: 'Protagonist',
    },
  },
};

// Função para traduzir o tipo de protagonista conforme o idioma atual
const getProtagonistLabel = (tipo, t) => {
  return t.protagonistTypes[tipo] || tipo;
};

const initializeProtagonistas = (tipoEvento, pacoteNome) => {
  if (tipoEvento === 'Casamento/Lobolo' || tipoEvento === 'Noivado') {
    return [
      { tipo: 'Noivo', primeiro_nome: '', ultimo_nome: '' },
      { tipo: 'Noiva', primeiro_nome: '', ultimo_nome: '' },
    ];
  }
  if (tipoEvento === 'Aniversário/Graduação/Batismo/Crisma') {
    return [{ 
      tipo: pacoteNome === 'Graduação' ? 'Graduado' : 'Aniversariante', 
      primeiro_nome: '', 
      ultimo_nome: '' 
    }];
  }
  return [{ tipo: 'Protagonista', primeiro_nome: '', ultimo_nome: '' }];
};

const RESEND_COOLDOWN = 30;

const useResendCountdown = (initialSentAt) => {
  const [secondsLeft, setSecondsLeft] = useState(() => {
    if (!initialSentAt) return 0;
    const elapsed = Math.floor((Date.now() - initialSentAt) / 1000);
    return Math.max(0, RESEND_COOLDOWN - elapsed);
  });

  useEffect(() => {
    if (secondsLeft <= 0) return;
    const id = setInterval(() => setSecondsLeft((s) => Math.max(0, s - 1)), 1000);
    return () => clearInterval(id);
  }, [secondsLeft]);

  const restart = () => setSecondsLeft(RESEND_COOLDOWN);
  return { secondsLeft, canResend: secondsLeft === 0, restart };
};

export default function SignUp() {
  const navigate = useNavigate();
  const location = useLocation();
  const { language } = useLanguage();
  const t = messages[language];

  const [step, setStep] = useState(1);
  const [tempToken, setTempToken] = useState('');
  const [otpSentAt, setOtpSentAt] = useState(null);
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [isTermsModalOpen, setIsTermsModalOpen] = useState(false);

  const [formData, setFormData] = useState({
    email: '',
    is_event_manager: location.state?.is_event_manager || false,
    pacote_id: location.state?.pacote_id || '',
    tipo_evento: location.state?.tipo_evento || '',
    protagonistas: initializeProtagonistas(location.state?.tipo_evento, location.state?.pacoteNome),
    data_evento: '',
    verificationCode: '',
    password: '',
    confirmPassword: '',
    termsAccepted: false,
  });

  

  const {
    data: pacotes = [],
    isLoading: loadingPacotes,
    error: errorPacotes,
  } = usePacotesByTipo(formData.tipo_evento, !formData.is_event_manager);

  const signupMutation = useSignupRequest();
  const verifyMutation = useVerifySignup();
  const resendMutation = useResendOtp();

  const { secondsLeft, canResend, restart: restartCountdown } = useResendCountdown(otpSentAt);

  // Re-inicializa protagonistas quando o tipo de evento ou pacote muda
  useEffect(() => {
    if (formData.tipo_evento) {
      const pacoteNome = pacotes.find((p) => p.id === parseInt(formData.pacote_id))?.nome || '';
      setFormData((prev) => ({
        ...prev,
        protagonistas: initializeProtagonistas(formData.tipo_evento, pacoteNome),
      }));
    }
  }, [formData.tipo_evento, formData.pacote_id, pacotes]);

  const handleChange = (e) => {
    const { name, value, type, checked } = e.target;
    setFormData((prev) => ({ ...prev, [name]: type === 'checkbox' ? checked : value }));
  };

  const handleProtagonistaChange = (index, field, value) => {
    const updated = [...formData.protagonistas];
    updated[index][field] = value;

    const pacoteNome = pacotes.find((p) => p.id === parseInt(formData.pacote_id))?.nome || '';
    if (pacoteNome === 'Corporativo' && field === 'primeiro_nome') {
      updated[index].ultimo_nome = value;
    }

    setFormData((prev) => ({ ...prev, protagonistas: updated }));
  };

  const handleCodeChange = (e, index) => {
    const value = e.target.value;
    if (value && !/^[0-9]$/.test(value)) return;

    const newCode = formData.verificationCode.split('');
    newCode[index] = value;
    setFormData((prev) => ({ ...prev, verificationCode: newCode.join('') }));

    if (value && index < 5) document.getElementById(`code-input-${index + 1}`)?.focus();
    if (!value && index > 0) document.getElementById(`code-input-${index - 1}`)?.focus();
  };

  const handleEmailSubmit = async (e) => {
    e.preventDefault();
    if (!formData.email) { toast('⚠️ ' + t.enterEmail); return; }
    if (!formData.termsAccepted) { toast('⚠️ ' + t.acceptTerms); return; }

    if (!formData.is_event_manager) {
      setStep(2);
      return;
    }

    toast.promise(
      signupMutation.mutateAsync({ email: formData.email, is_event_manager: true, language }).then((data) => {
        const now = Date.now();
        setTempToken(data.tempToken);
        setOtpSentAt(now);
        restartCountdown();
        setStep(2);
      }),
      {
        loading: t.sending,
        success: t.codeSent(formData.email),
        error: (err) => language === 'pt' ? (err?.message_pt || t.sending) : (err?.message_en || t.sending),
      }
    );
  };

  const handleDetailsSubmit = async (e) => {
    e.preventDefault();
    if (!formData.tipo_evento) { toast('⚠️ ' + t.selectEventType); return; }
    if (!formData.pacote_id) { toast('⚠️ ' + t.selectPackage); return; }
    if (formData.protagonistas.some((p) => !p.primeiro_nome)) { toast('⚠️ ' + t.fillProtagonists); return; }
    if (!formData.data_evento) { toast('⚠️ ' + t.enterEventDate); return; }

    const payload = {
      email: formData.email,
      is_event_manager: false,
      pacote_id: parseInt(formData.pacote_id),
      tipo_evento: formData.tipo_evento,
      protagonistas: formData.protagonistas,
      data_evento: formData.data_evento,
      language,
    };

    toast.promise(
      signupMutation.mutateAsync(payload).then((data) => {
        const now = Date.now();
        setTempToken(data.tempToken);
        setOtpSentAt(now);
        restartCountdown();
        setStep(3);
      }),
      {
        loading: t.sending,
        success: t.codeSent(formData.email),
        error: (err) => language === 'pt' ? (err?.message_pt || t.sending) : (err?.message_en || t.sending),
      }
    );
  };

  const handleVerificationSubmit = async (e) => {
    e.preventDefault();
    if (formData.verificationCode.length !== 6) { toast('⚠️ ' + t.fillCode); return; }
    if (formData.password !== formData.confirmPassword) { toast('⚠️ ' + t.passwordMismatch); return; }
    if (formData.password.length < 8) { toast('⚠️ ' + t.passwordLength); return; }

    toast.promise(
      verifyMutation.mutateAsync({
        tempToken,
        verificationCode: formData.verificationCode,
        password: formData.password,
      }).then(() => {
        setTimeout(() => navigate('/login'), 5500);
      }),
      {
        loading: t.verifying,
        success: t.signupSuccess,
        error: (err) => language === 'pt' ? (err?.message_pt || t.verifying) : (err?.message_en || t.verifying),
      }
    );
  };

  const handleResendOtp = async () => {
    if (!canResend) return;

    const payload = formData.is_event_manager
      ? { email: formData.email, is_event_manager: true, language }
      : {
          email: formData.email,
          is_event_manager: false,
          pacote_id: parseInt(formData.pacote_id),
          tipo_evento: formData.tipo_evento,
          protagonistas: formData.protagonistas,
          data_evento: formData.data_evento,
          language,
          resend: true,
        };

    toast.promise(
      resendMutation.mutateAsync(payload).then((data) => {
        const now = Date.now();
        setTempToken(data.tempToken);
        setOtpSentAt(now);
        restartCountdown();
        setFormData((prev) => ({ ...prev, verificationCode: '' }));
      }),
      {
        loading: t.sending,
        success: t.codeResent(formData.email),
        error: (err) => language === 'pt' ? (err?.message_pt || t.sending) : (err?.message_en || t.sending),
      }
    );
  };

  const pacoteNomeAtivo = pacotes.find((p) => p.id === parseInt(formData.pacote_id))?.nome;
  const isThousandThingsPackage = pacoteNomeAtivo === 'Thousand Things';
  const isCorporativo = pacoteNomeAtivo === 'Corporativo';
  const isSubmitting = signupMutation.isPending || verifyMutation.isPending || resendMutation.isPending;
  const stepIndex = step - 1;
  const isOnOtpStep = step === 3 || (step === 2 && formData.is_event_manager);

  return (
    <div className="signup">
   
      <TermosDeUso isOpen={isTermsModalOpen} onClose={() => setIsTermsModalOpen(false)} />

      <section className="signup-container">
        <section className="imageLogin" />
        <section className="signup-content">
          <img src={Logo} alt="Logotipo Limintso" className="signup-logo" />

          <article className="signup-text">
            <h2>{t.stepTitle[stepIndex]}</h2>
            <p>{t.stepSubtitle[stepIndex]}</p>
          </article>

          {/* ==================== STEP 1 - EMAIL ==================== */}
          {step === 1 && (
            <form onSubmit={handleEmailSubmit} autoComplete="off" className="signup-form">
              <article className="formGroupEspecialOne" style={{ marginBottom: "20px" }}>
                <label htmlFor="email">{t.email}</label>
                <input
                  type="email"
                  id="email"
                  name="email"
                  value={formData.email}
                  onChange={handleChange}
                  required
                  autoComplete="off"
                />
              </article>

              <article 
                className="form-groupGestor" 
                style={{ display: location.state?.is_event_manager ? 'block' : 'none' }}
              >
                <label>
                  <input
                    type="checkbox"
                    name="is_event_manager"
                    checked={formData.is_event_manager}
                    onChange={handleChange}
                    disabled={location.state?.is_event_manager}
                  />
                  <p>{t.eventManager}</p>
                </label>
              </article>

              <article className="form-groupGestor">
                <label>
                  <input
                    type="checkbox"
                    name="termsAccepted"
                    checked={formData.termsAccepted}
                    onChange={handleChange}
                    required
                  />
                  <p>
                    {t.termsText}{' '}
                    <a 
                      className="termosdeusosignup" 
                      href="#" 
                      onClick={(e) => { e.preventDefault(); setIsTermsModalOpen(true); }}
                    >
                      {t.termsLink}
                    </a>
                  </p>
                </label>
              </article>

              <button 
                type="submit" 
                disabled={isSubmitting || !formData.termsAccepted} 
                className="submit-button"
              >
                {isSubmitting ? t.sending : t.continue}
              </button>
            </form>
          )}

          {/* ==================== STEP 2 - DETALHES DO EVENTO ==================== */}
          {step === 2 && !formData.is_event_manager && (
            <form onSubmit={handleDetailsSubmit} autoComplete="off" className="signup-form">
              <article className="form-group-selected">
                <label>{t.selectedPackage}</label>
                <div className="selected-value">{pacoteNomeAtivo || ''}</div>
              </article>

              {loadingPacotes && <p>{t.loadingPackages}</p>}
              {errorPacotes && <p className="error-message">{t.errorPackages}</p>}

              <article className="form-group">
                {formData.protagonistas.map((protagonista, index) => (
                  <div key={index} className="protagonista-group">
                    {isThousandThingsPackage ? (
                      <select
                        value={protagonista.tipo}
                        onChange={(e) => handleProtagonistaChange(index, 'tipo', e.target.value)}
                        required
                      >
                        {Object.entries(t.protagonistTypes).map(([val, label]) => (
                          <option key={val} value={val}>
                            {label}
                          </option>
                        ))}
                      </select>
                    ) : (
                      <div className="protagonista-tipo-display">
                        {isCorporativo 
                          ? t.eventNameLabel 
                          : getProtagonistLabel(protagonista.tipo, t) + " :"
                        }
                      </div>
                    )}

                    <input
                      type="text"
                      placeholder={isCorporativo ? t.name : t.firstName}
                      value={protagonista.primeiro_nome}
                      onChange={(e) => handleProtagonistaChange(index, 'primeiro_nome', e.target.value)}
                      required
                    />

                    {!isCorporativo && (
                      <input
                        type="text"
                        placeholder={t.lastName}
                        value={protagonista.ultimo_nome}
                        onChange={(e) => handleProtagonistaChange(index, 'ultimo_nome', e.target.value)}
                      />
                    )}
                  </div>
                ))}
              </article>

              <article className="form-group">
                <label htmlFor="data_evento">{t.eventDate}</label>
                <input
                  type="date"
                  id="data_evento"
                  name="data_evento"
                  value={formData.data_evento}
                  onChange={handleChange}
                  min={new Date().toISOString().split('T')[0]}
                  required
                />
              </article>

              <button type="submit" disabled={isSubmitting} className="submit-button">
                {isSubmitting ? t.sending : t.sendCode}
              </button>
            </form>
          )}

          {/* ==================== STEP 3 - OTP + SENHA ==================== */}
          {isOnOtpStep && (
            <form onSubmit={handleVerificationSubmit} autoComplete="off" className="signup-form">
              <article className="form-group">
                <label className="code-label">{t.verificationCode}</label>
                <div className="code-inputs">
                  {[0, 1, 2, 3, 4, 5].map((i) => (
                    <input
                      key={i}
                      id={`code-input-${i}`}
                      type="text"
                      maxLength="1"
                      value={formData.verificationCode[i] || ''}
                      onChange={(e) => handleCodeChange(e, i)}
                      onKeyDown={(e) => {
                        if (e.key === 'ArrowLeft' && i > 0) 
                          document.getElementById(`code-input-${i - 1}`)?.focus();
                        if (e.key === 'ArrowRight' && i < 5) 
                          document.getElementById(`code-input-${i + 1}`)?.focus();
                      }}
                      autoComplete="off"
                      inputMode="numeric"
                      pattern="[0-9]*"
                      aria-label={t.digit(i + 1)}
                    />
                  ))}
                </div>

                <div className="resend-code-container">
                  <button
                    type="button"
                    className="resend-code-button"
                    onClick={handleResendOtp}
                    disabled={!canResend || resendMutation.isPending}
                  >
                    {resendMutation.isPending
                      ? t.sending
                      : canResend
                        ? t.resendCode
                        : t.resendIn(secondsLeft)}
                  </button>
                </div>
              </article>

              <article className="formGroupEspecialOne" style={{ marginBottom: "20px" }}>
                <label htmlFor="password">{t.password}</label>
                <div className="password-container">
                  <input
                    type={showPassword ? 'text' : 'password'}
                    id="password"
                    name="password"
                    placeholder={t.passwordPlaceholder}
                    value={formData.password}
                    onChange={handleChange}
                    required
                    autoComplete="new-password"
                  />
                  <span 
                    className="password-toggle-icon" 
                    onClick={() => setShowPassword(!showPassword)}
                  >
                    {showPassword ? <FiEyeOff /> : <FiEye />}
                  </span>
                </div>
              </article>

              <article className="formGroupEspecialOne">
                <label htmlFor="confirmPassword">{t.confirmPassword}</label>
                <div className="password-container">
                  <input
                    type={showConfirmPassword ? 'text' : 'password'}
                    id="confirmPassword"
                    name="confirmPassword"
                    placeholder={t.confirmPasswordPlaceholder}
                    value={formData.confirmPassword}
                    onChange={handleChange}
                    required
                    autoComplete="new-password"
                  />
                  <span 
                    className="password-toggle-icon" 
                    onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                  >
                    {showConfirmPassword ? <FiEyeOff /> : <FiEye />}
                  </span>
                </div>
              </article>

              <button type="submit" disabled={isSubmitting} className="submit-button">
                {isSubmitting ? t.verifying : t.completeSignup}
              </button>
            </form>
          )}

          <p className="signup-link">
            {t.hasAccount} <a href="/login">{t.login}</a>
          </p>
        </section>
      </section>
    </div>
  );
}