import "./crystalv14.css";
import { useState, useEffect } from "react";
import { useEventoConvite } from "../../../../hooks/useEventoConvite";
import iconMessage from "../../../../assets/icon-message.png"
import PlayMusica from "../../../../components/PlayMusica/PlayMusica";
import ConfirmacaoConvite from "../../Componentes/ConfirmacaoConvinte/ConfirmacaoConvite";
import Felicitacoes from "../../Componentes/Felicitacoes/Felicitacoes";
import CountdownBonito from "../../Componentes/CountdownBonito/CountdownBonito";

import LimintsoQRBlock from "../../Componentes/LimintsoQRBlock/LimintsoQRBlock";
import { useParams } from "react-router-dom";
import { color } from "framer-motion";
import FooterTemplate from "../../Componentes/FooterTemplates/FooterTemplate";

export default function Crystalv14() {
    const [initialState, setInitialState] = useState(true);
    const [isMobile, setIsMobile] = useState(window.innerWidth <= 700);
    const { paleta } = useParams();
  
     

  const paletas = {
  preta: {
    primary: "#000000",
    secondary: "#1A1A1A",
    background: "#dddddd",
    text: "#FFFFFF",
    accent: "#444444",
  },

  dourada: {
    primary: "#e9be5d",
    secondary: "#B8962E",
    background: "#fef4dd",
    text: "#ffffff",
    accent: "#E6C766",
  },

  rosa: {
    primary: "#E91E63",
    secondary: "#F48FB1",
    background: "#FFF0F5",
    text: "#ffffff",
    accent: "#FF6F91",
  },

  verde: {
    primary: "#5d6546",
    secondary: "#3b412c",
    background: "#faffe9",
    text: "#1B3A1B",
    accent: "#A5D6A7",
  },
};

 const tema = paletas[paleta]; 



useEffect(() => {
    document.documentElement.classList.add('hide-scrollbar');
    document.body.classList.add('hide-scrollbar');

    return () => {
      document.documentElement.classList.remove('hide-scrollbar');
      document.body.classList.remove('hide-scrollbar');
    };
  }, []);
    useEffect(() => {
        const handleResize = () => {
            setIsMobile(window.innerWidth <= 700);
        };
        window.addEventListener("resize", handleResize);
        return () => window.removeEventListener("resize", handleResize);
    }, []);

    
    const {
        fotos,
        noivoName,
        noivaName,
        dataEvento,
        nomeConvidado,
        versiculos,
        programas,
        loading,
        error,
    } = useEventoConvite(isMobile);

      
                const fotosPosicionadas = fotos.slice(1, 3).filter(foto => foto && foto.trim());
                let index = 0;
                function trocarBackground() {
                    const dynamicBG = document.querySelector('.dynamic-bg');
                    
                    if(dynamicBG){
                         dynamicBG.style.backgroundImage = `url('${fotosPosicionadas[index]}')`;
                    }
                    index = (index + 1) % fotosPosicionadas.length;
                   
                }

                trocarBackground(); 
               
                setInterval(trocarBackground, 5000);

    function changeInitialState() {
        setInitialState(!initialState);
    }

    if (!isMobile) {
        return (
           <LimintsoQRBlock/>
        );
    }

    function formatarData(data){
       const date = new Date(data);
       const dataFormatada = date.toLocaleDateString('pt-PT', {
                        day: 'numeric',
                        month: 'long',
                        year: 'numeric',
                        timeZone: 'UTC',
                    });
      return dataFormatada;
    }
    

    
  function formatarDataComSemana(dataStr) {
    if (!dataStr) return "Data não informada";

    const date = new Date(dataStr);
    if (isNaN(date.getTime())) return "Data inválida";

    const options = {
      day: "numeric",
      month: "long",
      year: "numeric",
      timeZone: "UTC",
    };

    let dataBonita = date.toLocaleDateString("pt-PT", options);
    dataBonita = dataBonita.replace(/^\w/, (c) => c.toUpperCase());

    const diasSemana = [
      "Domingo",
      "Segunda-feira",
      "Terça-feira",
      "Quarta-feira",
      "Quinta-feira",
      "Sexta-feira",
      "Sábado",
    ];

    return `${diasSemana[date.getDay()]},\n${dataBonita}`;
  }

    if (loading) return <p>Carregando convite...</p>;
    if (error) return <p>{error}</p>;

    return (
        <div className="crystalv1">
            {initialState ? (
                <section
                    className="initialStateCrystalV1"
                    style={{
                        backgroundImage: `url(${fotos[0]})`,
                        backgroundSize: 'cover',
                        backgroundPosition: 'center',
                        backgroundRepeat: 'no-repeat',
                    }}
                >
                    <section>
                        <p className="tituloInitialStateV1">
                            Celebração especial da união matrimonial de
                        </p>

                        <h2 id="noivosNameInitialStateV1">
                            {noivaName.primeiro_nome} & {noivoName.primeiro_nome}
                        </h2>

                        <p className="dataEventoInitialStateV1">
                            {formatarData(dataEvento)}
                        </p>

                        <button onClick={changeInitialState}>
                            Ver Convite
                        </button>
                    </section>
                </section>
            ) : (
              
                <section className="contentCrystalPart2V1">
                    <div className="dynamic-bg">
                        <section>
                            <img src={iconMessage} alt="" />
                            <p>Bem-vindo(a)</p>
                            <span>{nomeConvidado}</span>
                             <div className="scroll-indicator">
                            <div className="mouse">
                                <div className="wheel" />
                            </div>
                            <div className="arrow" />
                            </div>
                        </section>
                    </div>
                    <div id="versiculo" style={{ textAlign: "center",
                    padding: "80px 30px",
                    fontSize: "17px",
                    whiteSpace: "pre-wrap",
                    color:"#868686",
                    fontWeight:"600",
                    lineHeight:'1.75'}}>
                    {versiculos?versiculos:"Versiculo/Frase aqui"}
                    </div>

                        <div className="galeria-fotos-container">

                        <div
                        id="masonryGrid"
                        className={`masonry-grid ${fotos.length ? "loaded" : ""}`}
                        >
                        {fotos.slice(3, 7).map((foto, index) => (
                            <div key={index} className="masonry-item">
                            <img
                                src={foto}
                                alt={`Foto da galeria ${index + 1}`}
                            />

                         
                            {index === 2 && (
                                <div className="iniciais-overlay">
                                { noivaName.primeiro_nome[0]}{noivoName.primeiro_nome[0]}
                                </div>
                            )}
                            </div>
                        ))}
                        </div>
                    
                    </div>

                    <section className="osNoivosSectionCrystalV1" style={{backgroundColor:`${tema.background}`}}>
                    <h2 style={{color:`${tema.primary}`}}>Os Noivos</h2>
                    <div className="protagonista-sectionCrystalV1">
                        <h2 id="noivaNameSectionFirstCrystalV1" >{noivaName.primeiro_nome || "Noiva"}</h2>
                        <h2 id="noivaNameSectionLastCrystalV1">{noivaName.ultimo_nome || 'Apelido'}</h2>
                        <p id="nomeDosPaisNoivaCrystalV1">Filha de {noivaName.nome_pai} & {noivaName.nome_mae}</p>
                        <blockquote id="declaracaodaNoivaCrystalV1" className="declaracaoCrystalV1" style={{
      "--primary-color": tema.primary,
    }}>
                            {noivaName.declaracao || "Declaração da noiva"}
                        </blockquote>
                    </div>


                    <div class="separador-noivosCrystalV1">
                        <span style={{color:`${tema.primary}`}}>&</span>
                    </div>


                    <div className="protagonista-sectionCrystalV1">
                        <h2 id="noivoNameSectionFirstCrystalV1" >{noivoName.primeiro_nome || "Noivo"}</h2>
                        <h2 id="noivoNameSectionLastCrystalV1">{noivoName.ultimo_nome || "Apelido"}</h2>
                        <p id="nomeDosPaisNoivoCrystalV1">Filho de {noivoName.nome_pai} & {noivoName.nome_mae}</p>
                        <blockquote id="declaracaodoNoivoCrystalV1" className="declaracaoCrystalV1" style={{
      "--primary-color": tema.primary,
    }}>
                            {noivoName.declaracao || "Declaração do noivo"}
                        </blockquote>
                    </div>

                    </section>

                    <div className="TextPromoCrystalV1">
                        <p>Venha juntar-se a nós e ajudar-nos a celebrar em dose dupla de acordo com a agenda abaixo:</p>
                    </div>

                        <div className="programas-sectionCrystalV1">
      {programas.map((programa) => {
        let hora = null;
        if (programa.hora_programa) {
          hora = programa.hora_programa
            .split(".")[0]
            .split(":")
            .slice(0, 2)
            .join(":");
        }

        const temMapa =
          programa.latitude &&
          programa.longitude &&
          !isNaN(programa.latitude) &&
          !isNaN(programa.longitude);

        return (
          <div
            key={programa.id}
            className="programa-cardCrystalV1"
            style={{
              backgroundImage: fotos? `url('${fotos[7]}')` : undefined,
            }}
          >
            <section>
              <div
                className="programa-dataCrystalV1"
                dangerouslySetInnerHTML={{
                  __html: formatarDataComSemana(programa.data_programa).replace(
                    "\n",
                    "<br />"
                  ),
                }}
              />

              <section style={{ marginTop: 50 }}>
                <div className="dividerProgramaCrystalV1" />
                <div className="dividerProgramaCrystalV1" />

                <h3 className="programa-tituloCrystalV1">
                  {programa.tipo_programa || "Programa"}
                </h3>

                {hora && <div className="programa-horaCrystalV1">{hora}</div>}

                <div className="linha-icon-horaCrystalV1">
                  <div className="linhaCrystalV1" />
                  <svg
                    className="iconhotelCrystalV1"
                    viewBox="0 0 576 512"
                    xmlns="http://www.w3.org/2000/svg"
                  >
                    <path d="M560 64H16v32h16v384H16v32h240v-80h64v80h240v-32h-16V96h16z" />
                  </svg>
                  <div className="linhaCrystalV1" />
                </div>

                <div className="programa-localCrystalV1">
                  {programa.local_programa || "Local não informado"}
                </div>

                {temMapa ? (
                  <a
                    className="btn-mapaCrystalV1"
                    href={`https://www.google.com/maps/search/?api=1&query=${programa.latitude},${programa.longitude}`}
                    target="_blank"
                    rel="noopener noreferrer"
                  >
                    Direcções
                  </a>
                ):(<></>)}
              </section>
            </section>
          </div>
        );
      })}
    </div>

      <section className="rsvpPartCrystalV1">
        <h2>R.S.V.P</h2>
         <p>Caro(a),</p>
         <ConfirmacaoConvite  fontFamily = 'Josefin Sans, sans-serif' color = '#000000' backgroundColor = '#ffffff'/>

        <p>Nota: O convite não é transmissível</p>

            <h2 style={{marginTop:"60px"}}>Felicitações</h2>
            
        <Felicitacoes fontFamily = 'Josefin Sans, sans-serif' textColor = {tema.primary} textButtonColor = '#ffffff' />
      </section>

      <section className="countdownPartCrystalV1">
         <section>
             <img src={fotos[8]} alt="" />

             <h2>Só mais alguns dias...</h2>

             <p style={{lineHeight:"1.25"}}>O tempo está passando, mal podemos esperar para estar convosco, nossa família e amigos no nosso dia muito especial.</p>

              <CountdownBonito dataEvento ={dataEvento} backgroundColor={tema.primary} textColor={tema.text}/>
         </section>

        <p style={{fontFamily: "Josefin Sans, sans-serif", padding:"80px 40px", textAlign:"center", fontSize:"22px",lineHeight:"1.35",fontWeight:"400"}}>Estamos ansiosos para recebê-lo no dia do nosso casamento.</p>

        <p style={{fontFamily: "Josefin Sans, sans-serif", padding:"00px 40px", paddingBottom:"60px", textAlign:"center", fontSize:"22px",lineHeight:"1.35",fontWeight:"400"}}>Com Amor,</p>

       <p style={{fontFamily: "Helmwick Regular, sans-serif", textAlign:"center",fontSize:"34px"}} >{noivaName.primeiro_nome} & {noivoName.primeiro_nome}</p> 
       
      </section>

      <FooterTemplate/>
                    <PlayMusica/>
                </section>
            )}
        </div>
    );
}







