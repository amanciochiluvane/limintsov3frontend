import { useLanguage } from "../../../contexts/LanguageContext";
import { useSendConvidadoInvitePDF } from "../../../hooks/useConvidados";
import { useProtagonistas } from "../../../hooks/useProtagonistas";
import { useState } from "react";
import { toast } from "react-hot-toast";
import QRCode from "qrcode";
import "./GenerateGuestPDFsNew.css";
import { motion } from "framer-motion";
import { FaSpinner, FaDownload } from "react-icons/fa";

const styles = {
  primaryColor: '#E9BE5D',
  secondaryColor: '#F5F5F5',
  textColor: '#595959',
  textColorProtg: '#595959',
  lightBg: '#FFFFFF',
  textureBg: '#FFFDF5',
  fontPrimary: 'GreatVibes',
  fontSecondary: 'OpenSans',
  decorativeElements: {
    opacity: 0.1,
    spacing: 5,
  },
};

const hexToRgb = (hex) => {
  const cleanHex = hex.replace(/^#/, '');
  if (!/^[0-9A-Fa-f]{6}$/.test(cleanHex)) {
    return { r: 255, g: 255, b: 255 };
  }
  return {
    r: parseInt(cleanHex.substring(0, 2), 16),
    g: parseInt(cleanHex.substring(2, 4), 16),
    b: parseInt(cleanHex.substring(4, 6), 16),
  };
};

const loadLogoImage = () =>
  new Promise((resolve, reject) => {
    const img = new Image();
    img.src = '/logo.png';
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error('Could not load logo'));
  });

const loadBackgroundImage = () =>
  new Promise((resolve, reject) => {
    const img = new Image();
    img.src = '/background1.jpg';
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error('Could not load background image'));
  });

const loadFontFile = async (fontPath) => {
  const response = await fetch(fontPath);
  if (!response.ok) throw new Error(`Could not load font: ${fontPath}`);
  const arrayBuffer = await response.arrayBuffer();
  return btoa(
    new Uint8Array(arrayBuffer).reduce((data, byte) => data + String.fromCharCode(byte), '')
  );
};

const initializeFonts = async (doc) => {
  try {
    const fonts = [
      { path: '/fonts/OpenSans-Regular.ttf', file: 'OpenSans-Regular.ttf', family: 'OpenSans', style: 'normal' },
      { path: '/fonts/OpenSans-Bold.ttf', file: 'OpenSans-Bold.ttf', family: 'OpenSans', style: 'bold' },
      { path: '/fonts/OpenSans-SemiBold.ttf', file: 'OpenSans-SemiBold.ttf', family: 'OpenSans', style: 'semibold' },
      { path: '/fonts/OpenSans-Italic.ttf', file: 'OpenSans-Italic.ttf', family: 'OpenSans', style: 'italic' },
      { path: '/fonts/OpenSans-SemiBoldItalic.ttf', file: 'OpenSans-SemiBoldItalic.ttf', family: 'OpenSans', style: 'semibolditalic' },
      { path: '/fonts/GreatVibes-Regular.ttf', file: 'GreatVibes-Regular.ttf', family: 'GreatVibes', style: 'normal' },
    ];
    for (const font of fonts) {
      const base64 = await loadFontFile(font.path);
      doc.addFileToVFS(font.file, base64);
      doc.addFont(font.file, font.family, font.style);
    }
  } catch (error) {
    console.warn('Error initializing fonts, using default', error);
    doc.setFont('Helvetica');
  }
};

const addDecorativeElements = async (doc) => {
  const pageWidth = doc.internal.pageSize.width;
  const pageHeight = doc.internal.pageSize.height;
  try {
    const bgImage = await loadBackgroundImage();
    doc.addImage(bgImage, 'JPEG', 0, 0, pageWidth, pageHeight);
  } catch {
    const { r, g, b } = hexToRgb(styles.primaryColor);
    doc.setFillColor(r, g, b);
    doc.rect(0, 0, pageWidth, pageHeight, 'F');
  }
  doc.setFillColor(255, 255, 255);
  doc.roundedRect(25, 25, pageWidth - 50, pageHeight - 50, 25, 25, 'F');
};

