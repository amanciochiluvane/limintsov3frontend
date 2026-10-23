import { useState, useEffect, useRef } from "react";
import axios from "axios";
import { toast } from "react-toastify";

export default function FormVersiculos({ onSuccess }) {
  const [loading, setLoading] = useState(false);
  const [htmlVersiculo, setHtmlVersiculo] = useState(""); 
  const token = sessionStorage.getItem("token");

  const editorRef = useRef(null);

  const applyFormat = (command) => {
    document.execCommand(command, false, null);
    setHtmlVersiculo(editorRef.current.innerHTML); 
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      setLoading(true);

      const eventoResponse = await fetch(
        `${import.meta.env.VITE_APP_BACKEND_URL}/api/eventos`,
        {
          method: "GET",
          headers: {
            Authorization: `Bearer ${token}`,
            "Content-Type": "application/json",
          },
        }
      );

      if (!eventoResponse.ok) throw new Error("Failed to fetch event");

      const eventoData = await eventoResponse.json();

      await axios.patch(
        `${import.meta.env.VITE_APP_BACKEND_URL}/api/eventos/${eventoData.id}`,
        { versiculos: htmlVersiculo },
        { headers: { Authorization: `Bearer ${token}` } }
      );

      toast.success("Versículo salvo com sucesso!");
      onSuccess();
    } catch (error) {
      toast.error("Erro ao salvar versículo");
      console.error("Erro ao salvar versículo:", error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    const fetchEventDetails = async () => {
      try {
        setLoading(true);
        const eventoResponse = await fetch(
          `${import.meta.env.VITE_APP_BACKEND_URL}/api/eventos`,
          {
            method: "GET",
            headers: {
              Authorization: `Bearer ${token}`,
              "Content-Type": "application/json",
            },
          }
        );

        if (!eventoResponse.ok) throw new Error("Failed to fetch event");

        const eventoData = await eventoResponse.json();
        if (eventoData.versiculos && editorRef.current) {
          editorRef.current.innerHTML = eventoData.versiculos;
          setHtmlVersiculo(eventoData.versiculos);
        }
      } catch (error) {
        toast.error("Erro ao carregar versículo");
        console.error("Erro ao buscar versículo:", error);
      } finally {
        setLoading(false);
      }
    };

    fetchEventDetails();
  }, []);

  return (
    <form onSubmit={handleSubmit} className="form-popup-form">
      <h3>Versículos/Frases</h3>

      <div className="form-group11">
        <label>Versículo/Frase</label>

        <div className="editor-toolbar" style={{ marginBottom: "8px" }}>
          <button type="button" style={{backgroundColor:"#000",color:"#fff",fontWeight:"900",padding:"5px 10px",fontSize:"18px",border:"none",borderRadius:"5px",marginRight:"5px"}} onClick={() => applyFormat("bold")}>
            B
          </button>
          <button type="button" style={{backgroundColor:"#000",color:"#fff",fontStyle:"italic",padding:"5px 13px",fontSize:"18px",border:"none",borderRadius:"5px"}} onClick={() => applyFormat("italic")}>
            I
          </button>
        </div>

        <div
          ref={editorRef}
          contentEditable
          className="editor"
          style={{
            border: "1px solid #ccc",
            padding: "8px",
            minHeight: "80px",
            borderRadius: "4px",
          }}
          onInput={() => setHtmlVersiculo(editorRef.current.innerHTML)}
        ></div>
      </div>

      <div className="form-actions" style={{ marginTop: "10px" }}>
        <button type="submit" disabled={loading} className="submit-btn">
          {loading ? "Salvando..." : "Salvar Versículo"}
        </button>
      </div>
    </form>
  );
}
