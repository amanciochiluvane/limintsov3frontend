import { useState,useEffect } from "react";
import { useEventoConvite } from "../../../../hooks/useEventoConvite";
import LimintsoQRBlock from "../../Componentes/LimintsoQRBlock/LimintsoQRBlock";


import CountdownBonito from "../../Componentes/CountdownBonito/CountdownBonito";
import ConfirmacaoConvite from "../../Componentes/ConfirmacaoConvinte/ConfirmacaoConvite";
import Felicitacoes from "../../Componentes/Felicitacoes/Felicitacoes";

import letter from "../../../../assets/letter.png"
import aneis from "../../../../assets/aneis.png"
import { useParams } from "react-router-dom";
import { GiFlowerPot, GiFlowerEmblem, GiRose } from "react-icons/gi";
import { GiPowerRing } from "react-icons/gi";

import { IoIosArrowDown } from "react-icons/io";
import FooterTemplate from "../../Componentes/FooterTemplates/FooterTemplate";
import PlayMusica from "../../../../components/PlayMusica/PlayMusica";

import "./CrystalV4.css"

export default function CrystalV4(){

          const [initialState, setInitialState] = useState(true);
            const [isMobile, setIsMobile] = useState(window.innerWidth <= 700);
            const [isTransitioning, setIsTransitioning] = useState(false);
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
        primary: "#E9BE5D",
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
               if (!isMobile) {
        return (
           <LimintsoQRBlock/>
        );
    }

            
    if (loading) return <p>Carregando convite...</p>;
    if (error) return <p>{error}</p>;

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

    function changeInitialState() {
        setInitialState(!initialState);
    }
  const formatarData = (dataEvento) => {
  const data = new Date(dataEvento);

  const dia = String(data.getUTCDate()).padStart(2, '0');
  const mes = String(data.getUTCMonth() + 1).padStart(2, '0');
  const ano = data.getUTCFullYear();

   return (
    <>
      {dia}
      <span className="data-dot">.</span>
      {mes}
      <span className="data-dot">.</span>
      {ano}
    </>
  );
};
    return(
        <div className="crystalV4">
 {initialState ? (
                <section
                    className="initialStateCrystalV4"
                >
                    <section style={{color:`${tema.primary}`, border:`3px solid ${tema.primary}`}}>
                        <CoroaFloral cor={tema.primary}>
                        <h2
                            id="noivosNameInitialStateV4"
                            style={{ color: tema.primary }}
                        >
                            {noivaName.primeiro_nome[0]}/{noivoName.primeiro_nome[0]}
                        </h2>
                        </CoroaFloral>


                         <img style={{backgroundColor: tema.primary, WebkitMask: `url(${letter}) no-repeat center`, mask: `url(${letter}) no-repeat center`, WebkitMaskSize: "contain", maskSize: "contain",}} src={letter} alt="" />
                        
                       
                        <span style={{color:`${tema.primary}`}}>{nomeConvidado}  </span>

                        <button onClick={changeInitialState} style={{backgroundColor:`${tema.primary}`}}>
                            Ver Convite
                        </button>
                    </section>
                </section>
            ) : ( <section className="contentCrystalPart2V4">
                <section className="contentCrystalPart2V4Part1"> 
                  <section className="IntrocontentCrystalPart2V4" >
                       <GiPowerRing size={90} color={tema.primary}/> 

                       <h2>Um Amor Icondicional</h2>
                       <p >{versiculos}</p>

                       <IoIosArrowDown size={40} style={{marginTop:"40px"}} color={tema.primary} className="iconDownCrystalV4"/>
                  </section>
                </section>

                  <section className="osNoivosSectionCrystalV4">
                                      <h2 style={{color:`${tema.primary}`,fontFamily: "Julius Sans One",textAlign:"center",fontWeight:"400",fontSize:"40px",marginBottom:"40px"}}>Com a benção de Deus, </h2>

                                      <p style={{textAlign:"center", fontFamily: "EB Garamond",fontSize:"20px",marginBottom:"20px",fontStyle:"italic"}}>E seus pais,</p>
                                     
                                          <p style={{textAlign:"center", fontFamily: "EB Garamond",fontSize:"17px",fontWeight:"700",textTransform:"uppercase"}} id="nomeDosPaisNoivaCrystalV4">{noivaName.nome_pai} <br /> {noivaName.nome_mae}</p>
                            
                  
                                      <div class="separador-noivosCrystalV3">
                                          <span style={{color:`${tema.primary}`,fontFamily: "EB Garamond"}}>&</span>
                                      </div>
                  
                  
                                      <p style={{textAlign:"center", fontFamily: "EB Garamond",fontSize:"17px",fontWeight:"700",textTransform:"uppercase"}} id="nomeDosPaisNoivaCrystalV4">{noivaName.nome_pai} <br /> {noivaName.nome_mae}</p>
                            

                                         <h2 style={{textAlign:"center",margin:"60px 0px",  fontSize:"45px",fontWeight:"500", fontFamily: "Parisienne, sans-serif"}} id="noivaNameSectionFirstCrystalV4">{noivaName.primeiro_nome || "Noiva"} & {noivoName.primeiro_nome || "Noiva"}</h2>
                  
                                    <p style={{textAlign:"center", fontFamily: "EB Garamond",fontSize:"20px",marginBottom:"20px",fontStyle:"italic"}}>têm a honra de convidá-lo(a) para assistir a celebração do seu enlace matrimonial.</p>
                                       </section>

                                                             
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
            style={{backgroundColor:`${tema.primary}`}}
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
              

                                       <section className="rsvpCrystalV3" style={{textAlign:"center",padding:"0px 20px"}}>
                        <h2 style={{color:`${tema.primary}`}}>R.S.V.P</h2>
                        <p>Caro(a),</p>
                        <ConfirmacaoConvite  fontFamily = 'Josefin Sans, sans-serif' color = '#000000' backgroundColor = '#ffffff'/>

                        <p>Nota: O convite não é transmissível</p>
                    </section>


                        <section className="felicitacoesCrystalV3"  >
                                                                <h2 style={{color:`${tema.primary}`}}>Felicitações</h2>
                                                                            
                                                                <Felicitacoes fontFamily = 'Josefin Sans, sans-serif' textColor = {tema.primary} textButtonColor = '#ffffff' />
                                        </section>

                                        <section className="countdownPartCrystalV3">
                                                                <h2 style={{color:`${tema.primary}`}}>Falta pouco...</h2>
                                        
                                                                <p style={{fontFamily: "EB Garamond, sans-serif",width:"60%",margin:"auto", marginBottom:"30px",fontSize:"22px",fontStyle:"italic"}}>A contagem decrescente já começou — falta pouco para celebrarmos juntos o nosso grande dia!</p>
                                                            
                                                             
                                                                <CountdownBonito dataEvento ={dataEvento} backgroundColor="#ffffff" textColor="#080808"/>
                                                             
                                                            </section>

                                                            <PlayMusica/>
                                                            <FooterTemplate/>

            </section>)}
        </div>
    )
}




const CoroaFloral = ({ children, cor }) => {
  const totalRosas = 12;
  const raio = 45;

  return (
    <div style={{ position: "relative",   width: "140px", height: "140px",
    margin: "0 auto",      // ← centra horizontalmente
    display: "block",}}>
  
      {Array.from({ length: totalRosas }).map((_, i) => {
        const angle = (360 / totalRosas) * i;
        return (
          <GiRose
            key={i}
            size={20}
            color={cor}
            style={{
              position: "absolute",
              top: "50%",
              left: "50%",
              transform: `
                rotate(${angle}deg)
                translate(${raio}px)
                rotate(-${angle}deg)
              `,
              transformOrigin: "center",
            }}
          />
        );
      })}

      {/* Conteúdo central */}
      <div
        style={{
          position: "absolute",
          top: "50%",
          left: "50%",
          transform: "translate(-50%, -50%)",
          textAlign: "center",
        }}
      >
        {children}
      </div>
    </div>
  );
};

