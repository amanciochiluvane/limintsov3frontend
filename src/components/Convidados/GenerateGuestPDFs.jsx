import { useState, useEffect } from "react";
import axios from "axios";
import { toast } from "react-toastify";
import { jsPDF } from "jspdf";
import JSZip from "jszip";
import { saveAs } from "file-saver";
import QRCode from "qrcode";
import "./GenerateGuestPDFs.css";
import { motion, AnimatePresence } from "framer-motion";
import { FaFilePdf, FaSpinner, FaDownload } from "react-icons/fa";

const styles = {
  primaryColor: '#E9BE5D', // Dourado
  secondaryColor: '#F5F5F5', // Branco suave
  textColor: '#595959',
  textColorProtg: '#595959',
  lightBg: '#FFFFFF', // Branco puro
  textureBg: '#FFFDF5', // Branco com leve tom dourado
  fontPrimary: 'GreatVibes', // Usar Great Vibes como fonte primária
  fontSecondary: 'OpenSans', // Usar Open Sans como fonte secundária
  decorativeElements: {
    opacity: 0.1,
    spacing: 5,
  },
};

const hexToRgb = (hex) => {
  const cleanHex = hex.replace(/^#/, '');
  if (!/^[0-9A-Fa-f]{6}$/.test(cleanHex)) {
    console.warn(`Cor hexadecimal inválida: ${hex}, usando branco como padrão`);
    return { r: 255, g: 255, b: 255 };
  }
  const r = parseInt(cleanHex.substring(0, 2), 16);
  const g = parseInt(cleanHex.substring(2, 4), 16);
  const b = parseInt(cleanHex.substring(4, 6), 16);
  return { r, g, b };
};

const loadLogoImage = () => {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.src = '/logo.png';
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error('Não foi possível carregar o logotipo'));
  });
};

const loadBackgroundImage = () => {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.src = '/background1.jpg';
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error('Não foi possível carregar a imagem de fundo'));
  });
};

const loadFontFile = async (fontPath) => {
  try {
    const response = await fetch(fontPath);
    if (!response.ok) throw new Error(`Não foi possível carregar a fonte: ${fontPath}`);
    const arrayBuffer = await response.arrayBuffer();
    const base64String = btoa(
      new Uint8Array(arrayBuffer).reduce((data, byte) => data + String.fromCharCode(byte), '')
    );
    return base64String;
  } catch (error) {
    console.error(error);
    throw new Error(`Erro ao carregar a fonte: ${fontPath}`);
  }
};

const initializeFonts = async (doc) => {
  try {
    const openSansRegularBase64 = await loadFontFile('/fonts/OpenSans-Regular.ttf');
    doc.addFileToVFS('OpenSans-Regular.ttf', openSansRegularBase64);
    doc.addFont('OpenSans-Regular.ttf', 'OpenSans', 'normal');

    const openSansBoldBase64 = await loadFontFile('/fonts/OpenSans-Bold.ttf');
    doc.addFileToVFS('OpenSans-Bold.ttf', openSansBoldBase64);
    doc.addFont('OpenSans-Bold.ttf', 'OpenSans', 'bold');

    const openSansSemiboldBase64 = await loadFontFile('/fonts/OpenSans-SemiBold.ttf');
    doc.addFileToVFS('OpenSans-SemiBold.ttf', openSansSemiboldBase64);
    doc.addFont('OpenSans-SemiBold.ttf', 'OpenSans', 'semibold');

    const openSansItalicBase64 = await loadFontFile('/fonts/OpenSans-Italic.ttf');
    doc.addFileToVFS('OpenSans-Italic.ttf', openSansItalicBase64);
    doc.addFont('OpenSans-Italic.ttf', 'OpenSans', 'italic');

    const openSansSemiboldItalicBase64 = await loadFontFile('/fonts/OpenSans-SemiBoldItalic.ttf');
    doc.addFileToVFS('OpenSans-SemiBoldItalic.ttf', openSansSemiboldItalicBase64);
    doc.addFont('OpenSans-SemiBoldItalic.ttf', 'OpenSans', 'semibolditalic');

    const greatVibesBase64 = await loadFontFile('/fonts/GreatVibes-Regular.ttf');
    doc.addFileToVFS('GreatVibes-Regular.ttf', greatVibesBase64);
    doc.addFont('GreatVibes-Regular.ttf', 'GreatVibes', 'normal');
  } catch (error) {
    console.warn('Erro ao inicializar fontes, usando fonte padrão', error);
    doc.setFont('Helvetica');
  }
};

