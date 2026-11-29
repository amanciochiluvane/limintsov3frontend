import { useState, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { FaFilePdf } from "react-icons/fa";
import { toast } from "react-toastify";
import logo from "/logo.png";
import "./GuestRestrictions.css";

const GuestRestrictions = ({ eventoId, guests, loading, setLoading, isDiamondPackage,language }) => {
  const [restrictedGuests, setRestrictedGuests] = useState([]);
  const [showTable, setShowTable] = useState(false);
  const [currentPage, setCurrentPage] = useState(1);
  const guestsPerPage = 10;

  const t = {
    title:           language === "pt" ? "Convidados com Restrições Alimentares"                  : "Guests with Dietary Restrictions",
    subtitle:        language === "pt" ? "Lista de convidados com restrições alimentares registradas" : "List of guests with registered dietary restrictions",
    showTable:       language === "pt" ? "Mostrar Convidados com Restrição Alimentar"             : "Show Guests with Dietary Restrictions",
    hideTable:       language === "pt" ? "Ocultar Convidados com Restrição Alimentar"             : "Hide Guests with Dietary Restrictions",
    exportPdf:       language === "pt" ? "Exportar Lista para PDF"                                : "Export List to PDF",
    loading:         language === "pt" ? "Carregando..."                                          : "Loading...",
    loadingGuests:   language === "pt" ? "Carregando convidados..."                               : "Loading guests...",
    colName:         language === "pt" ? "Nome"                                                   : "Name",
    colFood:         language === "pt" ? "Alimentos Restritos"                                    : "Restricted Foods",
    colSuggestion:   language === "pt" ? "Sugestão Gastronômica"                                  : "Gastronomic Suggestion",
    noResults:       language === "pt" ? "Nenhum convidado com restrições alimentares encontrado" : "No guests with dietary restrictions found",
    toastEmpty:      language === "pt" ? "Não há convidados com restrições alimentares para exportar." : "No guests with dietary restrictions to export.",
    toastSuccess:    language === "pt" ? "Lista exportada para PDF com sucesso!"                  : "List exported to PDF successfully!",
    toastLogoError:  language === "pt" ? "Erro ao carregar o logo para o PDF."                    : "Error loading logo for PDF.",
    toastPdfError:   language === "pt" ? "Erro ao gerar PDF."                                     : "Error generating PDF.",
    pdfTitle:        language === "pt" ? "Convidados com Restrições Alimentares"                  : "Guests with Dietary Restrictions",
    pdfDate:         language === "pt" ? "Data de Geração"                                        : "Generated on",
    pdfColName:      language === "pt" ? "Nome"                                                   : "Name",
    pdfColFood:      language === "pt" ? "Alimentos Restritos"                                    : "Restricted Foods",
    pdfColMenu:      language === "pt" ? "Sugestão de Menu"                                       : "Menu Suggestion",
    pdfPage:         (i, total) => language === "pt" ? `Página ${i} de ${total}` : `Page ${i} of ${total}`,
  };

  useEffect(() => {
    const filteredGuests = guests.filter(guest => guest.restricao_alimentar === true);
    setRestrictedGuests(filteredGuests);
    setCurrentPage(1);
  }, [guests]);

  const indexOfLastGuest = currentPage * guestsPerPage;
  const indexOfFirstGuest = indexOfLastGuest - guestsPerPage;
  const currentGuests = restrictedGuests.slice(indexOfFirstGuest, indexOfLastGuest);
  const totalPages = Math.ceil(restrictedGuests.length / guestsPerPage);

  const handleNextPage = () => {
    if (currentPage < totalPages) {
      setCurrentPage(currentPage + 1);
    }
  };

  const handlePrevPage = () => {
    if (currentPage > 1) {
      setCurrentPage(currentPage - 1);
    }
  };

  const handleExportRestrictedGuestsPDF = async () => {
    if (restrictedGuests.length === 0) {
      toast.info(t.toastEmpty);
      return;
    }

    setLoading(true);

    try {
      const { jsPDF } = await import("jspdf");
      await import("jspdf-autotable");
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
      const marginRight = 15;

      getBase64Image(logo)
        .then((base64Logo) => {
          doc.addImage(base64Logo, "PNG", marginLeft, 15, 39, 16);
          doc.setFontSize(18);
          doc.setFont("helvetica", "bold");
          doc.setTextColor(40, 40, 40);
           doc.text(t.pdfTitle, 105, 40, { align: "center" });
       

          

          doc.setFontSize(10);
          doc.setFont("helvetica", "normal");
          doc.text(`${t.pdfDate}: ${new Date().toLocaleDateString(language === "pt" ? "pt-BR" : "en-GB")}`, marginLeft, 50);

          const tableData = restrictedGuests.map((guest) => {
            const row = [guest.nome || "-", guest.alimentos || "-"];
        
              row.push(guest.sugestao_gastronomica || "-");
            
            return row;
          });

         const columns = [t.pdfColName, t.pdfColFood];
           columns.push(t.pdfColMenu);

          doc.autoTable({
            startY: 60,
            head: [columns],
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
              2:  {cellWidth: "auto"} ,
            },
          });

          const pageCount = doc.internal.getNumberOfPages();
          for (let i = 1; i <= pageCount; i++) {
            doc.setPage(i);
            doc.setFontSize(8);
            doc.setTextColor(100, 100, 100);
            doc.text(t.pdfPage(i, pageCount), 195, 287, { align: "right" });
          }

          doc.save("convidados_restricoes_alimentares.pdf");
          toast.success(t.toastSuccess);
        })
        .catch((error) => {
          toast.error(t.toastLogoError);
          console.error("Erro ao carregar logo:", error);
        })
        .finally(() => {
          setLoading(false);
        });
    } catch (error) {
      toast.error(t.toastPdfError);
      console.error("Erro ao gerar PDF:", error);
      setLoading(false);
    }
  };

  return (
    <motion.section 
      className="guest-restrictions-section"
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: 0.3, duration: 0.5 }}
    >
      <div className="guest-restrictions-container">
         <h2>{t.title}</h2>
        <p>{t.subtitle}</p>

        <motion.button
          className="toggle-table-button"
          onClick={() => setShowTable(!showTable)}
          whileHover={{ scale: 1.05 }}
          whileTap={{ scale: 0.95 }}
        >
          {showTable ? t.hideTable : t.showTable}
        </motion.button>

        <motion.button
          onClick={handleExportRestrictedGuestsPDF}
          disabled={loading || restrictedGuests.length === 0}
          className={`export-button2 ${restrictedGuests.length > 0 ? "enabled" : "disabled"}`}
          whileHover={{ scale: restrictedGuests.length > 0 ? 1.05 : 1 }}
          whileTap={{ scale: restrictedGuests.length > 0 ? 0.95 : 1 }}
        >
          {loading ? t.loading : <><FaFilePdf /> {t.exportPdf}</>}
        </motion.button>

        <AnimatePresence>
          {showTable && (
            <motion.div
              className="table-wrapper"
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: "auto" }}
              exit={{ opacity: 0, height: 0 }}
              transition={{ duration: 0.3 }}
            >
              {loading ? (
                <motion.div 
                  className="loading" 
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                >
                  <div className="loading-spinner"></div>
                       {t.loadingGuests}
                </motion.div>
              ) : (
                <>
                  <table className="guest-table">
                    <thead>
                      <tr>
                         <th>{t.colName}</th>
        <th>{t.colFood}</th>
         <th>{t.colSuggestion}</th>
                      </tr>
                    </thead>
                    <tbody>
                      <AnimatePresence>
                        {currentGuests.length > 0 ? (
                          currentGuests.map((guest) => (
                            <motion.tr
                              key={guest.id}
                              initial={{ opacity: 0, height: 0 }}
                              animate={{ opacity: 1, height: "auto" }}
                              exit={{ opacity: 0, height: 0 }}
                              transition={{ duration: 0.3 }}
                            >
                              <td>{guest.nome}</td>
                              <td>{guest.alimentos || '-'}</td>
                              <td>{guest.sugestao_gastronomica || '-'}</td>
                            </motion.tr>
                          ))
                        ) : (
                          <motion.tr
                            initial={{ opacity: 0 }}
                            animate={{ opacity: 1 }}
                            exit={{ opacity: 0 }}
                          >
                            <td colSpan={3} className="no-results">
                              {t.noResults}
                            </td>
                          </motion.tr>
                        )}
                      </AnimatePresence>
                    </tbody>
                  </table>

                  {restrictedGuests.length > guestsPerPage && (
                    <motion.div 
                      className="pagination"
                      initial={{ opacity: 0 }}
                      animate={{ opacity: 1 }}
                      transition={{ delay: 0.3 }}
                    >
                      <motion.button
                        className={`page-btn ${currentPage === 1 ? 'disabled' : ''}`}
                        onClick={handlePrevPage}
                        disabled={currentPage === 1}
                        whileHover={{ scale: currentPage === 1 ? 1 : 1.1 }}
                        whileTap={{ scale: currentPage === 1 ? 1 : 0.9 }}
                      >
                        «
                      </motion.button>
                      {Array.from({ length: totalPages }, (_, i) => i + 1).map((page) => (
                        <motion.button
                          key={page}
                          className={`page-btn ${currentPage === page ? 'active' : ''}`}
                          onClick={() => setCurrentPage(page)}
                          whileHover={{ scale: 1.1 }}
                          whileTap={{ scale: 0.9 }}
                        >
                          {page}
                        </motion.button>
                      ))}
                      <motion.button
                        className={`page-btn ${currentPage === totalPages ? 'disabled' : ''}`}
                        onClick={handleNextPage}
                        disabled={currentPage === totalPages}
                        whileHover={{ scale: currentPage === totalPages ? 1 : 1.1 }}
                        whileTap={{ scale: currentPage === totalPages ? 1 : 0.9 }}
                      >
                        »
                      </motion.button>
                    </motion.div>
                  )}
                </>
              )}
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </motion.section>
  );
};

export default GuestRestrictions;