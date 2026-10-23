import { useState } from 'react';
import { FaChevronDown, FaChevronUp, FaQuestionCircle } from 'react-icons/fa';

// Adicione este componente antes do Footer na sua página Home
const FAQSection = () => {
  const [activeIndex, setActiveIndex] = useState(null);

  const toggleFAQ = (index) => {
    setActiveIndex(activeIndex === index ? null : index);
  };

  const faqData = [
    {
      question: "Os Web-convites são o mesmo que Convites Digitais?",
      answer: "O Web-convite é um website que contém elementos áudio-visuais. É dedicado a fornecer informações detalhadas sobre um evento. Contém secções, música e vídeos, página inicial com uma visão geral do evento, RSVP (confirmação de presença), mapa de localização, etc. Por outro lado, o Convite Digital padrão é um convite eletrônico que geralmente inclui informações básicas sobre um evento, como data, hora, local e detalhes de contacto, juntamente com elementos visuais como imagens."
    },
    {
      question: "Com quanto tempo de antecedência devo entrar em contacto para ter um Web-convite?",
      answer: "Recomendamos que o primeiro contacto connosco seja feito com, pelo menos, 1 mês e meio a 2 meses de antecedência em relação à data do casamento. Esse prazo garante tempo adequado para o design, desenvolvimento, personalização do convite e gestão da confirmação de presença por parte dos convidados."
    },
    {
      question: "Quanto tempo leva a criação do Web-convite?",
      answer: "Para os pacotes Crystal e Emerald, o tempo de criação é de 2 semanas no mínimo. Para o pacote Diamond, por ter alguns recursos especiais, é de 3 semanas no mínimo."
    },
    {
      question: "Posso fazer alterações no convite após a aprovação final?",
      answer: "Após o envio do convite, ainda será possível solicitar ajustes. No entanto, é fundamental que o cliente revise atentamente todo o conteúdo — do início ao fim — para que as correções necessárias sejam realizadas e o convite finalizado no mesmo dia. Importante: Após a confirmação de que o convite está conforme o desejado, não serão aceitas novas alterações."
    },
    {
      question: "Como posso acompanhar as confirmações de presença dos convidados?",
      answer: "Você poderá acompanhar as respostas dos convidados através de e-mail e Google Docs, facilitando o gerenciamento da lista de convidados."
    },
    {
      question: "Os Web-convites tem restrição de quantidade mínima ou máxima?",
      answer: "Não, não impomos restrições de quantidade."
    },
    {
      question: "Os convites têm alguma vantagem em termos de economia de custos em comparação aos convites impressos?",
      answer: "Sim, os Web-convites são geralmente mais econômicos do que os convites impressos, pois eliminam os custos de impressão e entrega. Isso pode resultar em economia significativa para você, especialmente se estiver organizando um casamento com um orçamento limitado."
    },
    {
      question: "Os convites são acessíveis através de todos dispositivos?",
      answer: "Sim, nossos Web-convites são responsivos – optimizados para visualização em uma variedade de dispositivos, incluindo smartphones, tablets e computadores, garantindo que todos seus convidados possam acessá-los facilmente."
    },
    {
      question: "Quais são os métodos de pagamento e as suas parcelas?",
      answer: "Aceitamos várias formas de pagamento: M-pesa, E-mola, BIM. As parcelas de pagamento estão divididas em duas prestações de 75% e 25%."
    }
  ];

  return (
    <section className="faq-section" style={{ padding: '60px 20px', backgroundColor: '#f9f9f9' }}>
      <div className="container">
        <div className="faq-header">
          <h2 className="section-title5">Perguntas Frequentes</h2>
          <p className="section-paragraph5">
            Encontre informações úteis e detalhadas que o orientarão em cada
            etapa do processo. Se você estiver procurando por soluções rápidas e
            directas, você está no lugar certo
          </p>
        </div>

        <div className="faq-content">
          <div className="faq-visual">
            <div className="faq-icon-main">
              <FaQuestionCircle />
            </div>
            <div className="faq-graphic">
              <div className="graphic-circle graphic-circle-1"></div>
              <div className="graphic-circle graphic-circle-2"></div>
              <div className="graphic-circle graphic-circle-3"></div>
            </div>
          </div>

          <div className="faq-items">
            {faqData.map((item, index) => (
              <div 
                key={index} 
                className={`faq-item ${activeIndex === index ? 'active' : ''}`}
              >
                <div 
                  className="faq-question" 
                  onClick={() => toggleFAQ(index)}
                >
                  <h3>{item.question}</h3>
                  <span className="faq-toggle">
                    {activeIndex === index ? <FaChevronUp /> : <FaChevronDown />}
                  </span>
                </div>
                <div className="faq-answer">
                  <p>{item.answer}</p>
                </div>
              </div>
            ))}
          </div>
        </div>

       
      </div>
    </section>
  );
};

export default FAQSection;