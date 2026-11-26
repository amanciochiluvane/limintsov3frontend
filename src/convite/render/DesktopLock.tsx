// Bloqueio no computador: o convite foi pensado para telemóvel; no computador mostra um
// código QR com o endereço do próprio convite (com o token do convidado) para abrir no telemóvel.
import { useEffect, useState } from 'react';

const DESKTOP_QUERY = '(min-width: 1025px) and (hover: hover) and (pointer: fine)';

/** Verdadeiro num computador (ecrã largo com rato), falso em telemóveis e tablets. */
export function useIsDesktop(): boolean {
  const [desktop, setDesktop] = useState(() => typeof window !== 'undefined' && window.matchMedia(DESKTOP_QUERY).matches);
  useEffect(() => {
    const mq = window.matchMedia(DESKTOP_QUERY);
    const on = () => setDesktop(mq.matches);
    mq.addEventListener('change', on);
    return () => mq.removeEventListener('change', on);
  }, []);
  return desktop;
}

export function DesktopLock({ url }: { url: string }) {
  const [qr, setQr] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    import('qr-code-styling').then(({ default: QRCodeStyling }) => new QRCodeStyling({
      width: 220,
      height: 220,
      type: 'svg',
      data: url,
      margin: 0,
      qrOptions: { errorCorrectionLevel: 'M' },
      dotsOptions: { type: 'rounded', color: '#111111' },
      cornersSquareOptions: { type: 'extra-rounded', color: '#A07830' },
      cornersDotOptions: { color: '#A07830' },
      backgroundOptions: { color: '#ffffff' },
    }).getRawData('svg')).then((blob) => {
      if (!blob || cancelled) return;
      const reader = new FileReader();
      reader.onload = () => !cancelled && setQr(String(reader.result));
      reader.readAsDataURL(blob as Blob);
    }).catch(() => { /* sem QR: o texto explica o que fazer */ });
    return () => { cancelled = true; };
  }, [url]);

  return (
    <div className="inv-desktop-lock" role="dialog" aria-label="Abrir o convite no telemóvel">
      <img className="inv-desktop-lock-logo" src="/logo.png" alt="Limintso" />
      <p className="inv-desktop-lock-text">
        Este convite foi desenhado para ser visto num <strong>telemóvel na vertical</strong>.
      </p>
      <p className="inv-desktop-lock-action">Aponte a câmara do seu telemóvel para o código abaixo:</p>
      <div className="inv-desktop-lock-qr">{qr ? <img src={qr} alt="Código QR do convite" /> : null}</div>
    </div>
  );
}
