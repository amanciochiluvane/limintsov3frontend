import { toast } from "react-hot-toast";
import { FaFilePdf } from "react-icons/fa";
import logo from "/logo.png";

const GOLD = [233, 190, 93];

// Ordena mesas por nome com números na ordem natural (Mesa 2 antes de Mesa 10)
const compareMesas = (a, b) => a.localeCompare(b, "pt", { numeric: true, sensitivity: "base" });

// Carrega o logo e devolve as dimensões reais para não o deformar no PDF
const loadImage = (imgUrl) =>
  new Promise((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = "Anonymous";
    img.onload = () => {
      const canvas = document.createElement("canvas");
      canvas.width = img.naturalWidth;
      canvas.height = img.naturalHeight;
      canvas.getContext("2d").drawImage(img, 0, 0);
      resolve({ data: canvas.toDataURL("image/png"), width: img.naturalWidth, height: img.naturalHeight });
    };
    img.onerror = () => reject(new Error("Erro ao carregar o logo."));
    img.src = imgUrl;
  });

export default function ExportGuestsPDFNew({
  guests,
  loading,
  setLoading,
  filter,
  isSelection = false,
  language = "pt"   // default para português
}) {
  const isPT = language === "pt";

  // Texto do botão e título do PDF conforme o filtro ativo na tabela
  const getButtonStyles = () => {
    if (isSelection) {
      return {
        backgroundColor: "#000000",
        hoverBackgroundColor: "#333333",
        text: isPT ? `Exportar ${guests.length} Selecionado(s) para PDF` : `Export ${guests.length} Selected to PDF`,
        pdfTitle: isPT ? "Lista de Convidados - Selecionados" : "Guest List - Selected",
      };
    }

    const config = {
      Todos:        ["#000000", "#333333", isPT ? "Todos" : "All"],
      Confirmado:   ["#16a34a", "#15803d", isPT ? "Confirmados" : "Confirmed"],
      Rejeitado:    ["#dc2626", "#b91c1c", isPT ? "Rejeitados" : "Rejected"],
      Pendente:     ["#E9BE5D", "#d4a849", isPT ? "Pendentes" : "Pending"],
      Parcial:      ["#16a34a", "#15803d", isPT ? "Confirmação Parcial" : "Partially Confirmed"],
      email:        ["#1e40af", "#1e3a8a", isPT ? "Contacto por Email" : "Email Contacts"],
      wa_sent:      ["#2563eb", "#1d4ed8", isPT ? "Convite Enviado" : "Invite Sent"],
      wa_delivered: ["#16a34a", "#15803d", isPT ? "Convite Entregue" : "Invite Delivered"],
      wa_read:      ["#7c3aed", "#6d28d9", isPT ? "Convite Visto" : "Invite Seen"],
      wa_failed:    ["#dc2626", "#b91c1c", isPT ? "Envio Falhou" : "Sending Failed"],
      wa_not_sent:  ["#6b7280", "#4b5563", isPT ? "Convite Não Enviado" : "Invite Not Sent"],
    }[filter];

    if (!config) {
      return {
        backgroundColor: "#000000",
        hoverBackgroundColor: "#333333",
        text: isPT ? "Exportar Lista para PDF" : "Export Guest List to PDF",
        pdfTitle: isPT ? "Lista de Convidados" : "Guest List",
      };
    }

    const [backgroundColor, hoverBackgroundColor, label] = config;
    return {
      backgroundColor,
      hoverBackgroundColor,
      text: isPT ? `Exportar Lista - ${label}` : `Export List - ${label}`,
      pdfTitle: isPT ? `Lista de Convidados - ${label}` : `Guest List - ${label}`,
    };
  };

  const { backgroundColor, hoverBackgroundColor, text, pdfTitle } = getButtonStyles();

  // Função para traduzir status dentro da tabela do PDF
  const getStatusForPDF = (guest) => {
    if (guest.status === "Confirmado" && guest.validade > 1 && guest.numero_confirmado) {
      return `${isPT ? "Confirmado" : "Confirmed"} ${guest.numero_confirmado}/${guest.validade}`;
    }
    switch (guest.status?.toLowerCase()) {
      case "confirmado": return isPT ? "Confirmado" : "Confirmed";
      case "rejeitado":  return isPT ? "Rejeitado"  : "Rejected";
      case "pendente":   return isPT ? "Pendente"   : "Pending";
      default: return guest.status || "-";
    }
  };

  const buildPDF = async (logoImg) => {
    const [{ jsPDF }, { default: autoTable }] = await Promise.all([import("jspdf"), import("jspdf-autotable")]);
    const doc = new jsPDF({ orientation: "portrait", unit: "mm", format: "a4" });
    const pageWidth = doc.internal.pageSize.getWidth();
    const pageHeight = doc.internal.pageSize.getHeight();
    const marginLeft = 15;
    const marginRight = 15;
    const marginBottom = 20; // espaço para a numeração de páginas

    if (logoImg) {
      const logoHeight = 16;
      const logoWidth = (logoImg.width / logoImg.height) * logoHeight;
      doc.addImage(logoImg.data, "PNG", marginLeft, 15, logoWidth, logoHeight);
    }

    doc.setFontSize(18);
    doc.setFont("helvetica", "bold");
    doc.setTextColor(40, 40, 40);
    doc.text(pdfTitle, pageWidth / 2, 40, { align: "center" });

    // Resumo: data, total de convidados e de pessoas
    const totalPessoas = guests.reduce((sum, g) => sum + (parseInt(g.validade) || 1), 0);
    const confirmados = guests.filter((g) => g.status === "Confirmado").length;
    doc.setFontSize(10);
    doc.setFont("helvetica", "normal");
    doc.text(
      isPT
        ? `Data de Geração: ${new Date().toLocaleDateString("pt-PT")}`
        : `Generation Date: ${new Date().toLocaleDateString("en-US")}`,
      marginLeft,
      50
    );
    doc.text(
      isPT
        ? `${guests.length} convidado(s) - ${totalPessoas} pessoa(s) - ${confirmados} confirmado(s)`
        : `${guests.length} guest(s) - ${totalPessoas} people - ${confirmados} confirmed`,
      pageWidth - marginRight,
      50,
      { align: "right" }
    );

    // Agrupar por mesa ("Sem Mesa" no fim)
    const semMesa = isPT ? "Sem Mesa" : "No Table";
    const groupedGuests = {};
    guests.forEach((guest) => {
      const mesa = guest.mesa_name || semMesa;
      if (!groupedGuests[mesa]) groupedGuests[mesa] = [];
      groupedGuests[mesa].push(guest);
    });
    const mesas = Object.keys(groupedGuests)
      .filter((m) => m !== semMesa)
      .sort(compareMesas);
    if (groupedGuests[semMesa]) mesas.push(semMesa);

    let startY = 60;

    mesas.forEach((mesa) => {
      // Não deixa o título da mesa sozinho no fundo da página
      if (startY > pageHeight - marginBottom - 25) {
        doc.addPage();
        startY = 20;
      }

      const lista = [...groupedGuests[mesa]].sort((a, b) => (a.nome || "").localeCompare(b.nome || "", "pt"));

      doc.setFontSize(12);
      doc.setFont("helvetica", "bold");
      doc.setTextColor(40, 40, 40);
      doc.text(mesa === semMesa ? mesa : `${isPT ? "Mesa" : "Table"}: ${mesa}`, marginLeft, startY);
      startY += 4;

      autoTable(doc, {
        startY,
        head: [[
          isPT ? "Nome" : "Name",
          isPT ? "Contacto" : "Contact",
          isPT ? "Nº Convidados" : "No. Guests",
          "Status",
        ]],
        body: lista.map((guest) => [
          guest.nome || "-",
          [guest.contacto, ...(guest.contactos_extra || [])].filter(Boolean).join("\n") || "-",
          String(guest.validade || 1),
          getStatusForPDF(guest),
        ]),
        theme: "striped",
        headStyles: {
          fillColor: GOLD,
          textColor: [255, 255, 255],
          fontSize: 10,
          fontStyle: "bold",
          halign: "center",
        },
        bodyStyles: {
          fontSize: 9,
          textColor: [40, 40, 40],
          valign: "middle",
        },
        columnStyles: {
          1: { cellWidth: 55 },
          2: { cellWidth: 25, halign: "center" },
          3: { cellWidth: 35, halign: "center" },
        },
        alternateRowStyles: { fillColor: [245, 245, 245] },
        margin: { left: marginLeft, right: marginRight, bottom: marginBottom, top: 20 },
        styles: { lineColor: GOLD, lineWidth: 0.2, overflow: "linebreak" },
        didParseCell: (data) => {
          if (data.section !== "body" || data.column.index !== 3) return;
          const status = lista[data.row.index]?.status;
          if (status === "Confirmado") data.cell.styles.textColor = [22, 163, 74];
          else if (status === "Rejeitado") data.cell.styles.textColor = [220, 38, 38];
          else if (status === "Pendente") data.cell.styles.textColor = [200, 150, 40];
        },
      });

      startY = doc.lastAutoTable.finalY + 10;
    });

    // Numeração de páginas
    const pageCount = doc.internal.getNumberOfPages();
    for (let i = 1; i <= pageCount; i++) {
      doc.setPage(i);
      doc.setFontSize(8);
      doc.setFont("helvetica", "normal");
      doc.setTextColor(100, 100, 100);
      doc.text(
        isPT ? `Página ${i} de ${pageCount}` : `Page ${i} of ${pageCount}`,
        pageWidth - marginRight,
        pageHeight - 10,
        { align: "right" }
      );
    }

    return doc;
  };

  const handleExportGuestsPDF = async () => {
    if (guests.length === 0) {
      toast(isPT ? "Não há convidados para exportar." : "No guests to export.");
      return;
    }

    setLoading(true);
    try {
      // Sem logo o PDF continua a ser gerado
      const logoImg = await loadImage(logo).catch((error) => {
        console.error("Erro ao carregar logo:", error);
        return null;
      });

      const doc = await buildPDF(logoImg);
      doc.save(`lista_convidados_${new Date().toISOString().slice(0, 10)}.pdf`);

      toast.success(
        isPT
          ? "Lista de convidados exportada para PDF com sucesso!"
          : "Guest list exported to PDF successfully!"
      );
    } catch (error) {
      toast.error(isPT ? "Erro ao gerar PDF da lista de convidados." : "Error generating PDF.");
      console.error("Erro ao gerar PDF:", error);
    } finally {
      setLoading(false);
    }
  };

  return (
    <>
      <style>{`
        .export-buttonPDFNew {
          display: flex;
          align-items: center;
          width:max-content;
          margin-left:auto;
          gap: 8px;
            padding: 11px 24px;
    border-radius: 24px;
          border: none;
          font-size: 16px;
          transition: transform 0.2s ease, background-color 0.2s ease;
          cursor: pointer;
          background-color: ${backgroundColor};
          color: white;
        }
        .export-buttonPDFNew.enabled:hover {
          background-color: ${hoverBackgroundColor};
          transform: scale(1.05);
        }
        .export-buttonPDFNew.enabled:active {
          transform: scale(0.95);
        }
        .export-buttonPDFNew.disabled {
          background-color: #d1d5db;
          color: #6b7280;
          cursor: not-allowed;
        }
        .export-buttonPDFNew-icon {
          font-size: 18px;
        }
      `}</style>

      <button
        onClick={handleExportGuestsPDF}
        disabled={loading || guests.length === 0}
        className={`export-buttonPDFNew ${guests.length > 0 ? "enabled" : "disabled"}`}
      >
        {loading ? (
          language === "pt" ? "A gerar PDF..." : "Generating PDF..."
        ) : (
          <>
            <FaFilePdf className="export-buttonPDFNew-icon" /> {text}
          </>
        )}
      </button>
    </>
  );
}
