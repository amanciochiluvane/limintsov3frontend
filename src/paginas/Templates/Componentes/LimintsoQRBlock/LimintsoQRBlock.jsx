import React, { useEffect, useRef } from 'react';
import QRCodeStyling from 'qr-code-styling';
import './LimintsoQRBlock.css';

const LimintsoQRBlock = () => {
  const qrRef = useRef(null);

useEffect(() => {
  if (!qrRef.current) return;

  // 🔥 limpa qualquer QR anterior
  qrRef.current.innerHTML = '';

  const qrCode = new QRCodeStyling({
    width: 220,
    height: 220,
    type: 'svg',
    data: window.location.href,
    image: '/limintso.png',
    dotsOptions: {
      color: '#E9BE5D',
      type: 'rounded',
    },
    backgroundOptions: {
      color: '#FFFFFF',
    },
    imageOptions: {
      crossOrigin: 'anonymous',
      margin: 5,
    },
    cornersSquareOptions: {
      color: '#E9BE5D',
      type: 'extra-rounded',
    },
    cornersDotOptions: {
      color: '#E9BE5D',
      type: 'dot',
    },
  });

  qrCode.append(qrRef.current);
}, []);


  return (
    <div className="limintso-qr-block">
      <img
        src="/limintso.png"
        alt="Limïntso Logo"
        className="logo-main"
      />

      <p className="text-info">
        Esta página foi desenhada para visualização em <strong>telemóveis na orientação vertical</strong>.
      </p>

      <p className="text-action">
        Para visualizar o convite,<br />
        aponte a câmara do seu telemóvel para o QR Code abaixo:
      </p>

      <div ref={qrRef} className="qr-wrapper" />
    </div>
  );
};

export default LimintsoQRBlock;