const addHeader = async (doc, protagonistas) => {
  const pageWidth = doc.internal.pageSize.width;
  const { r, g, b } = hexToRgb(styles.textColorProtg);
  try {
    const logo = await loadLogoImage();
    doc.addImage(logo, 'PNG', pageWidth / 2 - 29, 300, 60, 27);
  } catch {
    doc.setFont(styles.fontSecondary, 'normal');
    doc.setFontSize(16);
    doc.setTextColor(r, g, b);
    doc.text('💍', pageWidth / 2, 30, { align: 'center' });
  }
  doc.setFont(styles.fontSecondary, 'semibold');
  doc.setFontSize(35);
  doc.setTextColor(r, g, b);
  const noivos = protagonistas.length > 0
    ? protagonistas.map(p => p.nome_completo || p.primeiro_nome).join(' & ')
    : 'Nome & Nome';
  doc.text(noivos, pageWidth / 2, 80, { align: 'center' });
};

const addFooter = (doc, conviteUrl) => {};

const applyTextStyles = (doc, { font, style, size, color }) => {
  doc.setFont(font, style);
  doc.setFontSize(size);
  const { r, g, b } = hexToRgb(color);
  doc.setTextColor(r, g, b);
};

const generateQRCode = async (url) => {
  return await QRCode.toDataURL(url, {
    width: 100,
    margin: 1,
    color: { dark: '#595959', light: '#FFFFFF' },
  });
};

const getDefaultMessage = (nome, conviteUrl, protagonistas, evento, guest, tipoEvento, language) => {
  const nomesProtagonistas = protagonistas.length > 0
    ? protagonistas.map(p => p.primeiro_nome).join(language === 'pt' ? ' e ' : ' and ')
    : (language === 'pt' ? 'nós' : 'us');

  const dataEvento = evento?.data.data_evento
    ? new Date(evento.data.data_evento).toLocaleDateString(language === 'pt' ? 'pt-BR' : 'en-US')
    : '00/00/0000';

  const validade = guest?.validade || 1;
  const mesa = guest?.mesa_name || (language === 'pt' ? 'A DEFINIR' : 'TBD');

  let eventoText = language === 'pt' ? 'evento' : 'event';
  if (tipoEvento === 'Casamento/Lobolo') {
    eventoText = language === 'pt' ? 'casamento' : 'wedding';
  } else if (tipoEvento === 'Noivado') {
    eventoText = language === 'pt' ? 'noivado' : 'engagement';
  } else if (tipoEvento === 'Aniversário/Graduação/Batismo/Crisma') {
    const pacoteId = evento?.pacote_id;
    if (pacoteId === 1) {
      const tipo = protagonistas[0]?.tipo?.toLowerCase();
      const map = {
        aniversariante: language === 'pt' ? 'aniversário' : 'birthday',
        graduado: language === 'pt' ? 'graduação' : 'graduation',
        batizado: language === 'pt' ? 'batismo' : 'baptism',
        crismado: language === 'pt' ? 'crisma' : 'confirmation',
      };
      eventoText = map[tipo] || (language === 'pt' ? 'evento' : 'event');
    } else if (pacoteId === 2) {
      eventoText = language === 'pt' ? 'aniversário' : 'birthday';
    } else if (pacoteId === 5) {
      eventoText = language === 'pt' ? 'graduação' : 'graduation';
    }
  }

  return [
    {
      text: language === 'pt' ? 'tem a honra de convidar' : 'has the honor of inviting',
      font: styles.fontSecondary, style: 'italic', size: 15, color: styles.textColor,
    },
    {
      text: nome,
      font: styles.fontSecondary, style: 'bold', size: 15, color: styles.textColor,
    },
    {
      text: language === 'pt'
        ? `para a celebração de seu ${eventoText}, no dia`
        : `to the celebration of their ${eventoText}, on`,
      font: styles.fontSecondary, style: 'italic', size: 15, color: styles.textColor,
    },
    {
      text: dataEvento,
      font: styles.fontSecondary, style: 'bold', size: 15, color: styles.textColor,
    },
    {
      text: '',
      font: styles.fontSecondary, style: 'normal', size: 10, color: styles.textColor,
    },
    {
      text: language === 'pt'
        ? `Convite válido para ${validade} pessoa(s)`
        : `Invitation valid for ${validade} person(s)`,
      font: styles.fontSecondary, style: 'normal', size: 15, color: styles.textColor,
    },
    {
      text: language === 'pt' ? `Mesa: ${mesa}` : `Table: ${mesa}`,
      font: styles.fontSecondary, style: 'normal', size: 15, color: styles.textColor,
    },
    {
      text: '',
      font: styles.fontSecondary, style: 'normal', size: 10, color: styles.textColor,
    },
  ];
};

