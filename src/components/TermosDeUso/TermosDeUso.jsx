import { useState } from 'react';
import './TermosDeUso.css'; 

export const TermosDeUso = ({ isOpen, onClose }) => {
  if (!isOpen) return null;

  return (
    <div className="modal-overlay-termosdeuso">
      <div className="modal-content-termosdeuso">
        <h2>Termos de Uso </h2>
        <div className="modal-body-termosdeuso">
          <h3>1. Identificação da Empresa</h3>
          <p>
            A plataforma Limïntso Dashboard é operada pela Raízes Agência Digital Limitada, sociedade de direito moçambicano, inscrita no NUIT 401332014, com sede em Maputo, Moçambique, doravante designada apenas por “Raízes Agência Digital”.
          </p>

          <h3>2. Objeto</h3>
          <p>
            Os presentes Termos regulam o acesso e utilização da plataforma Limïntso Dashboard, destinada à gestão de convidados, envio de convites digitais, acompanhamento de RSVP, relatórios, e criação de convites interativos.
          </p>

          <h3>3. Público-Alvo</h3>
          <p>
            O acesso ao Dashboard é exclusivo a:
            <ul>
              <li>Clientes que tenham contratado convites digitais através da Limïntso;</li>
              <li>Assessores e organizadores de eventos autorizados pelos clientes.</li>
            </ul>
          </p>

          <h3>4. Direitos e Deveres dos Usuários</h3>
          <p>
            O usuário compromete-se a:
            <ul>
              <li>Utilizar a plataforma apenas para fins legítimos, relacionados ao evento contratado;</li>
              <li>Garantir a veracidade dos dados inseridos;</li>
              <li>Manter a confidencialidade de seu login e senha;</li>
              <li>Não partilhar credenciais de acesso com terceiros não autorizados;</li>
              <li>Não tentar manipular, invadir ou comprometer a segurança da plataforma.</li>
            </ul>
            O usuário declara estar ciente e autoriza que a Raízes Agência Digital, através da Limïntso, possa enviar comunicações eletrónicas relacionadas ao evento (incluindo convites, lembretes, confirmações de presença e notificações diversas) por e-mail, SMS ou aplicativos de mensagens como WhatsApp aos contactos inseridos na plataforma. O cliente é responsável por garantir que possui autorização dos seus convidados para fornecer tais contactos.
          </p>

          <h3>5. Responsabilidades da Raízes Agência Digital</h3>
          <p>
            A Raízes Agência Digital compromete-se a:
            <ul>
              <li>Fornecer acesso estável e seguro à plataforma, salvo casos de manutenção, atualizações ou problemas técnicos de terceiros;</li>
              <li>Proteger os dados dos usuários através de medidas técnicas e organizacionais adequadas;</li>
              <li>Não utilizar os dados para fins alheios aos serviços contratados, salvo autorização expressa.</li>
            </ul>
            <strong>Limitações de responsabilidade:</strong>
            <ul>
              <li>A Raízes Agência Digital não se responsabiliza por erros de informação fornecida pelos usuários;</li>
              <li>A Raízes Agência Digital não garante funcionamento ininterrupto em casos de força maior (falhas de internet, servidores externos, ataques cibernéticos, etc.);</li>
              <li>O usuário é responsável pela confidencialidade das credenciais de acesso.</li>
            </ul>
          </p>

          <h3>6. Pagamentos</h3>
          <p>
            O uso do Dashboard está incluído nos pacotes pagos de convites digitais oferecidos pela Limïntso. O acesso é válido enquanto o contrato estiver ativo.
          </p>

          <h3>7. Encerramento de Conta</h3>
          <p>
            O acesso poderá ser suspenso ou encerrado em casos de:
            <ul>
              <li>Inadimplência no pagamento do pacote contratado;</li>
              <li>Violação grave ou reiterada destes Termos;</li>
              <li>Pedido expresso do cliente titular do evento;</li>
              <li>Encerramento do contrato de prestação de serviços.</li>
            </ul>
          </p>

          <h3>8. Legislação Aplicável</h3>
          <p>
            Os presentes Termos são regidos pela legislação da República de Moçambique.
          </p>
        </div>
        <button className="modal-close-button-termosdeuso" onClick={onClose}>
          Fechar
        </button>
      </div>
    </div>
  );
};
;

