import { toast } from "react-hot-toast";
import { FaFileExcel } from "react-icons/fa";

export default function ExportGuestsExcel({ 
  guests, 
  loading, 
  setLoading, 
  filter,
  language = "pt"
}) {
  const isPT = language === "pt";

  const getButtonStyles = () => {
    switch (filter) {
      case "Confirmado":
        return {
          backgroundColor: "#16a34a",
          hoverBackgroundColor: "#15803d",
          text: isPT ? "Exportar Confirmados para Excel" : "Export Confirmed to Excel"
        };
      case "Rejeitado":
        return {
          backgroundColor: "#dc2626",
          hoverBackgroundColor: "#b91c1c",
          text: isPT ? "Exportar Rejeitados para Excel" : "Export Rejected to Excel"
        };
      case "Pendente":
        return {
          backgroundColor: "#E9BE5D",
          hoverBackgroundColor: "#d4a849",
          text: isPT ? "Exportar Pendentes para Excel" : "Export Pending to Excel"
        };
      case "Parcial":
        return {
          backgroundColor: "#8b5cf6",
          hoverBackgroundColor: "#7c3aed",
          text: isPT ? "Exportar Confirmações Parciais para Excel" : "Export Partial Confirmations to Excel"
        };
      default:
        return {
          backgroundColor: "#000000",
          hoverBackgroundColor: "#333333",
          text: isPT ? "Exportar Todos para Excel" : "Export All to Excel"
        };
    }
  };

  const { backgroundColor, hoverBackgroundColor, text } = getButtonStyles();

  const handleExportToExcel = async () => {
    if (!guests || guests.length === 0) {
      toast(isPT ? "Não há convidados para exportar." : "No guests to export.");
      return;
    }

    setLoading(true);

    try {
      const XLSX = await import("xlsx");
      // Preparar dados para Excel - Cabeçalhos fixos em Português
      const excelData = guests.map(guest => ({
        "Nome": guest.nome || "",
        "Contacto": guest.contacto || "",
        "Contactos_Adicionais": (guest.contactos_extra || []).join("; "),
        "No_Convidados": guest.validade || 1,
        "Mesa": guest.mesa_name || ""
      }));

      // Criar worksheet
      const ws = XLSX.utils.json_to_sheet(excelData);

      // Ajustar largura das colunas
      ws['!cols'] = [
        { wch: 35 }, // Nome
        { wch: 18 }, // Contacto
        { wch: 30 }, // Contactos_Adicionais
        { wch: 12 }, // Validade
        { wch: 25 }  // Mesa
      ];

      // Criar workbook
      const wb = XLSX.utils.book_new();
      XLSX.utils.book_append_sheet(wb, ws, "Convidados");

      // Gerar e baixar arquivo
      const fileName = `lista_convidados_${filter || "Todos"}.xlsx`;
      XLSX.writeFile(wb, fileName);

      toast.success(isPT ? "Lista exportada para Excel com sucesso!" : "Guest list exported to Excel successfully!");
    } catch (error) {
      console.error("Erro ao exportar Excel:", error);
      toast.error(isPT ? "Erro ao gerar arquivo Excel." : "Error generating Excel file.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <>
      <style>{`
        .export-buttonExcel {
          display: flex;
          align-items: center;
          width: max-content;
          margin-left: auto;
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
        .export-buttonExcel.enabled:hover {
          background-color: ${hoverBackgroundColor};
          transform: scale(1.05);
        }
        .export-buttonExcel.enabled:active {
          transform: scale(0.95);
        }
        .export-buttonExcel.disabled {
          background-color: #d1d5db;
          color: #6b7280;
          cursor: not-allowed;
        }
        .export-buttonExcel-icon {
          font-size: 19px;
        }
      `}</style>

      <button
        onClick={handleExportToExcel}
        disabled={loading || !guests || guests.length === 0}
        className={`export-buttonExcel ${guests && guests.length > 0 ? "enabled" : "disabled"}`}
      >
        {loading ? (
          isPT?"Processando":"Processing"
        ) : (
          <>
            <FaFileExcel className="export-buttonExcel-icon" /> 
            {text}
          </>
        )}
      </button>
    </>
  );
}