const addDecorativeElements = async (doc) => {
  const pageWidth = doc.internal.pageSize.width;
  const pageHeight = doc.internal.pageSize.height;
  const primaryColorRgb = hexToRgb(styles.primaryColor);

  try {
    const bgImage = await loadBackgroundImage();
    doc.addImage(bgImage, 'JPEG', 0, 0, pageWidth, pageHeight);
  } catch (error) {
    console.warn('Não foi possível carregar a imagem de fundo, usando cor sólida como fallback');
    doc.setFillColor(primaryColorRgb.r, primaryColorRgb.g, primaryColorRgb.b);
    doc.rect(0, 0, pageWidth, pageHeight, 'F');
  }

  doc.setFillColor(255, 255, 255);
  doc.roundedRect(25, 25, pageWidth - 50, pageHeight - 50, 25, 25, 'F');
};

const addHeader = async (doc, protagonistas) => {
  const pageWidth = doc.internal.pageSize.width;
  const primaryColorRgb = hexToRgb(styles.primaryColor);
  const textColorRgb = hexToRgb(styles.textColor);
  const textColorProtgRgb = hexToRgb(styles.textColorProtg);

  try {
    const logo = await loadLogoImage();
    doc.addImage(logo, 'PNG', pageWidth / 2 - 29, 300, 60, 27);
  } catch (error) {
    doc.setFont(styles.fontSecondary, 'normal');
    doc.setFontSize(16);
    doc.setTextColor(textColorRgb.r, textColorRgb.g, textColorRgb.b);
    doc.text('💍 CASAMENTO', pageWidth / 2, 30, { align: 'center' });
  }

  doc.setFont(styles.fontSecondary, 'semibold');
  doc.setFontSize(35);
  doc.setTextColor(textColorProtgRgb.r, textColorProtgRgb.g, textColorProtgRgb.b);

  const noivos = protagonistas.length > 0
    ? protagonistas.map(p => p.nome_completo || p.primeiro_nome).join(' & ')
    : 'Nome do Noivo & Nome da Noiva';

  doc.text(noivos, pageWidth / 2, 80, { align: 'center' });
};

const addFooter = (doc, conviteUrl) => {
  const pageWidth = doc.internal.pageSize.width;
  const pageHeight = doc.internal.pageSize.height;
  const primaryColorRgb = hexToRgb(styles.primaryColor);
  const textColorRgb = hexToRgb(styles.textColor);

  doc.setFont(styles.fontSecondary, 'normal');
  doc.setFontSize(8);
  doc.setTextColor(textColorRgb.r, textColorRgb.g, textColorRgb.b);
};

const applyTextStyles = (doc, { font, style, size, color }) => {
  doc.setFont(font, style);
  doc.setFontSize(size);
  const colorRgb = hexToRgb(color);
  doc.setTextColor(colorRgb.r, colorRgb.g, colorRgb.b);
};

const generateQRCode = async (url) => {
  try {
    const qrCodeDataUrl = await QRCode.toDataURL(url, {
      width: 100,
      margin: 1,
      color: { dark: '#595959', light: '#FFFFFF' },
    });
    return qrCodeDataUrl;
  } catch (error) {
    console.error('Erro ao gerar QR Code:', error);
    throw new Error('Não foi possível gerar o QR Code');
  }
};

