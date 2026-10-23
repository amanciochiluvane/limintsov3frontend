import { useState,useEffect } from "react";
import { useEventoConvite } from "../../../../hooks/useEventoConvite";
import LimintsoQRBlock from "../../Componentes/LimintsoQRBlock/LimintsoQRBlock";
import iconMessage from "../../../../assets/icon-message.png"
import "./CrystalV2.css"
import { FaHeart } from "react-icons/fa";
import CountdownBonito from "../../Componentes/CountdownBonito/CountdownBonito";
import ConfirmacaoConvite from "../../Componentes/ConfirmacaoConvinte/ConfirmacaoConvite";
import Felicitacoes from "../../Componentes/Felicitacoes/Felicitacoes";
import { FaInstagram } from "react-icons/fa"; 
import { FaTiktok } from "react-icons/fa";
import { FaWhatsapp } from "react-icons/fa";
import PlayMusica from "../../../../components/PlayMusica/PlayMusica";
import { useParams } from "react-router-dom";
import { ListItem } from "@mui/material";
import bgFloresVerde from "../../../../assets/bgFloresVerde.jpg"
import bgFloresRosa from "../../../../assets/bgFloresRosa.png"
import bgFloresDourada from "../../../../assets/bgFloresDourada.png"
import bgFloresPreta from "../../../../assets/bgFloresDourada.png"

export default function CrystalV2(){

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
        <div className="crystalv2">
            {initialState ? (
                <section
                    className="initialStateCrystalV2"
                    style={{
                        backgroundImage: `url(${fotos[0]})`,
                        backgroundSize: 'cover',
                        backgroundPosition: 'center',
                        backgroundRepeat: 'no-repeat',
                    }}
                >
                    <section>
                        <p className="tituloInitialStateV2">
                            A união matrimonial de
                        </p>

                        <h2 id="noivosNameInitialStateV2">
                            {noivaName.primeiro_nome} & {noivoName.primeiro_nome}
                        </h2>

                        <p className="dataEventoInitialStateV2">
                            {formatarData(dataEvento)}
                        </p>

                        <button onClick={changeInitialState}>
                            Ver Convite
                        </button>
                    </section>
                </section>
            ) : ( <section className="contentCrystalPart2V2">
                                <div className="IntrocontentCrystalPart2V2" style={{
                        backgroundImage: `url(${fotos[1]})`,
                        backgroundSize: 'cover',
                        backgroundPosition: 'center',
                        backgroundRepeat: 'no-repeat',
                    }}>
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
                    
                    <div className="versiculosPartCrystalV2"> 
                         <h2 >Um Amor Incondicional</h2>
                    <p> {versiculos?versiculos:"Versiculo/Frase aqui"}</p>
                    </div>

                    <section className="osNoivosSectionCrystalV2" style={{borderTop:`7px solid ${tema.primary}`}}>
                    <h2 style={{color:`${tema.primary}`}}>Os Noivos</h2>
                    <img src={fotos[2]} alt="" />
                    <div className="protagonista-sectionCrystalV2">
                        <h2 id="noivaNameSectionFirstCrystalV2">{noivaName.primeiro_nome || "Noiva"}</h2>
                        <p id="nomeDosPaisNoivaCrystalV2"><span style={{textDecoration:"underline"}}>Filha de</span> <br /> {noivaName.nome_pai} <br /> & <br /> {noivaName.nome_mae}</p>
                       
                    </div>


                    <div class="separador-noivosCrystalV2">
                        <span><FaHeart/></span>
                    </div>


                    <div className="protagonista-sectionCrystalV2">
                        <h2 id="noivoNameSectionFirstCrystalV2">{noivoName.primeiro_nome || "Noivo"}</h2>
                        <p id="nomeDosPaisNoivoCrystalV2"><span style={{textDecoration:"underline"}}>Filho de</span> <br /> {noivoName.nome_pai} <br /> & <br /> {noivoName.nome_mae}</p>
                       
                    </div>

                    </section>

                    <section>
                         <div id="declaracaodaNoivaCrystalV2" className="declaracaoCrystalV2" style={{
      "--primary-color": tema.primary,
    }}>
                            {noivaName.declaracao || "Declaração da noiva"}
                        </div>
                        <p style={{color:`${tema.primary}`,fontWeight:"800",fontSize:"24px", textAlign:"center",marginTop:"-50px"}}>{noivaName.primeiro_nome}</p>

                        <img  src={fotos[3]} alt="" style={{width:"270px",height:"400px",objectFit:"cover", margin:"auto", display:"block",marginTop:"80px",borderRadius:"30px", border:`3px solid ${tema.primary}`}} />

                         <div id="declaracaodoNoivoCrystalV2" className="declaracaoCrystalV2" style={{
      "--primary-color": tema.primary,
    }}>
                            {noivoName.declaracao || "Declaração do noivo"}
                        </div>
                        <p style={{color:`${tema.primary}`,fontWeight:"800",fontSize:"24px", textAlign:"center",marginTop:"-50px"}}>{noivoName.primeiro_nome}</p>
                    </section>


                    <section className="programsCrystalV2" style={{background: `${tema.secondary} `}} >
                        <h2>Com amor,</h2>
                        <p>Gostávamos de convidá-lo(a) a comemorar esta data especial connosco. <br />
                        Venha juntar-se a nós e ajudar-nos a celebrar o nosso enlace matrimonial de acordo com a agenda abaixo:</p>
                   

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
              backgroundImage: fotos? `url('${fotos[4

              ]}')` : undefined,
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

                    </section>

                    <div className="friendsFamily" style={{background:`${tema.background}`,color:"#000000"}}>
                        <h2>Amigos e Família</h2>
                        <p>Se recebeu este convite significa que é nosso convidado de honra e a sua presença é importante para nós. Por favor confirme à sua presença para melhor nos organizarmos.</p>
                    </div>

                    <section className="countdownRsvpCrystalV2" style={{backgroundImage: `url(${fotos[5]})`}}>
                        <CountdownBonito dataEvento ={dataEvento} backgroundColor='#ffffff' textColor={tema.primary}/>
                    </section>

                    <section className="rsvpCrystalV2" style={{border:`3px solid ${tema.primary} `,borderTop:"0px"}}>
                        <h2>R.S.V.P</h2>
                        <p>Caro(a),</p>
                        <ConfirmacaoConvite  fontFamily = 'Josefin Sans, sans-serif' color = '#000000' backgroundColor = '#ffffff'/>

                        <p>Nota: O convite não é transmissível</p>
                    </section>

                    <section className="felicitacoesCrystalV2"  style={{border:`3px solid ${tema.primary} `}}>
                        <h2 >Felicitações</h2>
                                    
                        <Felicitacoes fontFamily = 'Josefin Sans, sans-serif' textColor = {tema.primary} textButtonColor = '#ffffff' />
                    </section>

                    <section className="lastPartCrystalV2" style={{backgroundImage: `url(${fotos[6]})`}}>
                        <p>Estamos ansiosos para recebê-lo no dia do nosso casamento.</p>
                        
                    </section>
                      <footer className="footerCrystalV1">
                            <section>
                              <h2>Um produto da Limintso-Web Convites</h2>
                              <img src="/logo.png" alt="" />
                            </section>
                    
                            <div>
                              <a href="#"><FaInstagram/></a>
                              <a href="#"><FaTiktok/></a>
                              <a href="#"><FaWhatsapp /></a>
                            </div>
                          </footer>
                          <PlayMusica/>
                                </section>)}
        </div>
    )
}