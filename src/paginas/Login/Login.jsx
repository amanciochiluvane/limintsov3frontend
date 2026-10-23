import React, { useState } from 'react';
import toast, { Toaster } from 'react-hot-toast';
import Logo from "../../assets/Logo.png";
import "./Login.css";
import { useNavigate } from 'react-router-dom';
import { GoogleOAuthProvider, GoogleLogin } from '@react-oauth/google';
import { FiEye, FiEyeOff } from 'react-icons/fi';
import { useLanguage } from '../../contexts/LanguageContext';
import { useLoginEmail, useLoginGoogle, useForgotPassword } from '../../hooks/useAuth';
import LoadingComponent from '../../components/LoadingComponent/LoadingComponent';

const messages = {
  pt: {
    fillAll: 'Por favor, preencha todos os campos',
    loginSuccess: 'Login realizado com sucesso!',
    googleError: 'Falha no login com Google',
    recoverySent: 'Email de recuperação enviado com sucesso!',
    enterEmail: 'Por favor, informe o seu email',
    serverError: 'Não foi possível conectar ao servidor. Verifique a sua ligação à internet.',
    unexpectedError: 'Ocorreu um erro inesperado. Tente novamente.',
    title: 'Vamos Começar?',
    subtitle: 'Faça Login',
    emailPlaceholder: 'Email',
    passwordPlaceholder: 'Senha',
    forgotPassword: 'Esqueci-me da Senha',
    submit: 'Submeter',
    orGoogle: 'ou login via google',
    noAccount: 'Não tem conta?',
    createAccount: 'Criar Conta',
    recoverTitle: 'Recuperar Senha',
    recoverSubtitle: 'Digite o seu email para receber o link de recuperação',
    recoverPlaceholder: 'O seu email cadastrado',
    send: 'Enviar',
    cancel: 'Cancelar',
  },
  en: {
    fillAll: 'Please fill in all fields',
    loginSuccess: 'Login successful!',
    googleError: 'Google sign-in failed',
    recoverySent: 'Recovery email sent successfully!',
    enterEmail: 'Please enter your email',
    serverError: 'Could not connect to the server. Please check your internet connection.',
    unexpectedError: 'An unexpected error occurred. Please try again.',
    title: "Let's get started?",
    subtitle: 'Sign In',
    emailPlaceholder: 'Email',
    passwordPlaceholder: 'Password',
    forgotPassword: 'Forgot Password',
    submit: 'Submit',
    orGoogle: 'or sign in with google',
    noAccount: "Don't have an account?",
    createAccount: 'Create Account',
    recoverTitle: 'Recover Password',
    recoverSubtitle: 'Enter your email to receive the recovery link',
    recoverPlaceholder: 'Your registered email',
    send: 'Send',
    cancel: 'Cancel',
  },
};