const getDefaultMessage = (nome, conviteUrl, protagonistas, evento, guest, tipoEvento) => {
  const nomesProtagonistas = protagonistas.length > 0
    ? protagonistas.map(p => p.primeiro_nome).join(' e ')
    : 'nós';

  const dataEvento = evento?.data_evento ? new Date(evento.data_evento).toLocaleDateString('pt-BR') : '00/00/0000';
  const validade = guest?.validade || '1 pessoa(s)';
  const mesa = guest?.mesa_name || 'A DEFINIR';

  let eventoText = 'evento';
  if (tipoEvento === 'Casamento/Lobolo') {
    eventoText = 'casamento';
  } else if (tipoEvento === 'Noivado') {
    eventoText = 'noivado';
  } else if (tipoEvento === 'Aniversário/Graduação/Batismo/Crisma') {
    const pacoteId = evento?.pacote_id;
    if (pacoteId === 1) {
      const tipoProtagonista = protagonistas[0]?.tipo?.toLowerCase();
      switch (tipoProtagonista) {
        case 'aniversariante':
          eventoText = 'aniversário';
          break;
        case 'graduado':
          eventoText = 'graduação';
          break;
        case 'batizado':
          eventoText = 'batismo';
          break;
        case 'crismado':
          eventoText = 'crisma';
          break;
        default:
          eventoText = 'evento';
      }
    } else if (pacoteId === 2) {
      eventoText = 'aniversário';
    } else if (pacoteId === 5) {
      eventoText = 'graduação';
    } else {
      eventoText = 'evento';
    }
  }

  return [
    {
      text: `tem a honra de convidar`,
      font: styles.fontSecondary,
      style: 'italic',
      size: 15,
      color: styles.textColor,
    },
    {
      text: `${nome}`,
      font: styles.fontSecondary,
      style: 'bold',
      size: 15,
      color: styles.textColor,
    },
    {
      text: `para a celebração de seu ${eventoText}, no dia`,
      font: styles.fontSecondary,
      style: 'italic',
      size: 15,
      color: styles.textColor,
    },
    {
      text: `${dataEvento}`,
      font: styles.fontSecondary,
      style: 'bold',
      size: 15,
      color: styles.textColor,
    },
    {
      text: '', // Espaço em branco
      font: styles.fontSecondary,
      style: 'normal',
      size: 10,
      color: styles.textColor,
    },
    {
      text: `Convite válido para ${validade} pessoa(s)`,
      font: styles.fontSecondary,
      style: 'normal',
      size: 15,
      color: styles.textColor,
    },
    {
      text: `Mesa: ${mesa}`,
      font: styles.fontSecondary,
      style: 'normal',
      size: 15,
      color: styles.textColor,
    },
    {
      text: '', // Espaço em branco
      font: styles.fontSecondary,
      style: 'normal',
      size: 10,
      color: styles.textColor,
    },
  ];
};