const buildPDFDoc = async (guest, conviteUrl, protagonistas, evento, tipoEvento, language) => {
  const paragraphs = getDefaultMessage(guest.nome, conviteUrl, protagonistas, evento, guest, tipoEvento, language);

  const { jsPDF } = await import("jspdf");
  const doc = new jsPDF({ orientation: 'portrait', unit: 'mm', format: [217.68, 387.31] });

  await initializeFonts(doc);
  await addDecorativeElements(doc);
  await addHeader(doc, protagonistas);

  const { r, g, b } = hexToRgb(styles.textColor);
  const pageWidth = doc.internal.pageSize.width;
  let yPosition = 100;

  paragraphs.forEach((paragraph, index) => {
    if (paragraph.text.trim() === '') {
      yPosition += 8;
      return;
    }
    applyTextStyles(doc, paragraph);
    const lines = doc.splitTextToSize(paragraph.text, 180);
    lines.forEach(line => {
      doc.text(line, pageWidth / 2, yPosition, { align: 'center' });
      if (index === 1) {
        doc.setDrawColor(r, g, b);
        doc.setLineWidth(0.5);
        const lineWidth = pageWidth * 0.4;
        const lineXPosition = (pageWidth - lineWidth) / 2;
        doc.line(lineXPosition, yPosition + 2, lineXPosition + lineWidth, yPosition + 2);
      }
      yPosition += 10;
    });
  });

  yPosition += 10;

  const confirmText = language === 'pt' ? 'CONFIRMAR PRESENÇA' : 'CONFIRM ATTENDANCE';
  const subText = language === 'pt' ? 'Clique aqui para confirmar presença' : 'Click here to confirm attendance';
  const scanText = language === 'pt' ? 'Escanear para confirmar presença' : 'Scan to confirm attendance';

  applyTextStyles(doc, { font: styles.fontSecondary, style: 'semibold', size: 14, color: styles.primaryColor });
  const clickWidth = doc.getTextWidth(confirmText);
  const xPos = pageWidth / 2 - clickWidth / 2;
  doc.text(confirmText, xPos, yPosition);
  doc.setLineWidth(0.2);
  doc.line(xPos, yPosition + 1, xPos + clickWidth, yPosition + 1);
  doc.link(xPos, yPosition - 3, clickWidth, 6, { url: conviteUrl });

  yPosition += 8;
  applyTextStyles(doc, { font: styles.fontSecondary, style: 'normal', size: 14, color: styles.textColor });
  const subTextWidth = doc.getTextWidth(subText);
  doc.text(subText, pageWidth / 2 - subTextWidth / 2, yPosition);
  doc.link(pageWidth / 2 - subTextWidth / 2, yPosition - 3, subTextWidth, 6, { url: conviteUrl });

  try {
    const qrCodeDataUrl = await generateQRCode(conviteUrl);
    doc.addImage(qrCodeDataUrl, 'PNG', pageWidth / 2 - 25, yPosition + 20, 50, 50);
    applyTextStyles(doc, { font: styles.fontSecondary, style: 'normal', size: 10, color: styles.textColor });
    doc.text(scanText, pageWidth / 2, yPosition + 80, { align: 'center' });
  } catch (err) {
    console.warn('Could not add QR Code', err);
  }

  addFooter(doc, conviteUrl);
  return doc;
};

