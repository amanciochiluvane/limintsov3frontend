import { useState, useEffect } from "react";
import "./Home.css";
import AOS from "aos";
import "aos/dist/aos.css";
import { RxHamburgerMenu } from "react-icons/rx";
import { IoTrophy } from "react-icons/io5";
import { PacoteCard } from "../../components/pacoteCard/PacoteCard";
import { useLanguage } from "../../contexts/LanguageContext";
import { FaInstagram, FaFacebook, FaUser, FaWhatsapp } from "react-icons/fa";
import { GrFingerPrint } from "react-icons/gr";
import { useNavigate } from "react-router-dom";
import { TfiHandPointDown } from "react-icons/tfi";
import { useLocation } from "react-router-dom";
import { useRef } from "react";
import toast from 'react-hot-toast';


const t = {
  pt: {
    nav: {
      manager: "Sou gestor",
      pricing: "Precificação",
      login: "Login",
      create: "Criar conta",
    },
    hero: {
      badge: "NÚMERO 1 EM CONVITES DIGITAIS",
      title1: "Crie",
      title2: "Convites Digitais",
      title3: "com",
      highlight1: "Estilo",
      and: "e",
      highlight2: "Facilidade",
      subtitle:
        "Escolhe o pacote ideal para a tua ocasião e envia os convites em segundos. Casamentos, Lobolos, Noivados e muito mais... – sempre com a elegância da LIMÏNTSO",
      stats: "Convites Criados",
      statsNum: "300+",
    },
    about: {
      pre: "Somos",
      highlight: "apaixonados pela",
      rest: "beleza e elegância.",
      body: "Nossos convites são cuidadosamente criados para transformar momentos especiais em memórias inesquecíveis.",
    },
    events: {
      title1: "Nossos convites englobam",
      title2: "todo tipo de eventos",
      items: [
        { num: "#1", foto: "/aniversarios.webp", title: "Aniversários e Graduções", desc: "Celebrações únicas que marcam conquistas e momentos inesquecíveis da vida." },
        { num: "#2", foto: "/anel.webp", title: "Casamentos, Noivados & Lobolos", desc: "Detalhes sofisticados para eternizar histórias de amor e união." },
        { num: "#3", foto: "/baptismos.webp", title: "Baptismos & Crismas", desc: "Convites delicados que reflectem fé, pureza e significado espiritual." },
        { num: "#4", foto: "/corporativo.webp", title: "Eventos Corporativos", desc: "Soluções elegantes que transmitem profissionalismo e identidade à sua marca.", badge: "Novo" },
      ],
    },
    pin: {
      text: "O pin dos convites está com a",
      cta: "Explorar o pin",
    },
    pricing: {
      pre: "Descubra os nossos preços",
      title1: "Planos que se adaptam a si",
      title2: "Preços que fazem sentido",
      subtitle: "Planos que crescem consigo sem taxas ocultas, apenas as ferramentas de que precisa.",
      tab: "Casamento & Lobolo",
      includedLabel: "Incluso no Pacote:",
      plans: [
        {
          name: "Crystal", price: "7,999.00", currency: "MZN",
          cta: "Selecionar pacote Crystal",
          features: [
            "Save the Date básico (vídeo)", "Design básico", "Música de fundo",
            "Declaração dos noivos", "Localização do evento (Google Maps)", "RSVP",
            "Contagem regressiva até a data do evento", "Galeria de fotos", "Feed de Felicitações",
          ],
        },
        {
          name: "Emerald", price: "15,999.00", currency: "MZN",
          cta: "Selecionar pacote Emerald", highlighted: true,
          features: [
            "Todas funcionalidades inclusas no pacote Crystal",
            "Sessão de fotos Pré-Wedding (3)", "Save the Date personalizado (vídeo)",
            "Design personalizado", "Presente de casamento (com contas bancárias e sugestões de lojas)",
            "Lembrete automático da data do evento", "Dress code",
          ],
        },
        {
          name: "Diamond", price: "25,000.00", currency: "MZN",
          cta: "Selecionar pacote Diamond",
          features: [
            "Todas funcionalidades inclusas no pacote Crystal e Emerald",
            "Sessão de fotos Pré-Wedding (5)",
            "Save the date personalizado (Video + PDF para confirmações antecedentes ao envio do convite)",
            "Design Premium", "Vídeo Pré-Wedding incorporado ao convite (opcional)",
            "Live Streaming (opcional)", "Sugestão gastronómica",
            "Cápsula do tempo (Partilha de fotos dos convidados durante o evento)",
          ],
        },
      ],
    },
    rsvp: {
      label: "RSVP",
      text: "Seus convidados confirmam presença em tempo real directamente no convite",
      name: "Nome completo", email: "Email", yes: "✓ Sim", no: "✗ Não", confirm: "Confirmar",
    },
    about2: {
      title1: "Afinal oque existe num",
      title2: "convite feito pela",
      brand: "Limintso?",
      body: "Um convite feito pela Limintso reúne design sofisticado, personalização exclusiva e atenção a cada detalhe para criar uma experiência verdadeiramente memorável.",
      cards: [
        { icon: "🎨", title: "Design Sofisticado", desc: "Templates exclusivos criados com atenção a cada detalhe visual." },
        { icon: "✏️", title: "Personalização", desc: "Cada convite reflecte a identidade única do seu evento." },
        { icon: "📱", title: "Multi-device", desc: "Perfeito em qualquer ecrã, do telemóvel ao desktop." },
        { icon: "💌", title: "Envio Fácil", desc: "Partilhe por WhatsApp, email ou qualquer plataforma." },
      ],
    },
   faq: {
  title1: "Tem Perguntas?",
  title2: "Nós temos as respostas",
  items: [
    {
      q: "Os Web-convites são o mesmo que Convites Digitais?",
      a: "Não exactamente. O Web-convite é um website com elementos áudio-visuais dedicado a fornecer informações detalhadas sobre um evento — contém secções, música, vídeos, página inicial com visão geral, RSVP, mapa de localização, etc. Já o Convite Digital padrão é um convite electrónico com informações básicas (data, hora, local, contacto) e elementos visuais como imagens."
    },
    {
      q: "Com quanto tempo de antecedência devo entrar em contacto para ter um Web-convite?",
      a: "Recomendamos que o primeiro contacto connosco seja feito com, pelo menos, 1 mês e meio a 2 meses de antecedência em relação à data do evento. Esse prazo garante tempo adequado para o design, desenvolvimento, personalização do convite e gestão das confirmações de presença dos convidados."
    },
    {
      q: "Quanto tempo leva a criação do Web-convite?",
      a: "Para os pacotes Crystal e Emerald, o tempo de criação é de 2 semanas no mínimo. Para o pacote Diamond, por ter alguns recursos especiais, é de 3 semanas no mínimo."
    },
    {
      q: "Posso fazer alterações no convite após a aprovação final?",
      a: "Após o envio do convite, ainda será possível solicitar ajustes. No entanto, é fundamental que o cliente reveja atentamente todo o conteúdo para que as correcções necessárias sejam realizadas e o convite finalizado no mesmo dia. Importante: após a confirmação de que o convite está conforme o desejado, não serão aceites novas alterações."
    },
    {
      q: "Como posso acompanhar as confirmações de presença dos convidados?",
      a: "Poderá acompanhar as respostas dos convidados directamente através da nossa plataforma, facilitando o gerenciamento da lista de convidados em tempo real."
    },
    {
      q: "Os Web-convites têm restrição de quantidade mínima ou máxima?",
      a: "Não, não impomos restrições de quantidade de convidados."
    },
    {
      q: "Os convites têm alguma vantagem em termos de economia de custos em comparação aos convites impressos?",
      a: "Sim! Os Web-convites são geralmente mais económicos do que os convites impressos, pois eliminam os custos de impressão e entrega — resultando numa poupança significativa, especialmente para eventos com orçamento mais limitado."
    },
    {
      q: "Os convites são acessíveis através de todos os dispositivos?",
      a: "Sim, os nossos Web-convites são responsivos — optimizados para smartphones, tablets e computadores — garantindo que todos os seus convidados possam acedê-los facilmente."
    },
    {
      q: "Quais são os métodos de pagamento e as suas parcelas?",
      a: "Aceitamos M-Pesa, E-Mola e BIM. O pagamento está dividido em duas prestações: 75% no início e 25% na entrega final."
    },
  ],
},
    flow: {
      title: "Fluxo básico",
      steps: ["Crias conta", "Pagas", "E já tens o seu convite"],
    },
    cta: {
      title: "Estamos ansiosos por te receber! 😊",
      subtitle: "A maior e primeira marca em Moçambique especializada em Web Convites, unindo inovação e elegância para o seu evento.",
      btn: "Entre em Contacto",
    },
    footer: {
      rights: "© 2026 Limintso Web Convites. Todos os direitos reservados.",
      sub: "Limïntso is a service by Raízes Agência Digital, SU, Limitada",
      privacy: "Política de Privacidade",
      terms: "Termos de Uso",
    },
  },
  en: {
    nav: {
      manager: "I'm a manager", pricing: "Pricing", login: "Login", create: "Create account",
    },
    hero: {
      badge: "NUMBER 1 IN DIGITAL INVITATIONS",
      title1: "Create ",
      title2: "Digital Invitations",
      title3: "with",
      highlight1: "Style", and: "and", highlight2: "Ease",
      subtitle: "Choose the ideal package for your occasion and send invitations in seconds. Weddings, Lobolos, Engagements and more... – always with LIMÏNTSO elegance",
      stats: "Invitations Created", statsNum: "300+",
    },
    about: {
      pre: "We are", highlight: "passionate about", rest: "beauty and elegance.",
      body: "Our invitations are carefully crafted to transform special moments into unforgettable memories.",
    },
    events: {
      title1: "Our invitations cover", title2: "every type of event",
      items: [
        { num: "#1", foto: "/aniversarios.webp", title: "Birthdays & Graduations", desc: "Unique celebrations marking life's achievements and unforgettable moments." },
        { num: "#2", foto: "/anel.webp", title: "Weddings, Engagements & Lobolos", desc: "Sophisticated details to eternise love stories and union." },
        { num: "#3", foto: "/baptismos.webp", title: "Baptisms & Confirmations", desc: "Delicate invitations reflecting faith, purity and spiritual meaning." },
        { num: "#4", foto: "/corporativo.webp", title: "Corporate Events", desc: "Elegant solutions that convey professionalism and brand identity.",badge: "New" },
      ],
    },
    pin: { text: "The invitation pin is with ", cta: "Explore the pin" },
    pricing: {
      pre: "Discover our prices", title1: "Plans that adapt to you", title2: "Prices that make sense",
      subtitle: "Plans that grow with you – no hidden fees, only the tools you need.",
      tab: "Wedding & Lobolo", includedLabel: "Included in Package:",
      plans: [
        {
          name: "Crystal", price: "7,999.00", currency: "MZN", cta: "Select Crystal package",
          features: [
            "Basic Save the Date (video)", "Basic design", "Background music", "Couple's declaration",
            "Event location (Google Maps)", "RSVP", "Countdown to event date", "Photo gallery", "Congratulations feed",
          ],
        },
        {
          name: "Emerald", price: "15,999.00", currency: "MZN", cta: "Select Emerald package", highlighted: true,
          features: [
            "All features included in Crystal package", "Pre-Wedding photo session (3)",
            "Personalised Save the Date (video)", "Personalised design",
            "Wedding gift (with bank accounts and store suggestions)", "Automatic event date reminder", "Dress code",
          ],
        },
        {
          name: "Diamond", price: "25,000.00", currency: "MZN", cta: "Select Diamond package",
          features: [
            "All features included in Crystal and Emerald packages", "Pre-Wedding photo session (5)",
            "Personalised Save the Date (Video + PDF for early confirmations)", "Premium design",
            "Pre-Wedding video embedded in invitation (optional)", "Live Streaming (optional)",
            "Gastronomic suggestion", "Time capsule (Guest photo sharing during the event)",
          ],
        },
      ],
    },
    rsvp: {
      label: "RSVP", text: "Your guests confirm attendance in real time directly on the invitation",
      name: "Full name", email: "Email", yes: "✓ Yes", no: "✗ No", confirm: "Confirm",
    },
    about2: {
      title1: "So what's inside an", title2: "invitation made by", brand: "Limintso?",
      body: "An invitation made by Limintso brings together sophisticated design, exclusive personalisation and attention to every detail to create a truly memorable experience.",
      cards: [
        { icon: "🎨", title: "Sophisticated Design", desc: "Exclusive templates crafted with attention to every visual detail." },
        { icon: "✏️", title: "Personalisation", desc: "Each invitation reflects the unique identity of your event." },
        { icon: "📱", title: "Multi-device", desc: "Perfect on any screen, from mobile to desktop." },
        { icon: "💌", title: "Easy Sharing", desc: "Share via WhatsApp, email or any platform." },
      ],
    },
   faq: {
  title1: "Have Questions?",
  title2: "We have the answers",
  items: [
    {
      q: "Are Web-invitations the same as Digital Invitations?",
      a: "Not exactly. A Web-invitation is a website with audio-visual elements dedicated to providing detailed event information — it includes sections, music, videos, a homepage overview, RSVP, location map, and more. A standard Digital Invitation is an electronic invite with basic details (date, time, venue, contact) alongside visual elements like images."
    },
    {
      q: "How far in advance should I contact you to get a Web-invitation?",
      a: "We recommend getting in touch at least 1.5 to 2 months before your event date. This timeframe ensures adequate time for design, development, personalisation, and managing guest RSVPs."
    },
    {
      q: "How long does it take to create the Web-invitation?",
      a: "For Crystal and Emerald packages, the minimum creation time is 2 weeks. For the Diamond package, due to its special features, it is a minimum of 3 weeks."
    },
    {
      q: "Can I make changes to the invitation after final approval?",
      a: "After the invitation is sent, adjustments can still be requested. However, it is essential that the client carefully reviews all content beforehand so that any corrections can be made and the invitation finalised on the same day. Important: once the invitation is confirmed as approved, no further changes will be accepted."
    },
    {
      q: "How can I track guest RSVPs?",
      a: "You can monitor guest responses directly through our platform, making it easy to manage your guest list in real time."
    },
    {
      q: "Is there a minimum or maximum guest count for Web-invitations?",
      a: "No, we do not impose any quantity restrictions."
    },
    {
      q: "Do Web-invitations offer cost savings compared to printed invitations?",
      a: "Yes! Web-invitations are generally more cost-effective than printed ones, as they eliminate printing and delivery costs — resulting in significant savings, especially for events on a tighter budget."
    },
    {
      q: "Are the invitations accessible on all devices?",
      a: "Yes, our Web-invitations are fully responsive — optimised for smartphones, tablets, and computers — ensuring all your guests can access them with ease."
    },
    {
      q: "What are the payment methods and instalment options?",
      a: "We accept M-Pesa, E-Mola, and BIM. Payment is split into two instalments: 75% upfront and 25% upon final delivery."
    },
  ],
},
    flow: { title: "Basic flow", steps: ["Create account", "Pay", "Get your invitation"] },
    cta: {
      title: "We look forward to welcoming you! 😊",
      subtitle: "The largest and first brand in Mozambique specialised in Web Invitations, combining innovation and elegance for your event.",
      btn: "Contact Us",
    },
    footer: {
      rights: "© 2026 Limintso Web Convites. All rights reserved.",
      sub: "Limïntso is a service by Raízes Agência Digital, SU, Limitada",
      privacy: "Privacy Policy", terms: "Terms of Use",
    },
  },
};