export const generateSingleGuestPDF = async (guest, siteUrl, tipoEvento, protagonistas, evento) => {
  try {
    const token = sessionStorage.getItem('token');
    const response = await axios.post(
      `${import.meta.env.VITE_APP_BACKEND_URL}/api/convidados/${guest.id}/enviar-convite-pdf`,
      { site_url: siteUrl },
      { headers: { Authorization: `Bearer ${token}` } }
    );
    
    const conviteUrl = response.data.conviteUrl;
    const paragraphs = getDefaultMessage(guest.nome, conviteUrl, protagonistas, evento, guest, tipoEvento);

    const doc = new jsPDF({
      orientation: "portrait",
      unit: "mm",
      format: [217.68, 387.31], // 825px x 1468px converted to mm (96 DPI)
    });

    await initializeFonts(doc);
    await addDecorativeElements(doc);
    await addHeader(doc, protagonistas);

    const primaryColorRgb = hexToRgb(styles.primaryColor);
    const textColorRgb = hexToRgb(styles.textColor);
    const pageWidth = doc.internal.pageSize.width;
    let yPosition = 100;
    paragraphs.forEach((paragraph, index) => {
      if (paragraph.text.trim() === '') {
        yPosition += 8;
        return;
      }
      applyTextStyles(doc, paragraph);
      const lines = doc.splitTextToSize(paragraph.text, 180); // Adjusted for larger page width
      lines.forEach(line => {
        const textWidth = doc.getTextWidth(line);
        const xPosition = (pageWidth - textWidth) / 2;
        doc.text(line, pageWidth / 2, yPosition, { align: 'center' });
        if (index === 1) {
          doc.setDrawColor(textColorRgb.r, textColorRgb.g, textColorRgb.b);
          doc.setLineWidth(0.5);
          const lineWidth = pageWidth * 0.4;
          const lineXPosition = (pageWidth - lineWidth) / 2;
          doc.line(lineXPosition, yPosition + 2, lineXPosition + lineWidth, yPosition + 2);
        }
        yPosition += 10;
      });
    });

    yPosition += 10;

    applyTextStyles(doc, {
      font: styles.fontSecondary,
      style: 'semibold',
      size: 14,
      color: styles.primaryColor,
    });
    const clickText = "CONFIRMAR PRESENÇA";
    const clickWidth = doc.getTextWidth(clickText);
    const xPosition = pageWidth / 2 - clickWidth / 2;
    doc.text(clickText, xPosition, yPosition);
    doc.setLineWidth(0.2);
    doc.line(xPosition, yPosition + 1, xPosition + clickWidth, yPosition + 1);
    doc.link(xPosition, yPosition - 3, clickWidth, 6, { url: conviteUrl });

    yPosition += 8;
    applyTextStyles(doc, {
      font: styles.fontSecondary,
      style: 'normal',
      size: 14,
      color: styles.textColor,
    });
    const subText = "Clique aqui para confirmar presença";
    const subTextWidth = doc.getTextWidth(subText);
    doc.text(subText, pageWidth / 2 - subTextWidth / 2, yPosition);
    doc.link(pageWidth / 2 - subTextWidth / 2, yPosition - 3, subTextWidth, 6, { url: conviteUrl });

    // Add QR Code
    try {
      const qrCodeDataUrl = await generateQRCode(conviteUrl);
      doc.addImage(qrCodeDataUrl, 'PNG', pageWidth / 2 - 25, yPosition + 20, 50, 50);
      applyTextStyles(doc, {
        font: styles.fontSecondary,
        style: 'normal',
        size: 10,
        color: styles.textColor,
      });
      doc.text("Escanear para confirmar presença", pageWidth / 2, yPosition + 80, { align: 'center' });
    } catch (error) {
      console.warn('Não foi possível adicionar o QR Code', error);
    }

    addFooter(doc, conviteUrl);

    const safeFileName = `Convite_${guest.nome.replace(/[\\/:*?"<>| ]/g, '_')}.pdf`;
    doc.save(safeFileName);
  } catch (error) {
    throw new Error(`Erro ao gerar PDF para ${guest.nome}: ${error.message}`);
  }
};

