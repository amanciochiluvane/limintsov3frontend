import { useState, useEffect } from "react";
import axios from "axios";
import { toast, ToastContainer } from "react-toastify";
import "react-toastify/dist/ReactToastify.css";
import "./DetalhesCasamento.css";

export default function DetalhesEvento() {

  const [loading, setLoading] = useState(false);
  const [previewLoading, setPreviewLoading] = useState(false);

  const [eventoId, setEventoId] = useState(null);
  const [pacoteId, setPacoteId] = useState(null);

  const [siteEvento, setSiteEvento] = useState("");
  const [selectedTemplateId, setSelectedTemplateId] = useState(null);

  const [templatesPorPacote, setTemplatesPorPacote] = useState({});

  const BACKEND_URL = import.meta.env.VITE_APP_BACKEND_URL;


  // Buscar dados do evento
  useEffect(() => {

    const fetchEventoDetails = async () => {

      try {

        setLoading(true);

        const token = sessionStorage.getItem("token");

        if (!token) {
          toast.error("Por favor faça login novamente");
          return;
        }

        const eventoResponse = await axios.get(
          `${BACKEND_URL}/api/eventos`,
          { headers: { Authorization: `Bearer ${token}` } }
        );

        if (eventoResponse.data) {

          const evento = eventoResponse.data;

          setEventoId(evento.id);
          setSiteEvento(evento.site_url || "");
          setPacoteId(evento.pacote_id);

        }

      } catch (error) {

        toast.error("Erro ao carregar detalhes do evento");
        console.error(error);

      } finally {

        setLoading(false);

      }

    };

    fetchEventoDetails();

  }, []);



  // Buscar templates da API
  useEffect(() => {

    const fetchTemplates = async () => {

      try {

        const token = sessionStorage.getItem("token");

           const response = await axios.get(
          `${BACKEND_URL}/api/admin/templates`,
          { headers: { Authorization: `Bearer ${token}` } }
        );

        const templates = response.data;

        const organizados = {};

        templates.forEach((template) => {

          const pacote = template.pacote_id;

          if (!organizados[pacote]) {
            organizados[pacote] = [];
          }

          organizados[pacote].push({

            id: template.id,

            nome: template.nome_do_template,

            showCase: template.showcase,

            original: `${template.base_url_template}/${template.nome_do_template}`,

            numeroFotos: template.numero_fotos,

            numeroCores: template.numero_cores_paleta,

            paletas: template.paletas_de_cores

          });

        });

        setTemplatesPorPacote(organizados);

      } catch (error) {

        console.error("Erro ao buscar templates:", error);
        toast.error("Erro ao carregar templates");

      }

    };

    fetchTemplates();

  }, []);



  const templatesDisponiveis = templatesPorPacote[pacoteId] || [];



  // Selecionar template
  const handleSelecionarTemplate = async (template) => {

    if (!eventoId) {
      toast.error("ID do evento não encontrado");
      return;
    }

    try {

      setPreviewLoading(true);

      const token = sessionStorage.getItem("token");

      const novoSiteUrl = `${template.original}?id=${eventoId}`;

      await axios.put(
        `${BACKEND_URL}/api/eventos/atualizar-site-url/${eventoId}`,
        { site_url: novoSiteUrl },
        { headers: { Authorization: `Bearer ${token}` } }
      );

      setSiteEvento(novoSiteUrl);
      setSelectedTemplateId(template.id);

    } catch (error) {

      console.error("Erro ao atualizar template:", error);
      toast.error("Não foi possível atualizar o template");

    }

  };



  if (loading) {

    return (
      <div className="loading-container">
        <p>Carregando...</p>
      </div>
    );

  }



  return (

    <div className="templatesMockup">

      <ToastContainer position="top-right" autoClose={4000} />

      <div className="container-principal">

      

        <div className="phone-mockup-wrapper">

          <div className="phone-frame">

            {siteEvento ? (

              <>
                <div className={`phone-loading-overlay ${!previewLoading ? "hidden" : ""}`}>
                  <div className="spinnerPhone"></div>
                </div>

                <iframe
                  key={siteEvento}
                  src={siteEvento}
                  title="Pré-visualização do site do evento"
                  className="phone-screen"
                  sandbox="allow-scripts allow-same-origin allow-forms allow-popups"
                  loading="lazy"
                  onLoad={() => setPreviewLoading(false)}
                />

              </>

            ) : (

              <div className="no-preview">
                <p>Nenhum site selecionado ainda</p>
              </div>

            )}

          </div>

        </div>




        <section style={{ margin: "auto" }}>

          <p style={{ marginBottom: "20px" }}>
            Selecione dentre os Templates abaixo
          </p>

          <div className="templates-grid">

            {templatesDisponiveis.length === 0 ? (

              <p>Nenhum template disponível para este pacote</p>
 
            ) : (

              templatesDisponiveis.map((template) => {

                const baseTemplateOriginal = `${template.original}?id=${eventoId}`;
                const baseSite = siteEvento ? siteEvento.split("/")[3] : null;
                
                const baseTemplate = baseTemplateOriginal
                  ? baseTemplateOriginal.split("/")[3]
                  : null;


                const isSelected =
                  baseSite && baseTemplate && baseSite === baseTemplate;

                return (

                  <div
                    key={template.id}
                    className={`template-card ${isSelected ? "selected" : ""}`}
                    onClick={() => handleSelecionarTemplate(template)}
                  >

                    <div className="preview-container">

                      {template.showCase ? (

                        <iframe
                          src={template.showCase}
                          title={`Preview ${template.nome}`}
                          className="template-iframe-preview"
                          sandbox="allow-scripts allow-same-origin allow-forms allow-popups"
                          loading="lazy"
                        />

                      ) : (

                        <div className="placeholder-thumbnail">
                          <span>Sem preview disponível</span>
                        </div>

                      )}

                    </div>

                  

                    {isSelected && (
                      <div className="selected-badge">
                        ✓ Selecionado
                      </div>
                    )}

                  </div>

                );

              })

            )}

          </div>

        </section>

      </div>

    </div>

  );

}