export const PoliticaDePrivacidade = ({ isOpen, onClose }) => {
  if (!isOpen) return null;

  return (
    <div className="modal-overlay-termosdeuso">
      <div className="modal-content-termosdeuso">
        <h2>Política de Privacidade</h2>
        <div className="modal-body-termosdeuso">
          <h3>1. Dados Coletados</h3>
          <p>
            A plataforma poderá coletar e armazenar:
            <ul>
              <li>Dados pessoais: nome, e-mail, telefone, fotos;</li>
              <li>Dados do evento: datas, local, lista de convidados, lista de presentes;</li>
              <li>Informações financeiras: contas bancárias e carteiras móveis disponibilizadas para presentes de casamento;</li>
              <li>Mensagens e declarações inseridas pelos celebrantes.</li>
            </ul>
          </p>

          <h3>2. Formas de Coleta</h3>
          <p>
            Os dados são coletados através de:
            <ul>
              <li>Inserção manual pelos usuários;</li>
              <li>Importação via Excel/CSV;</li>
              <li>Formulários online;</li>
              <li>Cookies e tecnologias de análise de uso.</li>
            </ul>
          </p>

          <h3>3. Finalidades</h3>
          <p>
            Os dados serão utilizados para:
            <ul>
              <li>Criação e gestão de convites digitais;</li>
              <li>Envio de convites e notificações aos convidados;</li>
              <li>Análises e relatórios de RSVP;</li>
              <li>Melhoria dos serviços e experiência do usuário;</li>
              <li>Comunicação de marketing e ofertas relacionadas (mediante consentimento).</li>
            </ul>
            Além das finalidades já descritas, os dados poderão ser utilizados para o envio de comunicações eletrónicas via e-mail, SMS e aplicativos de mensagens (incluindo WhatsApp), tanto para:
            <ul>
              <li>Entrega dos convites digitais;</li>
              <li>Envio de lembretes e confirmações de presença;</li>
              <li>Informações relacionadas ao evento;</li>
              <li>Mensagens promocionais relacionadas à Limïntso (mediante consentimento do cliente).</li>
            </ul>
          </p>

          <h3>4. Compartilhamento de Dados</h3>
          <p>
            A Raízes Agência Digital poderá compartilhar dados apenas com:
            <ul>
              <li>Fornecedores de infraestrutura tecnológica (ex.: servidores VPS, Cloudflare, provedores de e-mail , SMS e WhatsApp);</li>
              <li>Processadores de pagamento autorizados, em caso de integração de presentes via carteira móvel ou banco;</li>
              <li>Autoridades públicas, quando exigido por lei.</li>
            </ul>
            Para possibilitar o envio de e-mails, SMS e mensagens instantâneas, a Raízes Agência Digital poderá integrar a plataforma com serviços de terceiros especializados em comunicação eletrónica (como Brevo, provedores de SMS e APIs de WhatsApp). Nestes casos, apenas os dados mínimos necessários serão compartilhados com tais fornecedores. Não haverá venda de dados pessoais a terceiros.
          </p>

          <h3>5. Proteção e Segurança</h3>
          <p>
            A Raízes Agência Digital adota medidas técnicas e administrativas para proteção dos dados, incluindo:
            <ul>
              <li>Hospedagem em servidores VPS próprios;</li>
              <li>Proteção via Cloudflare contra ataques;</li>
              <li>Certificados SSL/TLS;</li>
              <li>Backups regulares;</li>
              <li>Monitoramento e restrição de acesso interno.</li>
            </ul>
          </p>

          <h3>6. Direitos dos Usuários</h3>
          <p>
            O usuário poderá solicitar a qualquer momento:
            <ul>
              <li>Correção de dados incompletos ou incorretos;</li>
              <li>Exclusão definitiva de seus dados pessoais;</li>
              <li>Cópia ou portabilidade de seus dados;</li>
              <li>Revogação do consentimento para marketing (Após aprovação do pedido pela Limintso).</li>
            </ul>
          </p>

          <h3>7. Contato</h3>
          <p>
            Para exercer seus direitos de privacidade, o usuário deverá entrar em contato com a Raízes Agência Digital:
            <ul>
              <li><strong>Email:</strong> info@raizesmz.com</li>
              <li><strong>Telefone:</strong> +258 85 293 2223</li>
            </ul>
          </p>
        </div>
        <button className="modal-close-button-termosdeuso" onClick={onClose}>
          Fechar
        </button>
      </div>
    </div>
  );
};