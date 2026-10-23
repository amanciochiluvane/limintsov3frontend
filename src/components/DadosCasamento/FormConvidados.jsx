import { useState } from "react";
import axios from "axios";
import { toast } from "react-toastify";
import { FaFileExcel, FaFileCsv } from "react-icons/fa";
import * as XLSX from 'xlsx';
import templateUrl from "../Convidados/lista-convidados-limintso.xlsx?url";
import "./FormConvidados.css"

export default function FormConvidados({ onSuccess }) {
  const [loading, setLoading] = useState(false);
  const [file, setFile] = useState(null);
  const [fileName, setFileName] = useState('');
  const [fileType, setFileType] = useState('');
  const [uploadProgress, setUploadProgress] = useState(0);
  const [showManualForm, setShowManualForm] = useState(false);
  const [newGuest, setNewGuest] = useState({
    nome: "",
    contacto: "",
    email: "",
    mesa: "",
    validade: "1",
    status: "Pendente"
  });
  const token = sessionStorage.getItem("token");

  // Função para verificar duplicatas no backend
  const checkDuplicateGuest = async (nome, contacto, eventoId) => {
    try {
      const response = await axios.get(
        `${import.meta.env.VITE_APP_BACKEND_URL}/api/convidados/${eventoId}`,
        {
          headers: { Authorization: `Bearer ${token}` }
        }
      );
      const existingGuests = response.data;
      return existingGuests.some(
        guest => 
          guest.nome.toLowerCase() === nome.toLowerCase() || 
          guest.contacto === contacto
      );
    } catch (error) {
      console.error('Erro ao verificar duplicatas:', error);
      toast.error('Erro ao verificar convidados existentes');
      return false;
    }
  };

  const handleFileChange = (e) => {
    const selectedFile = e.target.files[0];
    if (!selectedFile) return;

    const fileExt = selectedFile.name.split('.').pop().toLowerCase();
    if (fileExt !== 'csv' && fileExt !== 'xlsx') {
      toast.error('Por favor, selecione um arquivo CSV ou XLSX');
      return;
    }

    setFile(selectedFile);
    setFileName(selectedFile.name);
    setFileType(fileExt);
  };

  const processExcelFile = (data) => {
    try {
      const workbook = XLSX.read(data, { type: 'array' });
      const firstSheetName = workbook.SheetNames[0];
      const worksheet = workbook.Sheets[firstSheetName];
      return XLSX.utils.sheet_to_json(worksheet);
    } catch (error) {
      toast.error('Erro ao processar arquivo Excel');
      console.error('Erro ao processar Excel:', error);
      return null;
    }
  };

  const processCSVFile = (data) => {
    try {
      const workbook = XLSX.read(data, { type: 'string' });
      const firstSheetName = workbook.SheetNames[0];
      const worksheet = workbook.Sheets[firstSheetName];
      return XLSX.utils.sheet_to_json(worksheet);
    } catch (error) {
      toast.error('Erro ao processar arquivo CSV');
      console.error('Erro ao processar CSV:', error);
      return null;
    }
  };

  const handleUpload = async () => {
    if (!file) {
      toast.warning('Por favor, selecione um arquivo');
      return;
    }

    setLoading(true);
    setUploadProgress(0);

    try {
      const fileReader = new FileReader();
      
      await new Promise((resolve, reject) => {
        fileReader.onload = async (e) => {
          try {
            const data = e.target.result;
            let jsonData = [];

            if (fileType === 'xlsx') {
              jsonData = processExcelFile(data);
            } else if (fileType === 'csv') {
              jsonData = processCSVFile(data);
            }

            if (!jsonData || jsonData.length === 0) {
              toast.error('Nenhum dado válido encontrado no arquivo');
              setLoading(false);
              return;
            }
      
            const formattedGuests = jsonData.map(item => ({
            
              nome: item.Nome || item.nome || '',
              contacto: item.Contacto || item.contacto || item.Telefone || item.telefone || '',
              email: item.Email || item.email || '',
              mesa: item.Mesa || item.mesa || '',
              validade: item.Validade || item.validade || item.No_Convidados|| '1',
              status: item.Status || item.status || 'Pendente'
            })).filter(guest => guest.nome && guest.contacto);

            if (formattedGuests.length === 0) {
              toast.error('Nenhum convidado válido encontrado (nome e contacto são obrigatórios)');
              setLoading(false);
              return;
            }

            const user = JSON.parse(sessionStorage.getItem('user'));
            const eventoResponse = await fetch(`${import.meta.env.VITE_APP_BACKEND_URL}/api/eventos`, {
              method: 'GET',
              headers: {
                'Authorization': `Bearer ${token}`,
                'Content-Type': 'application/json'
              }
            });

            if (!eventoResponse.ok) {
              throw new Error('Failed to fetch event');
            }

            const eventoData = await eventoResponse.json();
            const eventoId = eventoData.id;

            // Verificar duplicatas para cada convidado
            const duplicates = [];
            for (const guest of formattedGuests) {
              const isDuplicate = await checkDuplicateGuest(guest.nome, guest.contacto, eventoId);
              if (isDuplicate) {
                duplicates.push(guest.nome);
              }
            }

            if (duplicates.length > 0) {
              toast.error(`Os seguintes convidados já existem: ${duplicates.join(', ')}`);
              setLoading(false);
              return;
            }

            await axios.post(
              `${import.meta.env.VITE_APP_BACKEND_URL}/api/convidados/upload/${eventoId}`,
              {
                convidados: formattedGuests
              },
              {
                headers: { Authorization: `Bearer ${token}` },
                onUploadProgress: (progressEvent) => {
                  const progress = Math.round((progressEvent.loaded * 100) / progressEvent.total);
                  setUploadProgress(progress);
                }
              }
            );

            toast.success(`${formattedGuests.length} convidados adicionados com sucesso!`);
            onSuccess();
            setFile(null);
            setFileName('');
            setUploadProgress(0);
            resolve();
          } catch (error) {
            reject(error);
          }
        };

        fileReader.onerror = () => {
          reject(new Error('Erro ao ler o arquivo'));
        };

        if (fileType === 'xlsx') {
          fileReader.readAsArrayBuffer(file);
        } else {
          fileReader.readAsText(file);
        }
      });

    } catch (error) {
      console.error('Erro no upload:', error);
      toast.error('Erro ao enviar lista de convidados');
    } finally {
      setLoading(false); 
    }
  };

  const handleAddGuest = async () => {
    try {
      if (!newGuest.nome || !newGuest.contacto) {
        toast.warning("Preencha pelo menos nome e contacto");
        return;
      }

      setLoading(true);
      const user = JSON.parse(sessionStorage.getItem('user'));
      const eventoResponse = await fetch(`${import.meta.env.VITE_APP_BACKEND_URL}/api/eventos`, {
        method: 'GET',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        }
      });

      if (!eventoResponse.ok) {
        throw new Error('Failed to fetch event');
      }

      const eventoData = await eventoResponse.json();
      const eventoId = eventoData.id;

      // Verificar duplicatas para o convidado manual
      const isDuplicate = await checkDuplicateGuest(newGuest.nome, newGuest.contacto, eventoId);
      if (isDuplicate) {
        toast.error(`Convidado com nome "${newGuest.nome}" ou contacto "${newGuest.contacto}" já existe`);
        setLoading(false);
        return;
      }

      await axios.post(`${import.meta.env.VITE_APP_BACKEND_URL}/api/convidados/${eventoId}`, {
        ...newGuest
      }, {
        headers: { Authorization: `Bearer ${token}` }
      });
      
      toast.success("Convidado adicionado com sucesso!");
      onSuccess();
      setShowManualForm(false);
      setNewGuest({
        nome: "",
        contacto: "",
        email: "",
        mesa: "",
        validade: "1",
        status: "Pendente"
      });
    } catch (error) {
      toast.error("Erro ao adicionar convidado");
      console.error("Erro ao adicionar convidado:", error);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="form-popup-form">
      <h3>Adicionar Convidados</h3>
      
      {!showManualForm ? (
        <div className={`upload-section ${loading ? 'loading' : ''}`}>
          <div className="file-upload-container">
            <label htmlFor="file-upload" className="file-upload-label">
              {fileName ? (
                <>
                  {fileType === 'xlsx' ? <FaFileExcel size={24} /> : <FaFileCsv size={24} />}
                  <span>{fileName}</span>
                </>
              ) : (
                <span>Selecione um arquivo CSV ou Excel</span>
              )}
            </label>
            <input 
              id="file-upload"
              type="file" 
              accept=".csv, .xlsx" 
              onChange={handleFileChange}
              style={{ display: 'none' }}
              disabled={loading}
            />
          </div>

          <p style={{textAlign:"center"}}>Ou</p>

          <button 
            type="button"
            className="secondary-btn"
            onClick={() => setShowManualForm(true)}
            disabled={loading}
          >
            Adicionar Manualmente
          </button>

          {loading ? (
            <div className="loading-container">
              <div className="spinner"></div>
              <p>Processando arquivo... {uploadProgress > 0 ? `${uploadProgress}%` : ''}</p>
            </div>
          ) : uploadProgress > 0 && uploadProgress < 100 ? (
            <div className="progress-bar-container">
              <div 
                className="progress-bar" 
                style={{ width: `${uploadProgress}%` }}
              >
                {uploadProgress}%
              </div>
            </div>
          ) : null}

          <div className="upload-instructions">
            <h4>Instruções:</h4>
            <p>1. O arquivo deve ter na primeira linha colunas para: Nome, Contacto (obrigatórios)</p>
            <p>2. Colunas opcionais: Mesa, No. Convidados</p>
            <p>3. Formatos suportados: .csv, .xlsx</p>
            <p style={{color:"red"}}>Por favor, Não alterar o layout! </p>
            <a href={templateUrl} download>Baixar modelo</a>
          </div>

          <div className="form-actions">
            <button 
              type="button"
              onClick={handleUpload} 
              disabled={!file || loading}
              className="submit-btn"
            >
              {loading ? 'Processando...' : 'Enviar Lista'}
            </button>
          </div>
        </div>
      ) : (
        <>
          <div className="manual-form">
            <div className="form-group">
              <label>Nome Completo</label>
              <input 
                type="text" 
                value={newGuest.nome}
                onChange={(e) => setNewGuest({...newGuest, nome: e.target.value})}
                placeholder="Nome do convidado"
                required
                disabled={loading}
              />
            </div>
            
            <div className="form-group">
              <label>Contacto</label>
              <input 
                type="text" 
                value={newGuest.contacto}
                onChange={(e) => setNewGuest({...newGuest, contacto: e.target.value})}
                placeholder="Número de telefone"
                required
                disabled={loading}
              />
            </div>
            
            <div className="form-group">
              <label>Mesa</label>
              <input 
                type="text" 
                value={newGuest.mesa}
                onChange={(e) => setNewGuest({...newGuest, mesa: e.target.value})}
                placeholder="Mesa"
                disabled={loading}
              />
            </div>
            
            <div className="form-group">
              <label> No. Convidados</label>
              <input 
                type="number" 
                min="1"
                value={newGuest.validade}
                onChange={(e) => setNewGuest({...newGuest, validade: e.target.value})}
                required
                disabled={loading}
              />
            </div>
            
            <div className="form-actions">
              <button 
                type="button"
                className="secondary-btn"
                onClick={() => setShowManualForm(false)}
                disabled={loading}
              >
                Voltar
              </button>
              <button 
                type="button"
                onClick={handleAddGuest}
                disabled={loading}
                className="submit-btn"
              >
                {loading ? 'Salvando...' : 'Adicionar Convidado'}
              </button>
            </div>
          </div>
        </>
      )}
    </div>
  );
}