export default function Login() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [showForgotPassword, setShowForgotPassword] = useState(false);
  const [forgotPasswordEmail, setForgotPasswordEmail] = useState('');

  const navigate = useNavigate();
  const { language } = useLanguage();
  const t = messages[language];

  const loginEmailMutation = useLoginEmail();
  const loginGoogleMutation = useLoginGoogle();
  const forgotPasswordMutation = useForgotPassword();

  const redirectAfterLogin = (user) => {
    if (user.isEventManager) {
      navigate('/manager-dashboard');
    } else {
      navigate('/dashboard');
    }
  };

  // Traduz o erro normalizado (vindo de authService) para uma mensagem clara:
  // - message_pt/message_en → mensagem específica do backend (credenciais inválidas,
  //   conta não aprovada, email já em uso, etc.)
  // - isNetworkError → não houve resposta do servidor (sem internet, servidor em baixo)
  // - qualquer outro caso → erro inesperado genérico
  const getErrorMessage = (err, fallback) => {
    if (err?.message_pt && language === 'pt') return err.message_pt;
    if (err?.message_en && language === 'en') return err.message_en;
    if (err?.isNetworkError) return t.serverError;
    return fallback || t.unexpectedError;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    if (!email || !password) {
      toast('⚠️ ' + t.fillAll);
      return;
    }

    toast.promise(
      loginEmailMutation.mutateAsync({ email, password }).then((data) => {
        redirectAfterLogin(data.user);
      }),
      {
        loading: language === 'en' ? 'Signing in...' : 'A entrar...',
        success: t.loginSuccess,
        error: (err) => getErrorMessage(err),
      }
    );
  };

  const handleGoogleSuccess = async (response) => {
    toast.promise(
      loginGoogleMutation.mutateAsync(response.credential).then((data) => {
        redirectAfterLogin(data.user);
      }),
      {
        loading: language === 'en' ? 'Signing in with Google...' : 'A entrar com Google...',
        success: t.loginSuccess,
        error: (err) => getErrorMessage(err, t.googleError),
      }
    );
  };

  const handleForgotPassword = async () => {
    if (!forgotPasswordEmail) {
      toast('⚠️ ' + t.enterEmail);
      return;
    }

    toast.promise(
      forgotPasswordMutation.mutateAsync(forgotPasswordEmail).then(() => {
        setShowForgotPassword(false);
        setForgotPasswordEmail('');
      }),
      {
        loading: language === 'en' ? 'Sending...' : 'A enviar...',
        success: t.recoverySent,
        error: (err) => getErrorMessage(err),
      }
    );
  };

  return (
    <GoogleOAuthProvider clientId={import.meta.env.VITE_GOOGLE_CLIENT_ID}>
      <div className="Login">
        {showForgotPassword && (
          <div className={`forgot-password-modal ${showForgotPassword ? 'show' : ''}`}>
            <div className="forgot-password-content">
              <h3>{t.recoverTitle}</h3>
              <p>{t.recoverSubtitle}</p>
              <input
                type="email"
                placeholder={t.recoverPlaceholder}
                value={forgotPasswordEmail}
                onChange={(e) => setForgotPasswordEmail(e.target.value)}
                disabled={forgotPasswordMutation.isPending}
              />
              <div className="modal-buttons">
                <button
                  onClick={handleForgotPassword}
                  disabled={forgotPasswordMutation.isPending}
                  className="submit-btn"
                >
                  {forgotPasswordMutation.isPending ? (
                    <span className="loading-spinner" />
                  ) : (
                    t.send
                  )}
                </button>
                <button
                  onClick={() => {
                    setShowForgotPassword(false);
                    setForgotPasswordEmail('');
                  }}
                  disabled={forgotPasswordMutation.isPending}
                  className="cancel-btn"
                >
                  {t.cancel}
                </button>
              </div>
            </div>
          </div>
        )}

        <section className="loginContainer">
          <section className="imageLogin" />
          <section className="allLoginContent">
            <section className="loginContent">
              <img src={Logo} alt="Logotipo Limintso" />

              <article className="loginContentTextIntro">
                <h2>{t.title}</h2>
                <p>{t.subtitle}</p>
              </article>

              <form onSubmit={handleSubmit}>
                <article>
                    <article className='formGroupEspecialOne'>
                        <p>{t.emailPlaceholder}</p>
                        <input
                        type="email"
                        value={email}
                  
                        onChange={(e) => setEmail(e.target.value)}
                        required
                    />
                    </article>

                     <article className='formGroupEspecialOne'>
                        <p>{t.passwordPlaceholder}</p>
                        <div className="password-container">
                        <input
                        type={showPassword ? 'text' : 'password'}
                       
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                        required
                        />
                        <span
                        className="password-toggle-icon"
                        onClick={() => setShowPassword(!showPassword)}
                        >
                        {showPassword ? <FiEyeOff /> : <FiEye />}
                        </span>
                    </div>
                    </article>
                 
                  
                </article>

                <a
                  id="esqueciSenha"
                  href="#"
                  onClick={(e) => {
                    e.preventDefault();
                    setShowForgotPassword(true);
                  }}
                >
                  {t.forgotPassword}
                </a>

                <button 
                  id="submeter" 
                  type="submit" 
              
                >
                  {loginEmailMutation.isPending ? (
                    <span className="loading-spinnerNew " />
                  ) : (
                    t.submit
                  )}
                </button>
              </form>

              <article className="loginGoogle">
                <div className="dividerGoogle">
                  <span>{t.orGoogle}</span>
                </div>
                <div className="LoginGoogle2321">
                  <GoogleLogin
                    onSuccess={handleGoogleSuccess}
                    onError={() => toast.error(t.googleError)}
                    text="continue_with"
                    shape="pill"
                    size="medium"
                    width="100%"
                  />
                </div>
              </article>

              <p className="criarContaText">
                {t.noAccount}{' '}
                <a
                  href="#"
                  onClick={(e) => {
                    e.preventDefault();
                    navigate('/', { state: { showToast: true } });
                  }}
                >
                  {t.createAccount}
                </a>
              </p>
            </section>
          </section>
        </section>
      </div>
    </GoogleOAuthProvider>
  );
}