function Ticker({ lang }) {
  const text = `LIMINTSO WEB ${lang == "pt" ? "CONVITES" : "INVITES"} \u00A0\u2022\u00A0 `;
  const repeated = text.repeat(16);
  return (
    <div className="tickerWrapLandingPage">
      <div className="tickerTrackLandingPage">
        <span>{repeated + repeated}</span>
      </div>
    </div>
  );
}

function PhoneMock({ name, date, emoji, url }) {
  return (
    <div className="heroPhoneMockLandingPage">
      <div className="mockInnerLandingPage" style={{ backgroundImage: `url(${url})` }}>
      </div>
    </div>
  );
}

function FaqItem({ question, answer }) {
  const [open, setOpen] = useState(false);
  return (
    <div className="faqItemLandingPage">
      <button className="faqQuestionLandingPage" onClick={() => setOpen(!open)}>
        {question}
        <span className={`faqIconLandingPage${open ? " openLandingPage" : ""}`}>+</span>
      </button>
      <div className={`faqAnswerLandingPage${open ? " openLandingPage" : ""}`}>
        <div className="faqAnswerInnerLandingPage">{answer}</div>
      </div>
    </div>
  );
}

export default function Home() {
  const { language, setLanguage } = useLanguage();
  const tr = t[language];
  const [mobileOpen, setMobileOpen] = useState(false);
  const navigate = useNavigate();
  const location = useLocation();
const toastShownRef = useRef(false);


  // ─── AOS Init ───────────────────────────────────────────────────────────────
  useEffect(() => {
    AOS.init({
      duration: 800,       // duração padrão das animações (ms)
      easing: "ease-out-cubic",
      once: true,          // anima apenas uma vez ao fazer scroll
      offset: 80,          // distância do viewport antes de disparar
      delay: 0,
    });
  }, []);

 
  useEffect(() => {
    AOS.refresh();
  }, [language]);
  // ────────────────────────────────────────────────────────────────────────────

    const handleEventManagerClick = () => {
    navigate("/criar-conta", { state: { is_event_manager: true } });
   
  };

  const toastMessages = {
  pt: {
    selectPackageFirst: "Para criar conta, selecione um pacote ou escolha a opção de gestor de eventos",
    selectPackageNav: "Por favor, selecione o pacote primeiro, para criar a conta!",
  },
  en: {
    selectPackageFirst: "To create an account, please select a package or choose the event manager option",
    selectPackageNav: "Please select a package first to create your account!",
  },
};

useEffect(() => {
    const shouldShowToast = location.state?.showToast === true;

    if (shouldShowToast && !toastShownRef.current) {
      toastShownRef.current = true;  

      toast(toastMessages[language].selectPackageFirst, {
        icon: '',
        style: {
          background: '#fff',
          color: '#000000',
          fontWeight: '500',
          fontSize: '15px',
          border: '1px solid #494949',
          borderRadius: '12px',
          padding: '14px 18px',
        },
        duration: 4000,
      });

      // Limpa o state depois de mostrar (com pequeno delay para evitar race condition)
      setTimeout(() => {
        navigate('/', { replace: true, state: {} });
        toastShownRef.current = false; // Opcional: reset se quiseres mostrar novamente noutra navegação
      }, 300);
    }
  }, [location.state?.showToast, language, navigate, toastMessages]);


const handleSignupClick = () => {
  toast(toastMessages[language].selectPackageNav, {
    icon: <TfiHandPointDown size={30}/>,
    style: {
      background: '#fff',
      color: '#000000',
      fontWeight: '500',
      fontSize: '15px',
      border: '1px solid #494949',
      borderRadius: '12px',
      padding: '14px 18px',
    },
    duration: 3000,
  });

  const categoryTabs = document.querySelector("#pricingPart");
  if (categoryTabs) {
    categoryTabs.scrollIntoView({ behavior: "smooth" });
   
  }
};

  return (
    <>

      {/* ── NAVBAR (sem AOS — sempre visível) ─────────────────────────────── */}
      <nav className="navbarLandingPage">
        <div className="navLogoLandingPage">
          <span className="navLogoTextLandingPage">
            <img src="/logo.png" alt="Limintso" />
          </span>
        </div>

        <ul className="navLinksLandingPage">
          <button onClick={handleEventManagerClick}><a href="#">{tr.nav.manager}</a></button>
          <li><a href="#pricingPart">{tr.nav.pricing}</a></li>
        </ul>

        <div className="navActionsLandingPage desktopActions">
          <button
            className="langBtnLandingPage"
            onClick={() => setLanguage(language === "pt" ? "en" : "pt")}
          >
            {language === "pt" ? "EN" : "PT"}
          </button>
          <button className="btnOutlineLandingPage" onClick={()=>navigate("/login")}>{tr.nav.login}</button>
          <button className="btnPrimaryLandingPage"onClick={handleSignupClick}>{tr.nav.create}</button>
          <div
            className="hamburgerLandingPage"
            onClick={() => setMobileOpen(!mobileOpen)}
          >
            <RxHamburgerMenu size={28} />
          </div>
        </div>
      </nav>

      {mobileOpen && (
        <div className="mobileMenuLandingPage">
          <button className="buttonHeaderLandingPage" onClick={handleEventManagerClick}>{tr.nav.manager}</button>
          <a href="#pricingPart">{tr.nav.pricing}</a>
          <div className="mobileActions">
            <button
              className="langBtnLandingPage"
              onClick={() => {
                setLanguage(language === "pt" ? "en" : "pt");
                setMobileOpen(false);
              }}
            >
              {language === "pt" ? "EN" : "PT"}
            </button>
            <button className="btnOutlineLandingPage"onClick={()=>navigate("/login")}>{tr.nav.login}</button>
            <button className="btnPrimaryLandingPage">{tr.nav.create}</button>
          </div>
        </div>
      )}


      {/* ── HERO ──────────────────────────────────────────────────────────── */}
      <section className="heroLandingPage">
        <div
          className="heroLeftLandingPage"
          data-aos="fade-right"
          data-aos-duration="900"
        >
          <span className="heroBadgeLandingPage" data-aos="fade-down" data-aos-delay="100">
            <IoTrophy /> {tr.hero.badge}
          </span>
          <h1 className="heroTitleLandingPage" data-aos="fade-up" data-aos-delay="200">
            <span>{tr.hero.title1}{" "}</span>
            <span style={{ fontWeight: "400" }}>{tr.hero.title2}{" "}</span>
            <span>{tr.hero.title3}{" "}</span>
            <span style={{ fontWeight: "900" }}>{tr.hero.highlight1}</span>{" "}
            <span>{tr.hero.and}{" "}</span>
            <span className="heroHighlightLandingPage">{tr.hero.highlight2}</span>
          </h1>
          <p className="heroSubLandingPage" data-aos="fade-up" data-aos-delay="350">
            {tr.hero.subtitle}
          </p>
          <div className="heroStatLandingPage" data-aos="zoom-in" data-aos-delay="500">
            <span className="heroStatNumLandingPage">{tr.hero.statsNum}</span>
            <span className="heroStatLabelLandingPage">{tr.hero.stats}</span>
          </div>
        </div>

        <div
          className="phoneMockupLandingLeft"
          data-aos="fade-up"
          data-aos-delay="200"
          data-aos-duration="1000"
        >
          <PhoneMock name="Kira & André" date="12.06.2026" emoji="💍" url="/phoneMockupLandingLeft.webp" />
        </div>

        <div
          className="phoneMockupLandingRight"
          data-aos="fade-up"
          data-aos-delay="400"
          data-aos-duration="1000"
        >
          <PhoneMock name="Kira & André" date="12.06.2026" emoji="💍" url="/templateRight.webp" />
        </div>
      </section>

      <Ticker lang={language} />


      {/* ── ABOUT ─────────────────────────────────────────────────────────── */}
      <section className="aboutLandingPage">
        <div
          className="aboutTextLandingPage"
          data-aos="fade-right"
          data-aos-duration="900"
        >
          <h2 className="aboutHeadingLandingPage">
            {tr.about.pre} <em>{tr.about.highlight}</em> {tr.about.rest}
          </h2>
          <p className="aboutBodyLandingPage">{tr.about.body}</p>
        </div>

        <div className="aboutGridLandingPage">
          <div
            className="aboutImgCardLandingPage"
            data-aos="fade-up"
            data-aos-delay="100"
            data-aos-duration="900"
          >
            <div className="notch"></div>
            <div className="status-bar">
              <span className="time">9:41</span>
              <div className="icons">
                <span className="signal"></span>
                <span className="wifi"></span>
                <span className="battery"><span className="level"></span></span>
              </div>
            </div>
            <iframe src="https://in.limintso.com/chanypedrowedding/#" frameBorder="0"></iframe>
          </div>

          <div
            className="aboutImgCardLandingPage"
            data-aos="fade-up"
            data-aos-delay="250"
            data-aos-duration="900"
          >
            <div className="notch"></div>
            <div className="status-bar">
              <span className="time">9:41</span>
              <div className="icons">
                <span className="signal"></span>
                <span className="wifi"></span>
                <span className="battery"><span className="level"></span></span>
              </div>
            </div>
            <iframe
              loading="lazy"
              sandbox="allow-scripts allow-same-origin allow-popups allow-forms allow-modals"
              src="https://in.limintso.com/isisevaldezwedding/"
              frameBorder="0"
            ></iframe>
          </div>
        </div>
      </section>


      {/* ── EVENTS ────────────────────────────────────────────────────────── */}
      <section className="eventsLandingPage">
        <div
          className="sectionHeaderLandingPage"
          data-aos="fade-up"
        >
          <p className="sectionPreLandingPage">{language == "pt" ? "Eventos" : "Events"}</p>
          <h2 className="sectionTitleLandingPage">
            {tr.events.title1}<br />{tr.events.title2}
          </h2>
        </div>

               <div className="eventsGridLandingPage">
          {tr.events.items.map((ev, i) => (
            <div
              className={`eventCardLandingPage eventCardLandingPage--${i + 1}`}
              key={i}
              data-aos="fade-up"
              data-aos-delay={i * 100}
              data-aos-duration="700"
            >
              <div className="eventCardNumLandingPage">{`0${i + 1}`}</div>
              {ev.badge && (
                <span className="eventBadgeLandingPage">{ev.badge}</span>
              )}
              <div className="eventCardTitleLandingPage">{ev.title}</div>
              <p className="eventCardDescLandingPage">{ev.desc}</p>
              <div className="eventCardDividerLandingPage" />
              <div className="eventCardTagLandingPage">
                <span className="eventCardTagDotLandingPage" />
                LIMINTSO
              </div>
            </div>
          ))}
        </div>
      </section>


      {/* ── PIN SECTION ───────────────────────────────────────────────────── */}
      <section className="pinSectionLandingPage">
        <div
          className="pinLeftLandingPage"
          data-aos="fade-right"
          data-aos-duration="900"
        >
          <div className="pinCardMockupLandingPage">
            <div className="notch"></div>
            <div className="status-bar">
              <span className="time">9:41</span>
              <div className="icons">
                <span className="signal"></span>
                <span className="wifi"></span>
                <span className="battery"><span className="level"></span></span>
              </div>
            </div>
            <div className="pinCardLandingPage">
              <div className="pinIconLandingPage">📍</div>
              <p className="pinTextLandingPage">{tr.pin.text} <span>Limintso.</span></p>
              <a href="#pricingPart" className="pinCtaLandingPage">{tr.pin.cta}</a>
            </div>
          </div>
        </div>

        <div
          className="pinRightLandingPage"
          data-aos="fade-left"
          data-aos-duration="900"
          data-aos-delay="150"
        >
          <div className="pinBrandLandingPage">LIMÏNTSO</div>
          <img className="pinImage" src="/pin.webp" alt="" />
        </div>
      </section>


      {/* ── PRICING ───────────────────────────────────────────────────────── */}
      <section className="pricingLandingPage" id="pricingPart">
        <div
          className="pricingHeaderLandingPage"
          data-aos="fade-up"
        >
          <p className="sectionPreLandingPage">{tr.pricing.pre}</p>
          <h2 className="sectionTitleLandingPage">
            {tr.pricing.title1}<br />
            <span className="pricingTitleItalicLandingPage">{tr.pricing.title2}</span>
          </h2>
        </div>
        <p
          className="pricingSubtitleLandingPage"
          data-aos="fade-up"
          data-aos-delay="100"
        >
          {tr.pricing.subtitle}
        </p>
        
          <PacoteCard />
       
      </section>


      {/* ── ABOUT 2 ───────────────────────────────────────────────────────── */}
      <section
        className="about2LandingPage"
        data-aos="fade-up"
        data-aos-duration="900"
      >
        <h2 className="about2TitleLandingPage">
          {tr.about2.title1}<br />
          {tr.about2.title2} <span>{tr.about2.brand}</span>
        </h2>
        <p className="about2BodyLandingPage">{tr.about2.body}</p>
      </section>


      {/* ── FEED DE FELICITAÇÕES ──────────────────────────────────────────── */}
      <section className="rsvpSectionLandingPage">
        <div
          className="rsvpLeftLandingPage"
          data-aos="fade-right"
          data-aos-duration="900"
        >
          <span className="rsvpLabelLandingPage">
            {language == "pt" ? "Feed de Felicitações" : "Congratulations Feed"}
          </span>
          <h2 className="rsvpTextLandingPage">
            {language == "pt"
              ? "Os convidados podem deixar mensagens personalizadas e votos de felicidades, criando uma experiência mais interativa"
              : "Guests can leave personalized messages and well wishes, creating a more interactive experience."}
          </h2>
        </div>

        <div
          className="rsvpRightLandingPage"
          data-aos="fade-left"
          data-aos-duration="900"
          data-aos-delay="150"
        >
          <section className="cardMockupSlidesLandingPage">
            <div className="pinCardMockupLandingPage">
              <div className="notch"></div>
              <div className="status-bar">
                <span className="time">9:41</span>
                <div className="icons">
                  <span className="signal"></span>
                  <span className="wifi"></span>
                  <span className="battery"><span className="level"></span></span>
                </div>
              </div>
              <div className="pinCardLandingPage feedLandingPageInfo"></div>
            </div>

            <div className="messages-layer-FeedLanding">
              {[
                { delay: 0,   name: language === "pt" ? "Convidado #1" : "Guest #1", msg: language === "pt" ? "Viva os noivos!" : "Cheers to the couple!" },
                { delay: 100, name: language === "pt" ? "Convidado #2" : "Guest #2", msg: language === "pt" ? "Felicidades eternas aos noivos" : "Wishing eternal happiness to the couple" },
                { delay: 200, name: language === "pt" ? "Convidado #3" : "Guest #3", msg: language === "pt" ? "Que Deus abençoe vosso lar e que não falte" : "May God bless your home and never lack anything" },
                { delay: 300, name: language === "pt" ? "Convidado #4" : "Guest #4", msg: language === "pt" ? "Parabéns Manos! Fico muitíssimo feliz" : "Congratulations! I'm very happy for you" },
              ].map((card, i) => (
                <div
                  key={i}
                  className={`cardFeedLanding cardFeedLanding-${i + 1} cardFeedLanding-float`}
                  data-aos="zoom-in"
                  data-aos-delay={400 + card.delay}
                  data-aos-duration="600"
                >
                  <div className={`avatarFeedLanding avatarFeedLanding-${i + 1}`}><FaUser /></div>
                  <div className="cardFeedLanding-text">
                    <div className="cardFeedLanding-name">{card.name}</div>
                    <div className="cardFeedLanding-msg">{card.msg}</div>
                  </div>
                </div>
              ))}
            </div>
          </section>
        </div>
      </section>


      {/* ── RSVP ──────────────────────────────────────────────────────────── */}
      <section className="rsvpSectionLandingPage">
        <div
          className="rsvpLeftLandingPage trueRsvpRightLandingPage"
          data-aos="fade-right"
          data-aos-duration="900"
        >
          <span className="rsvpLabelLandingPage">{tr.rsvp.label}</span>
          <h2 className="rsvpTextLandingPage">{tr.rsvp.text}</h2>
        </div>

        <div
          className="rsvpRightLandingPage"
          data-aos="fade-left"
          data-aos-duration="900"
          data-aos-delay="150"
        >
          <section className="cardMockupSlidesLandingPage">
            <div className="pinCardMockupLandingPage">
              <div className="notch"></div>
              <div className="status-bar">
                <span className="time">9:41</span>
                <div className="icons">
                  <span className="signal"></span>
                  <span className="wifi"></span>
                  <span className="battery"><span className="level"></span></span>
                </div>
              </div>
              <div className="pinCardLandingPage">
                <div className="rsvpMockLandingPage">
                  <div className="rsvpMockTitleLandingPage">RSVP</div>
                  <div className="rsvpInputMockLandingPage">{tr.rsvp.name}</div>
                  <div className="rsvpInputMockLandingPage">{tr.rsvp.email}</div>
                  <div className="rsvpRadioRowLandingPage">
                    <div className="rsvpRadioMockLandingPage">{tr.rsvp.yes}</div>
                    <div className="rsvpRadioMockLandingPage">{tr.rsvp.no}</div>
                  </div>
                  <div className="rsvpBtnMockLandingPage">{tr.rsvp.confirm}</div>
                </div>
              </div>
            </div>
          </section>
        </div>
      </section>


      {/* ── WHATSAPP ──────────────────────────────────────────────────────── */}
      <section className="rsvpSectionLandingPage">
        <div
          className="rsvpLeftLandingPage"
          data-aos="fade-right"
          data-aos-duration="900"
        >
          <span className="rsvpLabelLandingPage waLabelLandingPage">
            {language === "pt" ? "Envio por WhatsApp" : "WhatsApp Delivery"}
          </span>
          <h2 className="rsvpTextLandingPage">
            {language === "pt"
              ? "Os convites chegam diretamente no WhatsApp dos seus convidados — sem e-mail, sem complicação."
              : "Invitations are delivered straight to your guests' WhatsApp — no email, no hassle."}
          </h2>
        </div>

        <div
          className="rsvpRightLandingPage"
          data-aos="fade-left"
          data-aos-duration="900"
          data-aos-delay="150"
        >
          <section className="cardMockupSlidesLandingPage">
            <div className="pinCardMockupLandingPage">
              <div className="notch"></div>
              <div className="status-bar">
                <span className="time">9:41</span>
                <div className="icons">
                  <span className="signal"></span>
                  <span className="wifi"></span>
                  <span className="battery"><span className="level"></span></span>
                </div>
              </div>
              <div className="pinCardLandingPage whatsappMockup">
                <div className="headerWhatsappMockup">
                  <FaWhatsapp />
                  <h2>Whatsapp</h2>
                </div>
                <div className="notificationWhatsappMockup">
                  <img src="/limintso.png" alt="Limintso" />
                  <div>
                    <h3>Limintso Web Convites</h3>
                    <p>{language == "pt" ? "Nova Mensagem!" : "New Message!"}</p>
                  </div>
                </div>
                <div className="finger-wrapper">
                  <GrFingerPrint className="fingerPrintWhatsapp" />
                  <div className="scan-line"></div>
                </div>
              </div>
            </div>
          </section>
        </div>
      </section>


      {/* ── FAQ ───────────────────────────────────────────────────────────── */}
      <section className="faqLandingPage">
        <div
          className="sectionHeaderLandingPage"
          data-aos="fade-up"
        >
          <h2 className="sectionTitleLandingPage">
            {tr.faq.title1}<br />
            <span className="faqTitleItalicLandingPage">{tr.faq.title2}</span>
          </h2>
        </div>
        <div className="faqGridLandingPage">
          {tr.faq.items.map((item, i) => (
            <div
              key={i}
              data-aos="fade-up"
              data-aos-delay={i * 80}
              data-aos-duration="700"
            >
              <FaqItem question={item.q} answer={item.a} />
            </div>
          ))}
        </div>
      </section>


      {/* ── FLOW ──────────────────────────────────────────────────────────── */}
      <section className="flowLandingPage">
        <h2
          className="flowTitleLandingPage"
          data-aos="fade-up"
        >
          {tr.flow.title}
        </h2>
        <div className="flowStepsLandingPage">
          {tr.flow.steps.map((step, i) => (
            <div
              className="flowStepLandingPage"
              key={i}
              data-aos="zoom-in"
              data-aos-delay={i * 150}
              data-aos-duration="700"
            >
              <div className="flowStepNumLandingPage">{i + 1}</div>
              <div className="flowStepTextLandingPage">{step}</div>
            </div>
          ))}
        </div>
      </section>


      {/* ── CTA ───────────────────────────────────────────────────────────── */}
      <section
        className="ctaSectionLandingPage"
        data-aos="fade-up"
        data-aos-duration="1000"
      >
        <h2 className="ctaTitleLandingPage" data-aos="zoom-in" data-aos-delay="100">
          {tr.cta.title}
        </h2>
        <p className="ctaSubLandingPage" data-aos="fade-up" data-aos-delay="200">
          {tr.cta.subtitle}
        </p>
        <div
          className="ctaContactLandingPage"
          data-aos="fade-up"
          data-aos-delay="300"
        >
          <span className="ctaContactItemLandingPage">
            <a href="mailto:info@limintso.com">info@limintso.com</a>
          </span>
          <span className="ctaContactItemLandingPage">
            <a href="tel:+258852932223">+258 85 293 2223</a>
          </span>
          <span className="ctaContactItemLandingPage ctaContactAddressLandingPage">
            Avenida Ahmed Sekou Touré, n. 3638, Maputo, Mozambique
          </span>
        </div>
        <a
          className="ctaBtnLandingPage"
          href="https://wa.me/+258852932223?text=Olá, estou interessado em obter mais detalhes sobre pagamentos e serviços. Pode ajudar?"
          target="_blank"
          rel="noopener noreferrer"
          data-aos="zoom-in"
          data-aos-delay="400"
        >
          {tr.cta.btn}
        </a>
      </section>


      {/* ── FOOTER ────────────────────────────────────────────────────────── */}
      <footer className="footerLandingPage" data-aos="fade-up" data-aos-duration="800">
        <div className="footerLogoLandingPage"><img src="/logo.png" alt="" /></div>
        <div className="socialRowLandingPage">
          <a href="https://web.facebook.com/limintsowebconvites/" className="socialBtnLandingPage"><FaFacebook /></a>
          <a href="https://www.instagram.com/limintso/" className="socialBtnLandingPage"><FaInstagram /></a>
          <a href="https://wa.me/+258852932223?text=Olá, estou interessado em obter mais detalhes sobre pagamentos e serviços. Pode ajudar?" className="socialBtnLandingPage"><FaWhatsapp /></a>
        </div>
        <p className="footerSubLandingPage">{tr.footer.sub}</p>
        <ul className="footerLinksLandingPage">
          <li><a href="/privacy-policy">{tr.footer.privacy}</a></li>
          <li><a href="/terms-of-service">{tr.footer.terms}</a></li>
        </ul>
        <p className="footerCopyrightLandingPage">{tr.footer.rights}</p>
      </footer>
    </>
  );
}