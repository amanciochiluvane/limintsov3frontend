import { useState } from "react";
import { toast } from "react-toastify";
import { FaFilePdf } from "react-icons/fa";
import { jsPDF } from "jspdf";
import "jspdf-autotable";
import logo from "/logo.png";

export default function ExportGuestsPDF({ guests,filteredGuests, tipoEvento, loading, setLoading, filter }) {
const getButtonStyles = () => {
  switch (filter) {
    case "Todos":
      return {
        backgroundColor: "#000000",
        hoverBackgroundColor: "#333333",
        text: "Exportar Lista de Todos para PDF",
        pdfTitle: "Lista de Convidados - Todos"
      };

    case "Confirmado":
      return {
        backgroundColor: "#16a34a",
        hoverBackgroundColor: "#15803d",
        text: "Exportar Lista de Confirmados para PDF",
        pdfTitle: "Lista de Convidados - Confirmados"
      };

    case "Rejeitado":
      return {
        backgroundColor: "#dc2626",
        hoverBackgroundColor: "#b91c1c",
        text: "Exportar Lista de Rejeitados para PDF",
        pdfTitle: "Lista de Convidados - Rejeitados"
      };

    case "Pendente":
      return {
        backgroundColor: "#E9BE5D",
        hoverBackgroundColor: "#d4a849",
        text: "Exportar Lista de Pendentes para PDF",
        pdfTitle: "Lista de Convidados - Pendentes"
      };

    case "Enviado":
      return {
        backgroundColor: "#1e40af", // Azul escuro
        hoverBackgroundColor: "#1e3a8a",
        text: "Exportar Lista de Convites Enviados (WhatsApp)",
        pdfTitle: "Lista de Convidados - Convites Enviados"
      };

    case "NaoEnviado":
      return {
        backgroundColor: "#6b7280", // Cinza
        hoverBackgroundColor: "#4b5563",
        text: "Exportar Lista de Convites Não Enviados",
        pdfTitle: "Lista de Convidados - Convites Não Enviados"
      };

    case "Sent":
      return {
        backgroundColor: "#2563eb", // Azul vibrante
        hoverBackgroundColor: "#1d4ed8",
        text: "Exportar Lista - Status WhatsApp: Enviado",
        pdfTitle: "Lista de Convidados - WhatsApp Enviado"
      };

    case "Delivered":
      return {
        backgroundColor: "#16a34a", // Verde
        hoverBackgroundColor: "#15803d",
        text: "Exportar Lista - WhatsApp Entregue",
        pdfTitle: "Lista de Convidados - WhatsApp Entregue"
      };

    case "Read":
      return {
        backgroundColor: "#7c3aed", // Roxo
        hoverBackgroundColor: "#6d28d9",
        text: "Exportar Lista - WhatsApp Lido",
        pdfTitle: "Lista de Convidados - WhatsApp Lido"
      };

    case "Failed":
      return {
        backgroundColor: "#dc2626", // Vermelho
        hoverBackgroundColor: "#b91c1c",
        text: "Exportar Lista - WhatsApp Falhou",
        pdfTitle: "Lista de Convidados - WhatsApp Falhou"
      };

    default:
      return {
        backgroundColor: "#000000",
        hoverBackgroundColor: "#333333",
        text: "Exportar Lista para PDF",
        pdfTitle: "Lista de Convidados"
      };
  }
};

  const { backgroundColor, hoverBackgroundColor, text, pdfTitle } = getButtonStyles();

  const handleExportGuestsPDF = () => {
    if (guests.length === 0) {
      toast.info("Não há convidados para exportar.");
      return;
    }

    setLoading(true);

    try {
      const getBase64Image = (imgUrl) => {
        return new Promise((resolve, reject) => {
          const img = new Image();
          img.crossOrigin = "Anonymous";
          img.src = imgUrl;
          img.onload = () => {
            const canvas = document.createElement("canvas");
            canvas.width = img.width;
            canvas.height = img.height;
            const ctx = canvas.getContext("2d");
            ctx.drawImage(img, 0, 0);
            const dataURL = canvas.toDataURL("image/png");
            resolve(dataURL);
          };
          img.onerror = () => {
            reject(new Error("Erro ao carregar o logo."));
          };
        });
      };

      const doc = new jsPDF({
        orientation: "portrait",
        unit: "mm",
        format: "a4",
      });

      const marginLeft = 15;
      const marginTop = 50;
      const marginRight = 15;

      getBase64Image(logo)
        .then((base64Logo) => {
          doc.addImage(base64Logo, "PNG", marginLeft, 15, 39, 16);
          doc.setFontSize(18);
          doc.setFont("helvetica", "bold");
          doc.setTextColor(40, 40, 40);
          doc.text(pdfTitle, 105, 40, { align: "center" });

          doc.setFontSize(10);
          doc.setFont("helvetica", "normal");
          doc.text(`Data de Geração: ${new Date().toLocaleDateString("pt-BR")}`, marginLeft, 50);

          // Agrupar e ordenar convidados por mesa
          const groupedGuests = {};
          guests.forEach((guest) => {
            const mesa = guest.mesa_name || "Sem Mesa";
            if (!groupedGuests[mesa]) {
              groupedGuests[mesa] = [];
            }
            groupedGuests[mesa].push(guest);
          });

          let startY = 60;

          // Iterar sobre cada grupo de mesa
          Object.keys(groupedGuests)
            .sort() // Ordenar mesas alfabeticamente
            .forEach((mesa) => {
              // Adicionar título da mesa
              doc.setFontSize(12);
              doc.setFont("helvetica", "bold");
              doc.setTextColor(40, 40, 40);
              doc.text(`Mesa: ${mesa}`, marginLeft, startY);
              startY += 7;

              // Preparar dados da tabela para a mesa atual
              const tableData = groupedGuests[mesa].map((guest) => [
                guest.nome || "-",
                guest.contacto || "-",
                guest.validade?.toString() || "-",
                guest.status || "-",
              ]);

              // Criar tabela para a mesa atual
              doc.autoTable({
                startY,
                head: [["Nome", "Telefone", " No. Convidados", "Status"]],
                body: tableData,
                theme: "striped",
                headStyles: {
                  fillColor: [233, 190, 93],
                  textColor: [255, 255, 255],
                  fontSize: 10,
                  fontStyle: "bold",
                  halign: "center",
                },
                bodyStyles: {
                  fontSize: 9,
                  halign: "center",
                  textColor: [40, 40, 40],
                },
                alternateRowStyles: {
                  fillColor: [245, 245, 245],
                },
                margin: { left: marginLeft, right: marginRight },
                styles: {
                  lineColor: [233, 190, 93],
                  lineWidth: 0.2,
                },
                columnStyles: {
                  0: { cellWidth: "auto" },
                  1: { cellWidth: "auto" },
                  2: { cellWidth: "auto" },
                  3: { cellWidth: "auto" },
                },
                didParseCell: (data) => {
                  if (data.column.index === 3) { // Coluna "Status"
                    const status = data.cell.text[0].toLowerCase();
                    if (status === "pendente") {
                      data.cell.styles.textColor = [233, 190, 93]; // #E9BE5D
                    } else if (status === "confirmado") {
                      data.cell.styles.textColor = [22, 163, 74]; // #16a34a
                    } else if (status === "rejeitado") {
                      data.cell.styles.textColor = [220, 38, 38]; // #dc2626
                    }
                  }
                },
              });

              // Atualizar startY para a próxima tabela
              startY = doc.lastAutoTable.finalY + 10;

              // Verificar se é necessário adicionar uma nova página
              if (startY > 250) {
                doc.addPage();
                startY = 20;
              }
            });

          // Adicionar numeração de páginas
          const pageCount = doc.internal.getNumberOfPages();
          for (let i = 1; i <= pageCount; i++) {
            doc.setPage(i);
            doc.setFontSize(8);
            doc.setTextColor(100, 100, 100);
            doc.text(`Página ${i} de ${pageCount}`, 195, 287, { align: "right" });
          }

          doc.save("lista_convidados.pdf");
          toast.success("Lista de convidados exportada para PDF com sucesso!");
        })
        .catch((error) => {
          toast.error("Erro ao carregar o logo para o PDF.");
          console.error("Erro ao carregar logo:", error);
        })
        .finally(() => {
          setLoading(false);
        });
    } catch (error) {
      toast.error("Erro ao gerar PDF da lista de convidados.");
      console.error("Erro ao gerar PDF:", error);
      setLoading(false);
    }
  };

  return (
    <>
      <style>
        {`
          .export-button {
            display: flex;
            align-items: center;
            gap: 8px;
            padding: 8px 16px;
            border-radius: 6px;
            border: none;
            font-size: 16px;
            transition: transform 0.2s ease, background-color 0.2s ease;
            cursor: pointer;
            margin-bottom: 20px;
            background-color: ${backgroundColor};
            color: white;
          }
          .export-button.enabled:hover {
            background-color: ${hoverBackgroundColor};
            transform: scale(1.05);
          }
          .export-button.enabled:active {
            transform: scale(0.95);
          }
          .export-button.disabled {
            background-color: #d1d5db; /* Cinza */
            color: #6b7280;
            cursor: not-allowed;
          }
          .export-button-icon {
            font-size: 18px;
          }
        `}
      </style>
      <button
        onClick={handleExportGuestsPDF}
        disabled={loading || guests.length === 0}
        className={`export-button ${guests.length > 0 ? "enabled" : "disabled"}`}
      >
        {loading ? (
          "Carregando..."
        ) : (
          <>
            <FaFilePdf className="export-button-icon" /> {text}
          </>
        )}
      </button>
    </>
  );
}