import { useState } from 'react';
import './InviteShowcase.css';

const INVITES = [
  {
    name: 'Pacote Emerald',
    price: '15.999',
    url: 'https://in.limintso.com/chanypedrowedding/',
  },
  {
    name: 'Pacote Diamond',
    price: '25.000',
    url: 'https://in.limintso.com/isisevaldezwedding/',
  },
  {
    name: 'Pacote Crystal',
    price: '7.999',
    url: 'https://in.limintso.com/me-wedding/',
  },
];

export default function InviteShowcase() {
  const [currentIndex, setCurrentIndex] = useState(0);

  const handlePrev = () => {
    setCurrentIndex((prev) => (prev === 0 ? INVITES.length - 1 : prev - 1));
  };

  const handleNext = () => {
    setCurrentIndex((prev) => (prev === INVITES.length - 1 ? 0 : prev + 1));
  };

  return (
    <section className="invite-showcase">
      <div className="showcase-container">
        <h2 className='section-title5'>Nossos Convites em Ação</h2>
        <p className='section-paragraph5'>Veja como nossos pacotes transformam seus eventos em momentos inesquecíveis</p>

        {/* Desktop: Grid Layout */}
        <div className="showcase-grid">
          {INVITES.map((invite) => (
            <div key={invite.name} className="showcase-item">
              <div className="mockup-phone">
                <div className="mockup-screen">
                  <iframe
                    src={invite.url}
                    title={invite.name}
                    className="invite-iframe"
                    sandbox="allow-same-origin allow-scripts"
                  />
                </div>
              </div>
              <h3>{invite.name}</h3>
              <p>Por apenas {invite.price}</p>
            </div>
          ))}
        </div>

        {/* Mobile: Carousel */}
        <div className="showcase-carousel">
          <div className="carousel-inner">
            <div className="mockup-phone">
              <div className="mockup-screen">
                <iframe
                  src={INVITES[currentIndex].url}
                  title={INVITES[currentIndex].name}
                  className="invite-iframe"
                  sandbox="allow-same-origin allow-scripts"
                />
              </div>
            </div>
          </div>
          <div className="carousel-controls">
            <button onClick={handlePrev} className="carousel-button">←</button>
            <div className="carousel-info">
              <h3>{INVITES[currentIndex].name}</h3>
              <p>A partir de {INVITES[currentIndex].price}</p>
            </div>
            <button onClick={handleNext} className="carousel-button">→</button>
          </div>
          <div className="carousel-dots">
            {INVITES.map((_, index) => (
              <span
                key={index}
                className={`dot ${currentIndex === index ? 'active' : ''}`}
              />
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}