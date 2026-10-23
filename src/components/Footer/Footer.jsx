import { useState } from 'react';
import { FaInstagram, FaFacebookF, FaEnvelope, FaPhoneAlt, FaMapMarkerAlt, FaWhatsapp } from 'react-icons/fa';
import { TermosDeUso,PoliticaDePrivacidade } from '../../components/TermosDeUso/TermosDeUso';
import './Footer.css';

export const Footer = () => {
  const [isTermsModalOpen, setIsTermsModalOpen] = useState(false);
  const [isPrivacyModalOpen, setIsPrivacyModalOpen] = useState(false);

  return (
    <footer className="footer">
      <TermosDeUso isOpen={isTermsModalOpen} onClose={() => setIsTermsModalOpen(false)} />
      <PoliticaDePrivacidade isOpen={isPrivacyModalOpen} onClose={() => setIsPrivacyModalOpen(false)} />
      <div className="footer-container">
        <div className="footer-brand">
          <img src="/logo.png" alt="Convites Digitais" className="footer-logo" />
          <p className="footer-tagline">A maior e primeira marca em Moçambique especializada em Web-Convites, unindo inovação e elegância para o seu evento.</p>
          <div className="footer-social">
            <a href="https://www.instagram.com/limintso/" aria-label="Instagram" target='_blank'><FaInstagram /></a>
            <a href="https://www.facebook.com/limintsowebconvites/" aria-label="Facebook" target='_blank'><FaFacebookF /></a>
            <a 
              href="https://wa.me/+258852932223?text=Ol%C3%A1%2C%20gostaria%20de%20mais%20informa%C3%A7%C3%B5es%20sobre%20os%20convites%20digitais" 
              aria-label="WhatsApp"
              target='_blank'
            >
              <FaWhatsapp />
            </a>
          </div>
        </div>
        
        <div className="footer-contact">
          <h3 className="footer-title">Entre em Contacto</h3>
          <ul className="footer-list">
            <li className="footer-item">
              <FaEnvelope />
              <span>info@limintso.com</span>
            </li>
            <li className="footer-item">
              <FaPhoneAlt />
              <span>+258 85 293 2223</span>
            </li>
            <li className="footer-item">
              <FaMapMarkerAlt />
              <span>Avenida Ahmed Sekou Touré, n.º 3638, Maputo, Mozambique</span>
            </li>
          </ul>
        </div>
      </div>
      
      <div className="footer-bottom">
        <p>&copy; {new Date().getFullYear()} Limintso Web-Convites. Todos os direitos reservados.</p>
        <p>Limïntso is a service by Raízes Agência Digital, SU, Limitada</p>
        <div className="footer-legal">
          <a
            href="#"
            onClick={(e) => {
              e.preventDefault();
              setIsPrivacyModalOpen(true);
            }}
          >
            Política de Privacidade
          </a>
          <span>•</span>
          <a
            href="#"
            onClick={(e) => {
              e.preventDefault();
              setIsTermsModalOpen(true);
            }}
          >
            Termos de Uso
          </a>
        </div>
      </div>
    </footer>
  );
};