export default function GenerateGuestPDFs({ eventoId, tipoEvento, siteUrl, guests, evento }) {
  const [loading, setLoading] = useState(false);
  const [protagonistas, setProtagonistas] = useState([]);

  useEffect(() => {
    const fetchProtagonistas = async () => {
      try {
        const token = sessionStorage.getItem('token');
        const response = await axios.get(
          `${import.meta.env.VITE_APP_BACKEND_URL}/api/protagonistas/${eventoId}`,
          { headers: { Authorization: `Bearer ${token}` } }
        );
        setProtagonistas(response.data);
      } catch (error) {
        toast.error("Erro ao carregar protagonistas do evento");
        console.error("Erro ao buscar protagonistas:", error);
      }
    };
    if (eventoId) {
      fetchProtagonistas();
    }
  }, [eventoId]);

  const generatePDFs = async () => {
    setLoading(true);
    const zip = new JSZip();
    const folder = zip.folder("Convites");

    for (const guest of guests) {
      try {
        const token = await axios.post(
          `${import.meta.env.VITE_APP_BACKEND_URL}/api/convidados/${guest.id}/enviar-convite-pdf`,
          { site_url: siteUrl },
          { headers: { Authorization: `Bearer ${sessionStorage.getItem('token')}` } }
        );
        const conviteUrl = token.data.conviteUrl;
        const paragraphs = getDefaultMessage(guest.nome, conviteUrl, protagonistas, evento, guest, tipoEvento);

        const doc = new jsPDF({
          orientation: "portrait",
          unit: "mm",
          format: [217.68, 387.31], // 825px x 1468px converted to mm (96 DPI)
        });

        await initializeFonts(doc);
        await addDecorativeElements(doc);
        await addHeader(doc, protagonistas);

        const primaryColorRgb = hexToRgb(styles.primaryColor);
        const textColorRgb = hexToRgb(styles.textColor);
        const pageWidth = doc.internal.pageSize.width;
        let yPosition = 100;
        paragraphs.forEach((paragraph, index) => {
          if (paragraph.text.trim() === '') {
            yPosition += 8;
            return;
          }
          applyTextStyles(doc, paragraph);
          const lines = doc.splitTextToSize(paragraph.text, 180); // Adjusted for larger page width
          lines.forEach(line => {
            const textWidth = doc.getTextWidth(line);
            const xPosition = (pageWidth - textWidth) / 2;
            doc.text(line, pageWidth / 2, yPosition, { align: 'center' });
            if (index === 1) {
              doc.setDrawColor(textColorRgb.r, textColorRgb.g, textColorRgb.b);
              doc.setLineWidth(0.5);
              const lineWidth = pageWidth * 0.4;
              const lineXPosition = (pageWidth - lineWidth) / 2;
              doc.line(lineXPosition, yPosition + 2, lineXPosition + lineWidth, yPosition + 2);
            }
            yPosition += 10;
          });
        });

        yPosition += 10;

        applyTextStyles(doc, {
          font: styles.fontSecondary,
          style: 'semibold',
          size: 14,
          color: styles.primaryColor,
        });
        const clickText = "CONFIRMAR PRESENÇA";
        const clickWidth = doc.getTextWidth(clickText);
        const xPosition = pageWidth / 2 - clickWidth / 2;
        doc.text(clickText, xPosition, yPosition);
        doc.setLineWidth(0.2);
        doc.line(xPosition, yPosition + 1, xPosition + clickWidth, yPosition + 1);
        doc.link(xPosition, yPosition - 3, clickWidth, 6, { url: conviteUrl });

        yPosition += 8;
        applyTextStyles(doc, {
          font: styles.fontSecondary,
          style: 'normal',
          size: 14,
          color: styles.textColor,
        });
        const subText = "Clique aqui para confirmar presença";
        const subTextWidth = doc.getTextWidth(subText);
        doc.text(subText, pageWidth / 2 - subTextWidth / 2, yPosition);
        doc.link(pageWidth / 2 - subTextWidth / 2, yPosition - 3, subTextWidth, 6, { url: conviteUrl });

        // Add QR Code
        try {
          const qrCodeDataUrl = await generateQRCode(conviteUrl);
          doc.addImage(qrCodeDataUrl, 'PNG', pageWidth / 2 - 25, yPosition + 20, 50, 50);
          applyTextStyles(doc, {
            font: styles.fontSecondary,
            style: 'normal',
            size: 10,
            color: styles.textColor,
          });
          doc.text("Escanear para confirmar presença", pageWidth / 2, yPosition + 80, { align: 'center' });
        } catch (error) {
          console.warn('Não foi possível adicionar o QR Code', error);
        }

        addFooter(doc, conviteUrl);

        const safeFileName = `Convite_${guest.nome.replace(/[\\/:*?"<>| ]/g, '_')}.pdf`;
        const pdfBlob = doc.output('blob');
        folder.file(safeFileName, pdfBlob);
      } catch (error) {
        toast.error(`Erro ao gerar PDF para ${guest.nome}`);
        console.error(`Erro ao gerar PDF para ${guest.nome}:`, error);
      }
    }

    try {
      const zipBlob = await zip.generateAsync({ type: "blob" });
      saveAs(zipBlob, `Convites.zip`);
      toast.success("Convites gerados e baixados como ZIP com sucesso!");
    } catch (error) {
      toast.error("Erro ao criar o arquivo ZIP");
      console.error("Erro ao gerar ZIP:", error);
    }
    setLoading(false);
  };

  return (
    <motion.button
      className="action-btn pdf-btn"
      onClick={generatePDFs}
      disabled={loading || !siteUrl}
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.5 }}
      whileHover={{ scale: 1.05 }}
      whileTap={{ scale: 0.95 }}
    >
      {loading ? (
        <motion.span 
          className="spinnerPDF"
          animate={{ rotate: 360 }}
          transition={{ duration: 1, repeat: Infinity, ease: "linear" }}
        >
          <FaSpinner />
        </motion.span>
      ) : (
        <>
          <FaDownload /> Baixar Convites
        </>
      )}
    </motion.button>
  );
}