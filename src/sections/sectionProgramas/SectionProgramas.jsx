import { useEffect, useRef, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import toast from "react-hot-toast";
import { FiX, FiArrowLeft, FiMap, FiCrosshair, FiChevronRight, FiMapPin, FiCheck } from "react-icons/fi";
import {
  useProgramasEvento,
  useCreateProgramasEvento,
} from "../../hooks/useEventos";

import { MapContainer, TileLayer, Marker, useMap, useMapEvents } from "react-leaflet";
import "leaflet/dist/leaflet.css";
import L from "leaflet";
import { IoIosPin } from "react-icons/io";
import { resolverLinkGoogleMaps } from "../../services/eventosServices";
import "./SectionProgramas.css";

const GOOGLE_MAPS_LINK_REGEX =
  /^https?:\/\/(maps\.app\.goo\.gl|goo\.gl\/maps|g\.co\/kgs|(www\.|maps\.)?google\.[a-z.]+\/maps|maps\.google\.[a-z.]+)/i;
const isGoogleMapsLink = (value) => GOOGLE_MAPS_LINK_REGEX.test(String(value).trim());


delete L.Icon.Default.prototype._getIconUrl;
L.Icon.Default.mergeOptions({
  iconRetinaUrl: "https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/images/marker-icon-2x.png",
  iconUrl: "https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/images/marker-icon.png",
  shadowUrl: "https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/images/marker-shadow.png",
});

const programOptions = [
  "Cerimónia Civil",
  "Nikai",
  "Cerimónia Religiosa",
  "Sessão de Fotos",
  "Copo de Água",
  "Welcome Drink",
];

const programOptionsT = {
  pt: {
    "Cerimónia Civil": "Cerimónia Civil",
    "Nikai": "Nikai",
    "Cerimónia Religiosa": "Cerimónia Religiosa",
    "Sessão de Fotos": "Sessão de Fotos",
    "Copo de Água": "Copo de Água",
    "Welcome Drink": "Welcome Drink",
  },
  en: {
    "Cerimónia Civil": "Civil Ceremony",
    "Nikai": "Nikah",
    "Cerimónia Religiosa": "Religious Ceremony",
    "Sessão de Fotos": "Photo Session",
    "Copo de Água": "Reception Drink",
    "Welcome Drink": "Welcome Drink",
  },
};

const DEFAULT_CENTER = [-25.966, 32.583];

// Liga a referência do mapa Leaflet ao mapRef do componente pai
function SetMapRef({ mapRef }) {
  const map = useMap();
  useEffect(() => {
    mapRef.current = map;
    return () => { mapRef.current = null; };
  }, [map]);
  return null;
}

// Sempre que o modal do mapa abre, centra na localização já guardada (se existir)
function CenterOnOpen({ program }) {
  const map = useMap();
  useEffect(() => {
    if (program?.latitude && program?.longitude) {
      map.setView([program.latitude, program.longitude], 17);
    } else {
      map.setView(DEFAULT_CENTER, 13);
    }
    // Corrige bug comum do Leaflet dentro de modais (tiles cinzentos)
    setTimeout(() => map.invalidateSize(), 200);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  return null;
}

export default function SectionProgramas({ isOpen, onClose, evento, language = "pt", onPaletaChange }) {
  const eventoId = evento?.data?.id;
  const tipoEvento = evento?.data?.tipo_evento ?? "";
  const eventDate = evento?.data?.data_evento
    ? new Date(evento.data.data_evento).toISOString().split("T")[0]
    : "";
  const isSingleProgramEvent =
    tipoEvento === "Noivado" ||
    tipoEvento.includes("Aniversário") ||
    tipoEvento.includes("Graduação") ||
    tipoEvento.includes("Batismo") ||
    tipoEvento.includes("Crisma");

  const { data: programasData, isLoading } = useProgramasEvento(eventoId);
  const { mutate: createProgramas, isPending: saving } = useCreateProgramasEvento();

  const [programs, setPrograms] = useState([]);
  const [isSaving, setIsSaving] = useState(false);
  const [mapOpenForIndex, setMapOpenForIndex] = useState(null);
  // Modo do modal de localização: "link" (Google Maps, padrão), "map" (pesquisar/clicar) ou "coords"
  const [locationMode, setLocationMode] = useState("link");

  const [search, setSearch] = useState("");
  const [results, setResults] = useState([]);
  const [loadingSearch, setLoadingSearch] = useState(false);

  const [manualLat, setManualLat] = useState("");
  const [manualLng, setManualLng] = useState("");

  const [mapsLink, setMapsLink] = useState("");
  const [resolvingLinkIndex, setResolvingLinkIndex] = useState(null);

  // referência real ao mapa Leaflet, ligada via <SetMapRef />
  const mapRef = useRef(null);
  const debounceRef = useRef(null);

  const t = {
    title:          language === "pt" ? "Programas do Evento"      : "Event Programs",
    confirm:        language === "pt" ? "Confirmar"                 : "Confirm",
    cancel:         language === "pt" ? "Cancelar"                  : "Cancel",
    saving:         language === "pt" ? "A guardar…"                : "Saving…",
    typeLabel:      language === "pt" ? "Tipo de programa"          : "Program type",
    hourLabel:      language === "pt" ? "Hora"                      : "Time",
    locationLabel:  language === "pt" ? "Local do programa"         : "Program location",
    mapButton:      language === "pt" ? "Mapa"                      : "Map",
    addProgram:     language === "pt" ? "Adicionar outro programa"  : "Add another program",
    mapClickMsg:    language === "pt" ? "Localização selecionada!"  : "Location selected!",
    successMsg:     language === "pt" ? "Programas salvos com sucesso!" : "Programs saved successfully!",
    errorMsg:       language === "pt" ? "Erro ao salvar programas." : "Error saving programs.",
    remove: language === "pt" ? "Remover" : "Remove",
    select: language === "pt" ? "Selecione" : "Select",
    insertLocation:
    language === "pt" ? "Insira o local" : "Enter location",
    mapInstruction:
      language === "pt"
        ? "Clique em qualquer lugar no mapa para definir a localização"
        : "Click anywhere on the map to set location",
    program: language === "pt" ? "Programa" : "Program",
    noResults: language === "pt" ? "Nenhum resultado encontrado" : "No results found",
    searching: language === "pt" ? "A pesquisar…" : "Searching…",
    latitude: language === "pt" ? "Latitude" : "Latitude",
    longitude: language === "pt" ? "Longitude" : "Longitude",
    applyCoords: language === "pt" ? "Aplicar" : "Apply",
    invalidCoords:
      language === "pt"
        ? "Coordenadas inválidas. Latitude: -90 a 90, Longitude: -180 a 180."
        : "Invalid coordinates. Latitude: -90 to 90, Longitude: -180 to 180.",
    mapsLinkPlaceholder: "https://maps.app.goo.gl/...",
    mapsLinkUse: language === "pt" ? "Usar" : "Use",
    locationTitle: language === "pt" ? "Localização do programa" : "Program location",
    mapTitle: language === "pt" ? "Escolher no mapa" : "Pick on the map",
    coordsTitle: language === "pt" ? "Inserir coordenadas" : "Enter coordinates",
    back: language === "pt" ? "Voltar" : "Back",
    close: language === "pt" ? "Fechar" : "Close",
    linkLead:
      language === "pt"
        ? "Cole o link do local no Google Maps. É a forma mais rápida e precisa."
        : "Paste the place's Google Maps link. It's the quickest and most accurate way.",
    linkStep1: language === "pt" ? "Abra o Google Maps e procure o local" : "Open Google Maps and find the place",
    linkStep2: language === "pt" ? "Toque em Partilhar → Copiar link" : "Tap Share → Copy link",
    linkStep3: language === "pt" ? "Cole o link aqui em cima" : "Paste the link above",
    noLink: language === "pt" ? "Não tem o link?" : "Don't have the link?",
    altMapDesc:
      language === "pt" ? "Pesquise o nome do local ou clique no mapa" : "Search for the place or click on the map",
    altCoordsDesc: language === "pt" ? "Se já tem a latitude e longitude" : "If you already have latitude and longitude",
    searchPlaceholder: language === "pt" ? "Pesquisar local…" : "Search place…",
    coordsTip:
      language === "pt"
        ? "Dica: pode colar \"-25.9692, 32.5732\" num dos campos e preenchemos os dois."
        : "Tip: you can paste \"-25.9692, 32.5732\" into either field and we'll fill both.",
    noLocationYet: language === "pt" ? "Nenhuma localização escolhida" : "No location chosen yet",
    viewOnMap: language === "pt" ? "Ver / ajustar no mapa" : "View / adjust on map",
    done: language === "pt" ? "Concluir" : "Done",
    locationSet: language === "pt" ? "Localização definida" : "Location set",
    mapsLinkLoading: language === "pt" ? "A ler o link…" : "Reading link…",
    mapsLinkSuccess: language === "pt" ? "Localização do Google Maps aplicada!" : "Google Maps location applied!",
    mapsLinkApprox:
      language === "pt"
        ? "Localização aproximada. Confirme o ponto no mapa e clique no local exato se necessário."
        : "Approximate location. Check the pin on the map and click the exact spot if needed.",
    mapsLinkNoCoords:
      language === "pt"
        ? "Este link não traz coordenadas. Escolha o local nos resultados ou clique no mapa."
        : "This link has no coordinates. Pick the place from the results or click on the map.",
    mapsLinkInvalid:
      language === "pt"
        ? "Link inválido. Use o link de partilha do Google Maps."
        : "Invalid link. Use the Google Maps share link.",
    mapsLinkError:
      language === "pt"
        ? "Não foi possível ler o link. Verifique se está completo e tente novamente."
        : "Couldn't read the link. Check that it's complete and try again.",
  };

  // Nominatim aceita qualquer idioma via "accept-language" (ao contrário da Photon).
  // Nota: a política de uso da Nominatim pede no máximo ~1 pedido/segundo e não é
  // pensada para tráfego de produção alto — para volume elevado considera um
  // provedor pago (Google Places, Mapbox, LocationIQ) ou self-host da Nominatim.
  const geocodeLang = language === "pt" ? "pt" : "en";

  const searchLocation = async (query) => {
    if (query.trim().length < 3) {
      setResults([]);
      setLoadingSearch(false);
      return;
    }

    setLoadingSearch(true);

    const url =
      `https://nominatim.openstreetmap.org/search?format=jsonv2&addressdetails=1&limit=5` +
      `&accept-language=${geocodeLang}&countrycodes=mz&q=${encodeURIComponent(query)}`;

    try {
      const response = await fetch(url, {
        headers: { "Accept-Language": geocodeLang },
      });

      if (!response.ok) {
        console.error("[searchLocation] resposta não-ok:", response.status, response.statusText, url);
        setResults([]);
        return;
      }

      const data = await response.json();
 
      setResults(Array.isArray(data) ? data : []);
    } catch (err) {
       console.error("[searchLocation] falha no fetch:", err, url);
      setResults([]);
    } finally {
      setLoadingSearch(false);
    }
  };

  
  const handleSearchChange = (value) => {
    setSearch(value);

    if (debounceRef.current) clearTimeout(debounceRef.current);

    if (value.trim().length < 3) {
      setResults([]);
      setLoadingSearch(false);
      return;
    }

    setLoadingSearch(true);
    debounceRef.current = setTimeout(() => {
      searchLocation(value);
    }, 500);
  };

  const reverseGeocode = async (lat, lng) => {
    try {
      const url =
        `https://nominatim.openstreetmap.org/reverse?format=jsonv2` +
        `&lat=${lat}&lon=${lng}&accept-language=${geocodeLang}`;

      const response = await fetch(url, {
        headers: { "Accept-Language": geocodeLang },
      });

      if (!response.ok) {
        console.error("[reverseGeocode] resposta não-ok:", response.status, response.statusText, url);
        return null;
      }

      const data = await response.json();
      return data.display_name || null;
    } catch (err) {
      console.error("[reverseGeocode] falha no fetch:", err);
      return null;
    }
  };

  const selectPlace = (place) => {
    const lat = parseFloat(place.lat);
    const lng = parseFloat(place.lon);
    const index = mapOpenForIndex;

    if (index === null) return;

    handleProgramChange(index, "latitude", lat);
    handleProgramChange(index, "longitude", lng);
    handleProgramChange(index, "local", place.display_name);

    setManualLat(String(lat));
    setManualLng(String(lng));

    setResults([]);
    setSearch(place.display_name);

    mapRef.current?.setView([lat, lng], 17);
  };

  // Aplica coordenadas inseridas manualmente: valida, atualiza o programa,
  // centra o mapa e tenta preencher o campo de local via reverse geocoding.
  const handleApplyManualCoords = async () => {
    const index = mapOpenForIndex;
    if (index === null) return;

    const lat = parseFloat(manualLat.replace(",", "."));
    const lng = parseFloat(manualLng.replace(",", "."));

    if (
      Number.isNaN(lat) ||
      Number.isNaN(lng) ||
      lat < -90 || lat > 90 ||
      lng < -180 || lng > 180
    ) {
      toast.error(t.invalidCoords);
      return;
    }

    handleProgramChange(index, "latitude", lat);
    handleProgramChange(index, "longitude", lng);

    mapRef.current?.setView([lat, lng], 17);
    toast.success(t.mapClickMsg);

    const name = await reverseGeocode(lat, lng);
    if (name) {
      handleProgramChange(index, "local", name);
      setSearch(name);
    }
  };

  // Permite colar "lat, lng" (como o Google Maps copia) num só campo e preencher os dois
  const handleCoordsPaste = (e) => {
    const match = e.clipboardData
      .getData("text")
      .match(/^\s*(-?\d+(?:[.,]\d+)?)\s*[,;\s]\s*(-?\d+(?:[.,]\d+)?)\s*$/);
    if (!match) return;
    e.preventDefault();
    setManualLat(match[1]);
    setManualLng(match[2]);
  };

  // Lê um link de partilha do Google Maps (resolvido no backend) e aplica ao programa
  const applyGoogleMapsLink = async (index, link) => {
    if (!isGoogleMapsLink(link)) {
      toast.error(t.mapsLinkInvalid);
      return;
    }

    setResolvingLinkIndex(index);
    try {
      const { latitude, longitude, nome, exato } = await resolverLinkGoogleMaps(link);

      if (latitude == null || longitude == null) {
        // Só veio o nome: abre o mapa já com a pesquisa feita para o cliente confirmar
        setPrograms((prev) => prev.map((p, i) => (i === index ? { ...p, local: nome } : p)));
        if (mapOpenForIndex !== index) openMapForIndex(index);
        setLocationMode("map");
        setSearch(nome);
        setLoadingSearch(true);
        searchLocation(nome);
        toast(t.mapsLinkNoCoords, { duration: 6000 });
        return;
      }

      const local = nome || (await reverseGeocode(latitude, longitude)) || programs[index]?.local || "";
      setPrograms((prev) =>
        prev.map((p, i) => (i === index ? { ...p, latitude, longitude, local } : p))
      );
      setManualLat(String(latitude));
      setManualLng(String(longitude));
      setSearch(local);
      setResults([]);
      setMapsLink("");
      mapRef.current?.setView([latitude, longitude], 17);

      if (exato) {
        toast.success(t.mapsLinkSuccess);
      } else {
        // Aproximado: mostra o mapa para o cliente confirmar/ajustar o pin
        if (mapOpenForIndex === index) setLocationMode("map");
        toast(t.mapsLinkApprox, { duration: 6000 });
      }
    } catch (error) {
      const code = error?.response?.data?.code;
      toast.error(code === "INVALID_URL" ? t.mapsLinkInvalid : t.mapsLinkError);
    } finally {
      setResolvingLinkIndex(null);
    }
  };

  const getMaxPrograms = () =>(isSingleProgramEvent ? 1 : 6);
  const getAvailableProgramOptions = () => (isSingleProgramEvent ? ["Copo de Água"] : programOptions);

  useEffect(() => {
    if (!programasData) return;
    const arr = Array.isArray(programasData) ? programasData : [];
    let progs = [];
    if (arr.length > 0) {
      progs = arr.map((p) => ({
        tipo: p.tipo_programa || "",
        data: eventDate,
        hora: p.hora_programa || "",
        local: p.local_programa || "",
        latitude: p.latitude || null,
        longitude: p.longitude || null,
      }));
    } else if (isSingleProgramEvent) {
      progs = [{
        tipo: "Copo de Água",
        data: eventDate,
        hora: "",
        local: "",
        latitude: null,
        longitude: null,
      }];
    }
    setPrograms(progs);
  }, [programasData, isSingleProgramEvent, eventDate]);

  const handleProgramChange = (index, field, value) => {
    const updated = [...programs];
    updated[index][field] = value;
    setPrograms(updated);
  };

  const handleAddProgram = () => {
    if (programs.length >= getMaxPrograms()) return;
    setPrograms((prev) => [
      ...prev,
      {
        tipo: isSingleProgramEvent ? "Copo de Água" : "",
        data: eventDate,
        hora: "",
        local: "",
        latitude: null,
        longitude: null,
      },
    ]);
  };

  const handleRemoveProgram = (index) => {
    const updated = [...programs];
    updated.splice(index, 1);
    setPrograms(updated);
  };

  const openMapForIndex = (index) => {
    setMapOpenForIndex(index);
    setSearch(programs[index]?.local || "");
    setResults([]);
    setManualLat(programs[index]?.latitude != null ? String(programs[index].latitude) : "");
    setManualLng(programs[index]?.longitude != null ? String(programs[index].longitude) : "");
    setMapsLink("");
    setLocationMode("link");
  };

  const closeLocationModal = () => setMapOpenForIndex(null);

  function LocationMarker({ index }) {
    useMapEvents({
      async click(e) {
        const { lat, lng } = e.latlng;
        handleProgramChange(index, "latitude", lat);
        handleProgramChange(index, "longitude", lng);
        setManualLat(String(lat));
        setManualLng(String(lng));

        // tal como no Google Maps, ao clicar no mapa o campo de texto
        // é preenchido automaticamente com o endereço aproximado
        const name = await reverseGeocode(lat, lng);
        if (name) {
          handleProgramChange(index, "local", name);
          setSearch(name);
        }
      },
    });
    return programs[index]?.latitude && programs[index]?.longitude ? (
      <Marker position={[programs[index].latitude, programs[index].longitude]} />
    ) : null;
  }

  const handleConfirm = () => {
    setIsSaving(true);
    const start = Date.now();

    const finish = (callback) => {
      const elapsed = Date.now() - start;
      const delay = Math.max(800 - elapsed, 0);

      setTimeout(() => {
        callback();
        setIsSaving(false);
      }, delay);
    };

    const onSuccess = () => {finish(() => toast.success(t.successMsg)); onPaletaChange?.();};
    const onError = () => finish(() => toast.error(t.errorMsg));

    createProgramas(
      { eventoId, programas: programs },
      { onSuccess, onError }
    );
  };

  return (
    <AnimatePresence>
      {isOpen && (
        <>
          <motion.div
            className="sdb-backdrop"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
          />

          <motion.aside
            className="sdb-panel"
            initial={{ x: "100%" }}
            animate={{ x: 0 }}
            exit={{ x: "100%" }}
            transition={{ type: "spring", stiffness: 320, damping: 34 }}
          >
            <button className="sdb-close" onClick={onClose} aria-label="Fechar">
              <FiX size={18} />
            </button>

            <h2 className="sdb-title">{t.title}</h2>

            {isLoading ? (
              <div className="sdb-loading"><span className="sdb-spinner" /></div>
            ) : (
              <div className="sdb-fields">
                {programs.map((program, index) => (
                  <div key={index} style={{ marginBottom: "28px" }}>
                    <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "8px" }}>
                      <label className="sdb-label" style={{ marginBottom: 0, fontSize: "1.1rem", fontWeight: 600 }}>
                        {t.program} {index + 1}
                      </label>
                      {index > 0 && (
                        <button
                          type="button"
                          className="sdb-btn-cancel"
                          style={{ padding: "4px 14px", fontSize: "0.9rem" }}
                          onClick={() => handleRemoveProgram(index)}
                        >
                          {t.remove}
                        </button>
                      )}
                    </div>

                    <div className="sdb-field">
                      <label className="sdb-label">{t.typeLabel}</label>
                      <select
                        className="sdb-input"
                        value={program.tipo}
                        onChange={(e) => handleProgramChange(index, "tipo", e.target.value)}
                        required
                        disabled={isSingleProgramEvent}
                      >
                        <option value="">{t.select}</option>
                        {getAvailableProgramOptions().map((option) => (
                          <option key={option} value={option}>
                            {programOptionsT[language]?.[option] || option}
                          </option>
                        ))}
                      </select>
                    </div>

                    <div className="sdb-row">
                      <div className="sdb-field" style={{ flex: 1 }}>
                         <label className="sdb-label">{t.hourLabel}</label>

                      <input
                        type="text"
                        className="sdb-input"
                        value={program.hora}
                        placeholder="HH:mm"
                        inputMode="numeric"
                        maxLength={5}
                        onChange={(e) => {
                          let value = e.target.value.replace(/\D/g, "");

                          if (value.length >= 3) {
                            value = value.slice(0, 2) + ":" + value.slice(2, 4);
                          }

                          handleProgramChange(index, "hora", value);
                        }}
                        required
                      />
                      </div>
                    </div>

                    <div className="sdb-field" style={{ flex: 1 }}>
                      <label className="sdb-label">{t.locationLabel}</label>
                      <div style={{ display: "flex", gap: "8px", alignItems: "center" }}>
                        <input
                          type="text"
                          className="sdb-input"
                          style={{ flex: 1 }}
                          value={program.local}
                          onChange={(e) => {
                            // Colou um link do Google Maps: lê as coordenadas em vez de guardar o URL como nome
                            if (isGoogleMapsLink(e.target.value)) {
                              applyGoogleMapsLink(index, e.target.value);
                              return;
                            }
                            handleProgramChange(index, "local", e.target.value);
                          }}
                          placeholder={t.insertLocation}
                          disabled={resolvingLinkIndex === index}
                          required
                        />
                        <button
                          type="button"
                          className="sdb-btn-cancel"
                          style={{ minWidth: "78px", whiteSpace: "nowrap", display:"flex",gap:"3px" }}
                          onClick={() => openMapForIndex(index)}
                        >
                          <IoIosPin size={20} style={{marginTop:"-2px",display:"block"}}/> {t.mapButton}
                        </button>
                      </div>
                      {resolvingLinkIndex === index && (
                        <small style={{ color: "#555", display: "block", marginTop: "4px" }}>
                          {t.mapsLinkLoading}
                        </small>
                      )}
                      {program.latitude && program.longitude && (
                        <small className="spm-location-status">
                          <FiCheck size={14} /> {t.locationSet}
                        </small>
                      )}
                    </div>
                  </div>
                ))}

                <AnimatePresence>
                  {mapOpenForIndex !== null && (() => {
                    const current = programs[mapOpenForIndex];
                    const hasCoords = current?.latitude != null && current?.longitude != null;
                    const resolving = resolvingLinkIndex !== null;
                    const title =
                      locationMode === "map" ? t.mapTitle : locationMode === "coords" ? t.coordsTitle : t.locationTitle;

                    return (
                      <motion.div
                        className="spm-overlay"
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        exit={{ opacity: 0 }}
                        onClick={closeLocationModal}
                      >
                        <motion.div
                          className={`spm-modal ${locationMode === "map" ? "is-map" : ""}`}
                          initial={{ scale: 0.95, y: 10 }}
                          animate={{ scale: 1, y: 0 }}
                          exit={{ scale: 0.95, y: 10 }}
                          onClick={(e) => e.stopPropagation()}
                        >
                          <div className="spm-header">
                            {locationMode !== "link" && (
                              <button
                                type="button"
                                className="spm-icon-btn"
                                onClick={() => setLocationMode("link")}
                                aria-label={t.back}
                              >
                                <FiArrowLeft size={16} />
                              </button>
                            )}
                            <h3 className="spm-title">{title}</h3>
                            <button type="button" className="spm-icon-btn" onClick={closeLocationModal} aria-label={t.close}>
                              <FiX size={16} />
                            </button>
                          </div>

                          <div className="spm-body">
                            {locationMode === "link" && (
                              <>
                                <p className="spm-lead">{t.linkLead}</p>
                                <div className="spm-input-row">
                                  <input
                                    type="url"
                                    className="spm-input"
                                    placeholder={t.mapsLinkPlaceholder}
                                    value={mapsLink}
                                    autoFocus
                                    onChange={(e) => setMapsLink(e.target.value)}
                                    onPaste={(e) => {
                                      const pasted = e.clipboardData.getData("text");
                                      if (isGoogleMapsLink(pasted)) {
                                        e.preventDefault();
                                        setMapsLink(pasted);
                                        applyGoogleMapsLink(mapOpenForIndex, pasted);
                                      }
                                    }}
                                    onKeyDown={(e) => e.key === "Enter" && applyGoogleMapsLink(mapOpenForIndex, mapsLink)}
                                    disabled={resolving}
                                  />
                                  <button
                                    type="button"
                                    className="sdb-btn-confirm"
                                    style={{ whiteSpace: "nowrap" }}
                                    onClick={() => applyGoogleMapsLink(mapOpenForIndex, mapsLink)}
                                    disabled={!mapsLink.trim() || resolving}
                                  >
                                    {resolving ? <><span className="sdb-btn-spinner" />{t.mapsLinkLoading}</> : t.mapsLinkUse}
                                  </button>
                                </div>

                                <ol className="spm-steps">
                                  <li>{t.linkStep1}</li>
                                  <li>{t.linkStep2}</li>
                                  <li>{t.linkStep3}</li>
                                </ol>

                                <div className="spm-divider">{t.noLink}</div>

                                <div className="spm-alts">
                                  <button type="button" className="spm-alt" onClick={() => setLocationMode("map")}>
                                    <span className="spm-alt-icon"><FiMap size={18} /></span>
                                    <span className="spm-alt-text">
                                      <strong>{t.mapTitle}</strong>
                                      <small>{t.altMapDesc}</small>
                                    </span>
                                    <FiChevronRight color="#999" />
                                  </button>
                                  <button type="button" className="spm-alt" onClick={() => setLocationMode("coords")}>
                                    <span className="spm-alt-icon"><FiCrosshair size={18} /></span>
                                    <span className="spm-alt-text">
                                      <strong>{t.coordsTitle}</strong>
                                      <small>{t.altCoordsDesc}</small>
                                    </span>
                                    <FiChevronRight color="#999" />
                                  </button>
                                </div>
                              </>
                            )}

                            {locationMode === "map" && (
                              <>
                                <div className="spm-search">
                                  <input
                                    className="spm-input"
                                    placeholder={t.searchPlaceholder}
                                    value={search}
                                    onChange={(e) => handleSearchChange(e.target.value)}
                                    autoComplete="off"
                                  />

                                  {(results.length > 0 || loadingSearch) && (
                                    <div className="spm-results">
                                      {loadingSearch && <div className="spm-results-msg">{t.searching}</div>}

                                      {!loadingSearch && results.length === 0 && search.trim().length >= 3 && (
                                        <div className="spm-results-msg">{t.noResults}</div>
                                      )}

                                      {!loadingSearch && results.map((item, i) => {
                                        const parts = item.display_name.split(",").map((p) => p.trim());
                                        return (
                                          <div key={item.place_id ?? i} className="spm-result" onClick={() => selectPlace(item)}>
                                            <strong>{parts[0]}</strong>
                                            <br />
                                            <small>{parts.slice(1).join(", ")}</small>
                                          </div>
                                        );
                                      })}
                                    </div>
                                  )}
                                </div>

                                <div className="spm-map">
                                  <MapContainer center={DEFAULT_CENTER} zoom={13} style={{ height: "100%", width: "100%" }}>
                                    <TileLayer
                                      url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
                                      attribution='© <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
                                    />
                                    <SetMapRef mapRef={mapRef} />
                                    <CenterOnOpen program={current} />
                                    <LocationMarker index={mapOpenForIndex} />
                                  </MapContainer>
                                </div>

                                <p className="spm-hint">{t.mapInstruction}</p>
                              </>
                            )}

                            {locationMode === "coords" && (
                              <>
                                <div className="spm-coords">
                                  <div>
                                    <label className="spm-field-label">{t.latitude}</label>
                                    <input
                                      type="text"
                                      inputMode="decimal"
                                      className="spm-input"
                                      placeholder="-25.9692"
                                      value={manualLat}
                                      autoFocus
                                      onChange={(e) => setManualLat(e.target.value)}
                                      onPaste={handleCoordsPaste}
                                      onKeyDown={(e) => e.key === "Enter" && handleApplyManualCoords()}
                                    />
                                  </div>
                                  <div>
                                    <label className="spm-field-label">{t.longitude}</label>
                                    <input
                                      type="text"
                                      inputMode="decimal"
                                      className="spm-input"
                                      placeholder="32.5732"
                                      value={manualLng}
                                      onChange={(e) => setManualLng(e.target.value)}
                                      onPaste={handleCoordsPaste}
                                      onKeyDown={(e) => e.key === "Enter" && handleApplyManualCoords()}
                                    />
                                  </div>
                                </div>
                                <p className="spm-tip">{t.coordsTip}</p>
                                <button
                                  type="button"
                                  className="sdb-btn-confirm"
                                  style={{ alignSelf: "flex-start" }}
                                  onClick={handleApplyManualCoords}
                                  disabled={!manualLat.trim() || !manualLng.trim()}
                                >
                                  {t.applyCoords}
                                </button>
                              </>
                            )}
                          </div>

                          <div className="spm-footer">
                            <div className={`spm-selected ${hasCoords ? "" : "is-empty"}`}>
                              <FiMapPin size={18} style={{ flexShrink: 0 }} />
                              {hasCoords ? (
                                <span className="spm-selected-text">
                                  <span className="spm-selected-name" title={current.local}>
                                    {current.local || `${Number(current.latitude).toFixed(5)}, ${Number(current.longitude).toFixed(5)}`}
                                  </span>
                                  {locationMode !== "map" && (
                                    <button type="button" className="spm-link-btn" onClick={() => setLocationMode("map")}>
                                      {t.viewOnMap}
                                    </button>
                                  )}
                                </span>
                              ) : (
                                <span>{t.noLocationYet}</span>
                              )}
                            </div>
                            <button type="button" className="sdb-btn-confirm" onClick={closeLocationModal} disabled={!hasCoords}>
                              {t.done}
                            </button>
                          </div>
                        </motion.div>
                      </motion.div>
                    );
                  })()}
                </AnimatePresence>
              </div>
            )}

            {programs.length < getMaxPrograms() && (
                  <button
                    type="button"
                    className="sdb-btn-cancel addNewProgram"
                    style={{ width: "100%", marginTop: "12px", fontWeight: 500 }}
                    onClick={handleAddProgram}
                  >
                    {t.addProgram}
                  </button>
                )}

                 <div style={{ minHeight: "32px", flexShrink: 0 }} />

            <div className="sdb-footer">
              <button className="sdb-btn-cancel" onClick={onClose}>{t.cancel}</button>
              <button className="sdb-btn-confirm" onClick={handleConfirm} disabled={isSaving}>
                {isSaving
                  ? <><span className="sdb-btn-spinner" />{t.saving}</>
                  : t.confirm
                }
              </button>
            </div>
          </motion.aside>
        </>
      )}
    </AnimatePresence>
  );
}