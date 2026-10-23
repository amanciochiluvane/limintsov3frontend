import { useState, useEffect } from "react";
import axios from "axios";

export function useEventoConvite(isMobile) {
    const [fotos, setFotos] = useState([]);
    const [noivoName, setNoivoName] = useState('');
    const [noivaName, setNoivaName] = useState('');
    const [dataEvento, setDataEvento] = useState('');
    const [musica, setMusica]=useState('');
    const [versiculos,setVersiculos]=useState('');
    const [nomeConvidado,setNomeConvidado]=useState('');
 
   const [programas, setProgramas] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");




    const fotosEmpty = [
        "https://cdn.sanity.io/images/lfzl4npu/production/6977e70d3a242fb42a9aa291f4cb0346a4352ae2-346x942.png?w=800",
        "https://cdn.sanity.io/images/lfzl4npu/production/1cd7f7bfced32aa0f06fe160ddb145f011e7041a-346x942.png?w=800",
        "https://cdn.sanity.io/images/lfzl4npu/production/0b14a2a900ad7b59969e8c01062368fc21ddca42-346x942.png?w=800",
        "https://cdn.sanity.io/images/lfzl4npu/production/89bac6ae959a1f03a219d727efc5c7657c3f5cc2-346x942.png?w=800",
        "https://cdn.sanity.io/images/lfzl4npu/production/c2bb4edba8e9053774043bcda54ef766c6289f01-346x942.png?w=800",
        "https://cdn.sanity.io/images/lfzl4npu/production/28b59f99cebd2bebb53a22a8daa8640c630e3096-346x942.png?w=800",
        "https://cdn.sanity.io/images/lfzl4npu/production/ec67edac662829d808e0481b1c42290a85366425-346x942.png?w=800",
        "https://cdn.sanity.io/images/lfzl4npu/production/f560da8fc3db2de2751155701d8aa071734a4c99-346x942.png?w=800",
        "https://cdn.sanity.io/images/lfzl4npu/production/e1bb0a326641690471f80c96b63069429f226aed-346x942.png?w=800",
        "https://cdn.sanity.io/images/lfzl4npu/production/8b00dcbfa85c086b11431dbb172aed28647204cf-346x942.png?w=800",
        "https://cdn.sanity.io/images/lfzl4npu/production/bd988bbc5586fdba2a218995773dec98e146deec-346x942.png?w=800",
        "https://cdn.sanity.io/images/lfzl4npu/production/bd988bbc5586fdba2a218995773dec98e146deec-346x942.png?w=800"

    ];

    useEffect(() => {
        if (!isMobile) return;
        const url = window.location.search; 
        const fixed = url.split('?').slice(1).join('?').replace('?token=', '&token=');
        const params = new URLSearchParams(fixed);
        const eventoId = params.get('id');
        const token = params.get('token');


        if (!eventoId) {
            setError('Evento não encontrado 😔');
            setLoading(false);
            return;
        }

        async function fetchEvento() {
            try {
                setLoading(true);

                const response = await axios.get(
                    `${import.meta.env.VITE_APP_BACKEND_URL}/api/eventos/${eventoId}`
                );

                if (!response.data?.success || !response.data?.data) {
                    throw new Error('Dados inválidos');
                }

                const evento = response.data.data;

            
                const galeriaFotosPosicionadas = evento.galeria_fotos_posicionadas;

                const fotosFinal = fotosEmpty.map((fotoDefault, index) => {
                    const fotoEvento = galeriaFotosPosicionadas?.[index];

                    return fotoEvento && fotoEvento.trim() !== ''
                        ? fotoEvento
                        : fotoDefault;
                });

                setFotos(fotosFinal);

                // 👰🤵 Nomes
                const protagonistas = evento.protagonistas || [];
                const noivo = protagonistas.find(p => p.tipo?.toLowerCase() === 'noivo');
                const noiva = protagonistas.find(p => p.tipo?.toLowerCase() === 'noiva');

                setNoivoName(noivo || '');
                setNoivaName(noiva|| '');
              

                // 📅 Data
                if (evento.data_evento) {
                   
                    setDataEvento(evento.data_evento);
                }

                //Musica
                setMusica(evento.musica_fundo);
                
               //
               setVersiculos(evento.versiculos);

               const lista = evento.programas_evento || [];

                const unicos = Array.from(
                new Map(lista.map((p) => [p.id, p])).values()
                );

                setProgramas(unicos);
        


            } catch (err) {
                setError(
                    err.response?.status === 404
                        ? 'Evento não encontrado 😔'
                        : 'Erro ao carregar evento'
                );
            } finally {
                setLoading(false);
            }
        }

        async function fetchConvidado(){

            try{
                const response = await axios.get(
                    `${import.meta.env.VITE_APP_BACKEND_URL}/api/convidados/verificar-convite/${token}`
                );

                if (!response.data) {
                    throw new Error('Dados inválidos');
                }
 
                setNomeConvidado(response.data.convidado.nome)
    }catch (err) {
                setError(
                    err.response?.status === 404
                        ? 'Erro 😔'
                        : 'Erro ao carregar Convidado'
                );
                console.error(err)
            } finally {
                setLoading(false);
            }

            
        }
           
        if (token) {
    fetchConvidado();
}
        fetchEvento();
    }, [isMobile]);

    return {
        fotos,        
        noivoName,
        noivaName,
        dataEvento,
        nomeConvidado,
        versiculos,
        programas,
        loading,
        musica,
        error,

    };
}
