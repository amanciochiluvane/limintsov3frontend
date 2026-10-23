import { useState,useEffect } from "react";
import { useEventoConvite } from "../../../../hooks/useEventoConvite";
import LimintsoQRBlock from "../../Componentes/LimintsoQRBlock/LimintsoQRBlock";
import iconMessage from "../../../../assets/icon-message.png"
import { FaHeart } from "react-icons/fa";
import CountdownBonito from "../../Componentes/CountdownBonito/CountdownBonito";
import ConfirmacaoConvite from "../../Componentes/ConfirmacaoConvinte/ConfirmacaoConvite";
import Felicitacoes from "../../Componentes/Felicitacoes/Felicitacoes";
import { FaInstagram } from "react-icons/fa"; 
import { FaTiktok } from "react-icons/fa";
import { FaWhatsapp } from "react-icons/fa";
import PlayMusica from "../../../../components/PlayMusica/PlayMusica";
import "./CrystalV3.css"

import { BsEnvelopePaper } from "react-icons/bs";
import letter from "../../../../assets/letter.png"
import aneis from "../../../../assets/aneis.png"
import bgFloresVerde from "../../../../assets/bgFloresVerde.jpg"
import bgFloresRosa from "../../../../assets/bgFloresRosa.png"
import bgFloresDourada from "../../../../assets/bgFloresDourada.png"
import bgFloresPreta from "../../../../assets/bgFloresPreta.png"
import { useParams } from "react-router-dom";
import FooterTemplate from "../../Componentes/FooterTemplates/FooterTemplate";


