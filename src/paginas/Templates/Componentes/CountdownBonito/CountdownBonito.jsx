import { useEffect, useState } from "react";
import { useEventoConvite } from "../../../../hooks/useEventoConvite";
import "./CountdownBonito.css"


export default function CountdownBonito({dataEvento, backgroundColor,textColor}) {


  const [tempo, setTempo] = useState({
    dias: "00",
    horas: "00",
    minutos: "00",
    segundos: "00",
  });

  const [eventoIniciado, setEventoIniciado] = useState(false);

  useEffect(() => {

    if (!dataEvento) return;
   

    const dataEventoMs = new Date(dataEvento).getTime();

 
    if (isNaN(dataEventoMs)) {
      console.warn("Data do evento inválida:", dataEvento);
      return;
    }

    const atualizarCountdown = () => {
      const agora = Date.now(); 
      const diff = dataEventoMs - agora;

      if (diff <= 0) {
        setEventoIniciado(true);
        setTempo({ dias: "00", horas: "00", minutos: "00", segundos: "00" });
        return;
      }

      setTempo({
        dias: Math.floor(diff / (1000 * 60 * 60 * 24)).toString().padStart(2, "0"),
        horas: Math.floor((diff / (1000 * 60 * 60)) % 24).toString().padStart(2, "0"),
        minutos: Math.floor((diff / (1000 * 60)) % 60).toString().padStart(2, "0"),
        segundos: Math.floor((diff / 1000) % 60).toString().padStart(2, "0"),
      });
    };

    atualizarCountdown(); 

    const timer = setInterval(atualizarCountdown, 1000);

    return () => clearInterval(timer);
  }, [dataEvento]); 


  return (
      <div className="countdown-divBonito" style={{border:`4px solid ${backgroundColor}`}}>
        <Box label="Dias" valor={tempo.dias} bgColor={backgroundColor} textC={textColor}/>
        <Box label="Horas" valor={tempo.horas} bgColor={backgroundColor} textC={textColor} />
        <Box label="Minutos" valor={tempo.minutos}bgColor={backgroundColor} textC={textColor} />
        <Box label="Segundos" valor={tempo.segundos} bgColor={backgroundColor} textC={textColor}/>
        
      </div>
  );
}
 
function Box({ valor, label,bgColor ,textC}) {
  return (
    <div className="countdown-boxBonito" style={{backgroundColor:bgColor, border:`2px solid ${textC}`}}>
      <span className="countdown-numberBonito">{valor}</span>
      <span className="countdown-labelBonito" style={{color:textC}}>{label}</span>
    </div>
  );
}