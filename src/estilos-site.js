// CSS das páginas do site (tudo menos o convite público), por esta ordem. As páginas foram escritas
// a contar com os estilos umas das outras: carregar cada uma só com o seu CSS mudava-lhes o aspeto.
// O código divide-se por página; o CSS fica junto. Páginas novas devem trazer o seu próprio CSS isolado.
import './paginas/Login/Login.css';
import './components/LoadingComponent/LoadingComponent.css';
import './paginas/SignUp/SignUp.css';
import './components/TermosDeUso/TermosDeUso.css';
import './estilos-partilhados.css';
import 'react-toastify/dist/ReactToastify.css';
import './components/EnviosEmailAviso/EnviosEmailAviso.css';
import './paginas/Home/Home.css';
import 'aos/dist/aos.css';
import './components/pacoteCard/PacoteCard.css';
import './components/Sidebar/Sidebar.css';
import './components/DadosCasamento/DadosCasamento.css';
import './components/DadosCasamento/EditorSiteBuilder.css';
import './components/DadosCasamento/TutorialChecklist.css';
import './components/DadosCasamento/styleForms.css';
import 'leaflet/dist/leaflet.css';
import './components/FotoUpload/FotoUpload.css';
import './components/DeviceMockup/DeviceMockup.css';
import './components/Content/Content.css';
import './components/DadosNoivos/DadosNoivos.css';
import './components/Convidados/Convidados.css';
import './components/Convidados/suspensos.css';
import './components/DadosCasamento/FormConvidados.css';
import './components/Convidados/GenerateGuestPDFs.css';
import 'cropperjs/dist/cropper.css';
import './components/Convidados/TableSeatingMap.css';
import './components/Convidados/GuestRestrictions.css';
import './components/DetalhesCasamento/DetalhesCasamento.css';
import './components/RSVP/ExportButtons.css';
import './components/RSVP/SimpleTableSeatingMap.css';
import './components/RSVP/RSVP.css';
import './components/Header/Header.css';
import './paginas/ManagerDashboard/ManagerDashboard.css';
import './convite/painel/painel.css';
import './paginas/NewDashboard/Componentes/NewMockupInvite.css';
import 'react-datepicker/dist/react-datepicker.css';
import './paginas/NewDashboard/Componentes/NewInfoEvent.css';
import './sections/sectionDadosBasicos/SectionDadosBasicos.css';
import './sections/SectionMusica/SectionMusica.css';
import './sections/sectionProgramas/SectionProgramas.css';
import './paginas/NewDashboard/NewDashboard.css';
import './paginas/ConvidadosNew/ConvidadosNew.css';
import './paginas/ConvidadosNew/componentes/GenerateGuestPDFsNew.css';
import './paginas/ConvidadosNew/componentes/GuestTable.css';
import './paginas/ConvidadosNew/componentes/MensagensRecebidas.css';
import './paginas/Mesas/EventFloorPlan.css';
import './paginas/Mesas/EventFloorPlanAditions.css';
import './paginas/Templates/Crystal/Crystal-V1/crystalv14.css';
import './components/PlayMusica/PlayMusica.css';
import './paginas/Templates/Componentes/ConfirmacaoConvinte/ConfirmacaoConvite.css';
import './paginas/Templates/Componentes/CountdownBonito/CountdownBonito.css';
import './paginas/Templates/Componentes/LimintsoQRBlock/LimintsoQRBlock.css';
import './paginas/Templates/Crystal/Crystal-V2/CrystalV2.css';
import './paginas/Templates/Crystal/Crystal-V3/CrystalV3.css';
import './paginas/Templates/Crystal/Crystal-V4/CrystalV4.css';

// Tipos de letra das páginas. Não vão no CSS com @import: aí seguravam a página inteira até o Google
// responder (e, se não respondesse, ela não abria).
const LETRAS = [
  'https://fonts.googleapis.com/css2?family=Alata&display=swap',
  'https://fonts.googleapis.com/css2?family=Alata&family=Josefin+Slab:ital,wght@0,400;0,600;1,400&family=Playfair+Display:wght@300;400;500&display=swap',
  'https://fonts.googleapis.com/css2?family=Bebas+Neue&display=swap',
  'https://fonts.googleapis.com/css2?family=Cinzel:wght@400..900&display=swap',
  'https://fonts.googleapis.com/css2?family=Cormorant+Garamond:ital,wght@0,400;0,500;0,600;0,700;1,400;1,600&family=DM+Sans:ital,opsz,wght@0,9..40,300;0,9..40,400;0,9..40,500;0,9..40,600;0,9..40,700;1,9..40,400&display=swap',
  'https://fonts.googleapis.com/css2?family=EB+Garamond:ital,wght@0,400..800;1,400..800&display=swap',
  'https://fonts.googleapis.com/css2?family=Fraunces:ital,opsz,wght@0,9..144,100..900;1,9..144,100..900&display=swap',
  'https://fonts.googleapis.com/css2?family=Great+Vibes&display=swap',
  'https://fonts.googleapis.com/css2?family=Josefin+Sans:wght@300;400;500;600;700&display=swap',
  'https://fonts.googleapis.com/css2?family=Julius+Sans+One&display=swap',
  'https://fonts.googleapis.com/css2?family=Montserrat:wght@300;400;500;600;700&display=swap',
  'https://fonts.googleapis.com/css2?family=Parisienne&display=swap',
  'https://fonts.googleapis.com/css2?family=Philosopher:ital,wght@0,400;0,700;1,400;1,700&display=swap',
  'https://fonts.googleapis.com/css2?family=Pinyon+Script&display=swap',
  'https://fonts.googleapis.com/css2?family=Poiret+One&display=swap',
  'https://fonts.googleapis.com/css2?family=Satisfy&display=swap',
];
for (const href of LETRAS) {
  const link = document.createElement('link');
  link.rel = 'stylesheet';
  link.href = href;
  document.head.prepend(link);
}