export default function CrystalV3(){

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
    bgimg: bgFloresPreta,
  },

  dourada: {
    primary: "#E9BE5D",
    secondary: "#B8962E",
    background: "#fef4dd",
    text: "#ffffff",
    accent: "#E6C766",
    bgimg:bgFloresDourada
  },

  rosa: {
    primary: "#E91E63",
    secondary: "#F48FB1",
    background: "#FFF0F5",
    text: "#ffffff",
    accent: "#FF6F91",
    bgimg:bgFloresRosa
  },

  verde: {
    primary: "#5d6546",
    secondary: "#3b412c",
    background: "#faffe9",
    text: "#1B3A1B",
    accent: "#A5D6A7",
    bgimg:bgFloresVerde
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
        <div className="crystalv3">
             {initialState ? (
                <section
                    className="initialStateCrystalV3"
                    style={{
                        backgroundImage: `url(${tema.bgimg})`,
                        backgroundSize: 'cover',
                        backgroundPosition: 'center',
                        backgroundRepeat: 'no-repeat',
                    }}
                >
                    <section style={{color:`${tema.primary}`, border:`3px solid ${tema.primary}`}}>
                        <p className="tituloInitialStateV3" style={{color:`${tema.primary}`}}>
                            A união matrimonial de
                        </p>

                        <h2 id="noivosNameInitialStateV3" style={{color:`${tema.primary}`}}>
                            {noivaName.primeiro_nome} & {noivoName.primeiro_nome}
                        </h2>

                        <p className="dataEventoInitialStateV3" style={{color:`${tema.primary}`}}>
                            {formatarData(dataEvento)}
                        </p>

                        <button onClick={changeInitialState} style={{backgroundColor:`${tema.primary}`}}>
                            Ver Convite
                        </button>
                    </section>
                </section>
            ) : ( <section className="contentCrystalPart2V3">
                        <div className="IntrocontentCrystalPart2V3" style={{border:`2px solid ${tema.primary}`}}>
                                                    <section>
                                                         <p className="tituloInitialStateV3" style={{color:`${tema.primary}`,marginTop:"160px"}}>
                                                        A união matrimonial de
                                                    </p>

                                                    <h2 id="noivosNameInitialStateV3" style={{color:`${tema.primary}`}}>
                                                        {noivaName.primeiro_nome} & {noivoName.primeiro_nome}
                                                    </h2>
                                                        
                                                         <img style={{backgroundColor: tema.primary, WebkitMask: `url(${letter}) no-repeat center`, mask: `url(${letter}) no-repeat center`, WebkitMaskSize: "contain", maskSize: "contain",}} src={letter} alt="" />

                                                         <div className="lineCrystalV3" style={{backgroundColor:`${tema.primary}`}}></div>
                                                       
                                                        <p className="IntrocontentCrystalPart2V3Welcome" style={{color:`${tema.primary}`}}>Bem-vindo(a)</p>
                                                        <span style={{color:`${tema.primary}`}}>{nomeConvidado}</span>
                                                         <div className="scroll-indicator" >
                                                        <div className="mouse" style={{border:`1px solid ${tema.primary}`}}>
                                                            <div className="wheel" style={{backgroundColor:`${tema.primary}`}} />
                                                        </div>
                                                        <div className="arrow" style={{
      "--primary-color": tema.primary,
    }} />
                                                        </div>
                                                    </section>
                                                </div>
                    <div className="versiculosPartCrystalV3" >
                        <img src={aneis} alt="" />

                        <h2 style={{color:`${tema.primary}`}}>Uma só carne...</h2>
                        <p style={{color:`${tema.primary}`}}>{versiculos}</p>
                    </div>

                    <section className="osNoivosSectionCrystalV3" style={{borderTop:`4px solid ${tema.primary}`}}>
                    <h2 style={{color:`${tema.primary}`}}>Os Noivos</h2>
                    <div className="protagonista-sectionCrystalV3" style={{color:`${tema.primary}`}}>
                        <h2 id="noivaNameSectionFirstCrystalV3">{noivaName.primeiro_nome || "Noiva"}</h2>
                        <h3>{noivaName.ultimo_nome || "Apelido"}</h3>
                        <p id="nomeDosPaisNoivaCrystalV3"><span style={{textDecoration:"underline"}}>Filha de</span> <br /> {noivaName.nome_pai} <br /> & <br /> {noivaName.nome_mae}</p>
                       
                    </div>


                    <div class="separador-noivosCrystalV3">
                        <span style={{color:`${tema.primary}`}}><FaHeart/></span>
                    </div>


                    <div className="protagonista-sectionCrystalV3" style={{color:`${tema.primary}`}}>
                        <h2 id="noivoNameSectionFirstCrystalV3">{noivoName.primeiro_nome || "Noivo"}</h2>
                        <h3>{noivoName.ultimo_nome || "Apelido"}</h3>
                        <p id="nomeDosPaisNoivoCrystalV3"><span style={{textDecoration:"underline"}}>Filho de</span> <br /> {noivoName.nome_pai} <br /> & <br /> {noivoName.nome_mae}</p>
                       
                    </div>


                  

                    </section>
                      <section className="programas-CrystalV3" style={{backgroundColor:`${tema.secondary}`}}>
                        <section>
                            <p style={{color:`${tema.primary}`}}>Gostávamos de convidá-lo(a) a comemorar esta data especial connosco. <br />Venha juntar-se a nós e ajudar-nos a celebrar o nosso enlace matrimonial de acordo com a agenda abaixo:</p>
                            
                                      <div className="programas-sectionCrystalV1" >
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
            className="programa-cardCrystalV1" id="programa-cardCrystalV3"
            style={{
                background:"#ffff",
                border:"none"
            }}
            
          >
            <section>
              <div
                className="programa-dataCrystalV1"
                style={{color:`${tema.primary}`}}
                dangerouslySetInnerHTML={{
                  __html: formatarDataComSemana(programa.data_programa).replace(
                    "\n",
                    "<br />"
                  ),
                }}
              />

              <section style={{ marginTop: 50 }}>
                <div className="dividerProgramaCrystalV1" id="dividerProgramaCrystalV3" style={{backgroundColor:`${tema.primary}`,"--primary-color": tema.primary,}} />
                <div className="dividerProgramaCrystalV1" id="dividerProgramaCrystalV3"style={{backgroundColor:`${tema.primary}`,"--primary-color": tema.primary,}} />

                <h3 className="programa-tituloCrystalV1" style={{color:`${tema.primary}`}}>
                  {programa.tipo_programa || "Programa"}
                </h3>

                {hora && <div className="programa-horaCrystalV1"style={{color:`${tema.primary}`}}>{hora}</div>}

                <div className="linha-icon-horaCrystalV1" style={{color:`${tema.primary}`}}>
                  <div className="linhaCrystalV1" style={{backgroundColor:`${tema.primary}`}} />
                  <svg
                    className="iconhotelCrystalV1"
                    viewBox="0 0 576 512"
                    xmlns="http://www.w3.org/2000/svg"
                    style={{fill:`${tema.primary}`}}
                  >
                    <path d="M560 64H16v32h16v384H16v32h240v-80h64v80h240v-32h-16V96h16z" />
                  </svg>
                  <div className="linhaCrystalV1" style={{backgroundColor:`${tema.primary}`}} />
                </div>

                <div className="programa-localCrystalV1" style={{color:`${tema.primary}`}}>
                  {programa.local_programa || "Local não informado"}
                </div>

                {temMapa ? (
                  <a
                    className="btn-mapaCrystalV1"
                    href={`https://www.google.com/maps/search/?api=1&query=${programa.latitude},${programa.longitude}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    style={{backgroundColor:`${tema.primary}`,color:"#ffff"}}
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
                       
                        </section>
                    </section>

                    <section style={{background:`${tema.background}`,padding:"120px 20px"}}>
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

           
                    </section>
                    
                    <section className="countdownPartCrystalV3">
                        <h2 style={{color:`${tema.primary}`}}>Só mais alguns dias...</h2>

                        <p>O tempo está passando, mal podemos esperar para estar convosco, nossa família e amigos no nosso dia muito especial.</p>
                    
                     
                        <CountdownBonito dataEvento ={dataEvento} backgroundColor={tema.primary} textColor="#ffffff"/>
                     
                    </section>

                    <section style={{ backgroundColor:`${tema.primary}`, color:"#ffff",padding:"80px 40px",textAlign:"center"}}>
                        <h2 style={{fontFamily:"Great Vibes, cursive",fontWeight:"400",fontSize:"40px"}}>Estamos ansiosos para recebê-lo no dia do nosso casamento!</h2>
                    </section>
                    <PlayMusica/>
                    <FooterTemplate/>
            </section>)}
        </div>
    )
}