export const generateSingleGuestPDF = async (guest, siteUrl, tipoEvento, protagonistas, evento, sendInvitePDF, language = 'pt') => {
  try {
    const result = await sendInvitePDF.mutateAsync({ id: guest.id, site_url: siteUrl });
    const conviteUrl = result.conviteUrl;
    const doc = await buildPDFDoc(guest, conviteUrl, protagonistas, evento, tipoEvento, language);
    const safeFileName = `Convite_${guest.nome.replace(/[\\/:*?"<>| ]/g, '_')}.pdf`;
    doc.save(safeFileName);
  } catch (error) {
    throw new Error(
      language === 'pt'
        ? `Erro ao gerar PDF para ${guest.nome}: ${error.message}`
        : `Error generating PDF for ${guest.nome}: ${error.message}`
    );
  }
};

export default function GenerateGuestPDFs({ eventoId, tipoEvento, siteUrl, guests, evento }) {
  const { language } = useLanguage();
  const { data: protagonistas = [] } = useProtagonistas(eventoId);
  const sendInvitePDF = useSendConvidadoInvitePDF();
  const [loading, setLoading] = useState(false);

  const t = {
    download: language === 'pt' ? 'Baixar Convites' : 'Download Invites',
    successPDF: (nome) => language === 'pt' ? `PDF gerado para ${nome}` : `PDF generated for ${nome}`,
    errorPDF: (nome) => language === 'pt' ? `Erro ao gerar PDF para ${nome}` : `Error generating PDF for ${nome}`,
    successZip: language === 'pt'
      ? 'Convites gerados e baixados como ZIP com sucesso!'
      : 'Invites generated and downloaded as ZIP successfully!',
    errorZip: language === 'pt' ? 'Erro ao criar o arquivo ZIP' : 'Error creating ZIP file',
  };

  const generatePDFs = async () => {
    setLoading(true);
    const [{ default: JSZip }, { saveAs }] = await Promise.all([import("jszip"), import("file-saver")]);
    const zip = new JSZip();
    const folder = zip.folder('Convites');

    for (const guest of guests) {
      try {
        const result = await sendInvitePDF.mutateAsync({ id: guest.id, site_url: siteUrl });
        const conviteUrl = result.conviteUrl;
        const doc = await buildPDFDoc(guest, conviteUrl, protagonistas, evento, tipoEvento, language);
        const safeFileName = `Convite_${guest.nome.replace(/[\\/:*?"<>| ]/g, '_')}.pdf`;
        folder.file(safeFileName, doc.output('blob'));
        toast.success(t.successPDF(guest.nome));
      } catch (error) {
        toast.error(t.errorPDF(guest.nome));
        console.error(t.errorPDF(guest.nome), error);
      }
    }

    try {
      const zipBlob = await zip.generateAsync({ type: 'blob' });
      saveAs(zipBlob, 'Convites.zip');
      toast.success(t.successZip);
    } catch (error) {
      toast.error(t.errorZip);
      console.error(t.errorZip, error);
    }

    setLoading(false);
  };

  return (
    <motion.button
      className="sdb-btn-cancel"
      onClick={generatePDFs}
      disabled={loading || !siteUrl}
    
    >
      {loading ? (
        <motion.span
          className="spinnerPDF"
          animate={{ rotate: 360 }}
          transition={{ duration: 1, repeat: Infinity, ease: 'linear' }}
        >
          <FaSpinner />
        </motion.span>
      ) : (
        <><FaDownload /> {t.download}</>
      )}
    </motion.button>
  );
}