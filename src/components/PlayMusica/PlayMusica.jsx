// PlayMusica.tsx
import { useEffect, useRef, useState } from 'react';
import { useParams } from 'react-router-dom';
import './PlayMusica.css'; 
import { useEventoConvite } from '../../hooks/useEventoConvite';




export default function PlayMusica() {
  const audioRef = useRef(null);
  const [isPlaying, setIsPlaying] = useState(false);
  const [isMobile, setIsMobile] = useState(window.innerWidth <= 700);
  
  
 useEffect(() => {
        const handleResize = () => {
            setIsMobile(window.innerWidth <= 700);
        };
        window.addEventListener("resize", handleResize);
        return () => window.removeEventListener("resize", handleResize);
    }, []);


  const {
       musica
    } = useEventoConvite(isMobile);

    

  useEffect(() => {
    const audio = audioRef.current;
    if (!audio) return;

  
    const tryPlay = () => {
      audio.play()
        .then(() => {
          setIsPlaying(true);
        })
        .catch((err) => {
          console.log("Autoplay bloqueado:", err);
        });
    };

    tryPlay();

    
    const handleUserInteraction = () => {
      if (audio.paused && !isPlaying) {
        tryPlay();
      }
    };

    document.addEventListener('click', handleUserInteraction, { once: true });
    document.addEventListener('touchstart', handleUserInteraction, { once: true });

    return () => {
      document.removeEventListener('click', handleUserInteraction);
      document.removeEventListener('touchstart', handleUserInteraction);
      audio.pause(); 
    };
  }, [musica]);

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


  const togglePlay = () => {
    const audio = audioRef.current;
    if (!audio) return;

    if (audio.paused) {
      audio.play().then(() => setIsPlaying(true));
    } else {
      audio.pause();
      setIsPlaying(false);
    }
  };

  return (
    <div 
      className="play-musica-container"
      onClick={togglePlay}
      role="button"
      tabIndex={0}
      aria-label={isPlaying ? "Pausar música" : "Tocar música"}
    >
      <audio 
        ref={audioRef} 
        src={musica} 
        loop
       
      />

      <div className={`play-button ${isPlaying ? 'playing' : ''}`}>
       <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 800 800"
      width="55px"
      height="55px"
    >
      <path
        fill={tema.primary}
        fillRule="evenodd"
        d="M374.24,756.45c184.09,0,333.33-149.24,333.33-333.33S558.33,89.79,374.24,89.79,40.91,239,40.91,423.12,190.14,756.45,374.24,756.45ZM330.69,551.31,488,458.42c26.06-15.39,26.06-55.21,0-70.6L330.69,294.93c-25.33-15-56.45,4.5-56.45,35.29V516C274.24,546.8,305.36,566.27,330.69,551.31Z"
      />
    </svg>
       
          </div>
    </div>
  );
}