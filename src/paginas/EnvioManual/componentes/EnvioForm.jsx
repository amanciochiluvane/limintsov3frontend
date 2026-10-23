import { useEffect, useMemo, useState } from 'react';
import * as XLSX from 'xlsx';
import toast from 'react-hot-toast';
import {
  FaFileUpload,
  FaWhatsapp,
  FaEnvelope,
  FaPlus,
  FaTrash,
  FaUser,
  FaUsers,
  FaCheck,
  FaPaperPlane,
  FaEye,
} from 'react-icons/fa';

import { useAllEventos } from '../../../hooks/useAdmin';
import { useMesas } from '../../../hooks/useMesas';
import {
  useConvidadosEventoParaEnvio,
  useUploadHeaderImagem,
  useEnviarCampanha,
  useEstruturaTemplate,
} from '../../../hooks/useMensagensManuais';
import { normalizePhoneNumber } from '../../ConvidadosNew/componentes/utills/phoneUtils';
import {
  SOURCE_LABELS,
  FONTES_QUE_PRECISAM_EVENTO,
  getFontesDisponiveis,
  isEmail,
} from '../utils/loteUtils';

// Templates cujo botão URL abre o convite de cada convidado (como no envio
// automático). Ao escolher um destes, o botão é preenchido com "Link do convite".
const TEMPLATES_COM_LINK_CONVITE = ['lembrete_confirmados'];

const STATUS_ENTREGA_OPCOES = [
  { value: '', label: 'Todos' },
  { value: 'pending', label: 'Pendente' },
  { value: 'sent', label: 'Enviado' },
  { value: 'delivered', label: 'Entregue' },
  { value: 'read', label: 'Visto' },
  { value: 'failed', label: 'Falha' },
];

const STATUS_CONFIRMACAO_OPCOES = [
  { value: '', label: 'Todos' },
  { value: 'Confirmado', label: 'Confirmado' },
  { value: 'Pendente', label: 'Pendente' },
  { value: 'Recusado', label: 'Recusado' },
];

const parseTextarea = (texto) =>
  texto
    .split(/[\n,]/)
    .map((item) => item.trim())
    .filter(Boolean)
    .map((item) => {
      if (item.includes(':')) {
        const [nome, ...resto] = item.split(':');
        return { nome: nome.trim(), valor: resto.join(':').trim() };
      }
      return { nome: item, valor: item };
    });

/**
 * Formulário único usado nos três fluxos:
 *  - modo "completo"   → novo envio em massa
 *  - modo "reenvio"    → lista de destinatários já fixada (vinda de um lote)
 *  - modo "individual" → um único destinatário
 */
const EnvioForm = ({
  modo = 'completo',
  preset = {},
  destinatariosIniciais = [],
  onEnviado,
  ctaLabel = 'Enviar mensagens',
}) => {
  const listaFixa = modo !== 'completo';

  // ── Configuração base ──────────────────────────────────────────────────────
  const [nomeLote, setNomeLote] = useState(preset.nomeLote || '');
  const [canal, setCanal] = useState(preset.canal || 'whatsapp');
  const [modoContactos, setModoContactos] = useState(preset.modoContactos || 'manual');

  // ── Contactos manuais (modo completo) ──────────────────────────────────────
  const [tipoEntradaManual, setTipoEntradaManual] = useState('textarea');
  const [textareaContactos, setTextareaContactos] = useState('');
  const [contactosArquivo, setContactosArquivo] = useState([]);
  const [fileName, setFileName] = useState('');

  // ── Evento registado ───────────────────────────────────────────────────────
  const [eventoId, setEventoId] = useState(preset.eventoId ? String(preset.eventoId) : '');
  const [eventoSearch, setEventoSearch] = useState('');
  const [filtroMesa, setFiltroMesa] = useState('');
  const [filtroNome, setFiltroNome] = useState('');
  const [filtroEntrega, setFiltroEntrega] = useState('');
  const [filtroConfirmacao, setFiltroConfirmacao] = useState('');
  const [selecionados, setSelecionados] = useState(new Set());

  // ── Lista fixa (reenvio / individual) ──────────────────────────────────────
  const [destinos, setDestinos] = useState(destinatariosIniciais);

  // ── Destinatário individual ────────────────────────────────────────────────
  const [tipoIndividual, setTipoIndividual] = useState(
    preset.modoContactos === 'evento' ? 'convidado' : 'avulso'
  );
  const [avulsoNome, setAvulsoNome] = useState('');
  const [avulsoContacto, setAvulsoContacto] = useState('');

  // ── WhatsApp ───────────────────────────────────────────────────────────────
  const [templateName, setTemplateName] = useState(preset.templateName || '');
  const [languageCode, setLanguageCode] = useState(preset.languageCode || 'pt_PT');
  const [headerImagemUrl, setHeaderImagemUrl] = useState(preset.headerImagemUrl || '');
  const [bodyParams, setBodyParams] = useState(preset.bodyParams || []);
  const [botoes, setBotoes] = useState(preset.botoes || []);

  // ── Email ──────────────────────────────────────────────────────────────────
  const [assunto, setAssunto] = useState(preset.assunto || '');
  const [corpoEmail, setCorpoEmail] = useState(preset.corpoEmail || '');

  const [mostrarPreview, setMostrarPreview] = useState(false);

  const { data: eventos = [] } = useAllEventos();
  const { data: mesas = [] } = useMesas(eventoId || null);

  const precisaListaEvento =
    (modo === 'completo' && modoContactos === 'evento') ||
    (modo === 'individual' && tipoIndividual === 'convidado');

  const { data: convidadosEvento = [], isFetching: carregandoConvidados } =
    useConvidadosEventoParaEnvio(precisaListaEvento && eventoId ? eventoId : null, {
      mesa_id: filtroMesa || undefined,
      nome: filtroNome || undefined,
      status_entrega: filtroEntrega || undefined,
      status_confirmacao: filtroConfirmacao || undefined,
      canal,
    });

  const uploadHeaderImagem = useUploadHeaderImagem();
  const enviarCampanha = useEnviarCampanha();

  // ── Estrutura do template (Meta): cria uma posição por parâmetro/botão ─────
  const [templateDebounced, setTemplateDebounced] = useState(templateName.trim());
  useEffect(() => {
    const id = setTimeout(() => setTemplateDebounced(templateName.trim()), 500);
    return () => clearTimeout(id);
  }, [templateName]);

  const {
    data: estrutura,
    isFetching: carregandoEstrutura,
    error: erroEstrutura,
  } = useEstruturaTemplate(canal === 'whatsapp' ? templateDebounced : '', languageCode);

  // Resposta pode ser de um nome anterior enquanto o novo carrega
  const estruturaAtual = estrutura && estrutura.nome === templateName.trim() ? estrutura : null;
  const botoesDinamicosTemplate = estruturaAtual?.botoes.filter((b) => b.dinamico) || [];

  useEffect(() => {
    if (!estruturaAtual) return;

    // Idioma pedido não existe neste template → usa o que o Meta tem
    if (!estruturaAtual.idiomas_disponiveis.includes(languageCode)) {
      setLanguageCode(estruturaAtual.idioma);
    }

    // Uma posição por {{n}} do corpo, mantendo o que já estava preenchido
    setBodyParams((atuais) =>
      estruturaAtual.body.parametros.map((_, i) => atuais[i] || { origem: 'fixo', valor: '' })
    );

    // Só os botões URL com {{1}} precisam de valor; guardam o índice real no template
    setBotoes((atuais) =>
      botoesDinamicosTemplate.map((b, k) => ({
        tipo: 'url',
        valorOrigem: atuais[k]?.valorOrigem || 'fixo',
        valor: atuais[k]?.valor || '',
        index: b.index,
      }))
    );
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [estruturaAtual]);

  const usaLinkConvite = TEMPLATES_COM_LINK_CONVITE.includes(templateName.trim().toLowerCase());

  // Template com link do convite → primeiro botão = URL dinâmico "convite.link"
  useEffect(() => {
    if (!usaLinkConvite) return;
    setBotoes((atuais) => {
      const primeiro = atuais[0];
      if (primeiro?.tipo === 'url' && primeiro?.valorOrigem === 'dinamico' && primeiro?.valor === 'convite.link') {
        return atuais;
      }
      return [
        { ...primeiro, tipo: 'url', valorOrigem: 'dinamico', valor: 'convite.link' },
        ...atuais.slice(1),
      ];
    });
  }, [usaLinkConvite]);

  // Mantém a lista fixa sincronizada quando o preset chega de forma assíncrona
  useEffect(() => {
    if (listaFixa && destinatariosIniciais.length > 0 && destinos.length === 0) {
      setDestinos(destinatariosIniciais);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [destinatariosIniciais.length]);

  const eventosFiltrados = useMemo(
    () =>
      eventos.filter(
        (ev) =>
          (ev.user_email || '').toLowerCase().includes(eventoSearch.toLowerCase()) ||
          (ev.tipo_evento || '').toLowerCase().includes(eventoSearch.toLowerCase())
      ),
    [eventos, eventoSearch]
  );

  // ── Upload de ficheiro de contactos ────────────────────────────────────────
  const handleFileChange = (e) => {
    const file = e.target.files[0];
    if (!file) return;
    const ext = file.name.split('.').pop().toLowerCase();
    if (!['csv', 'xlsx'].includes(ext)) {
      toast.error('Formato inválido. Use CSV ou XLSX.');
      return;
    }

    setFileName(file.name);
    const reader = new FileReader();
    reader.onload = (ev) => {
      try {
        const workbook = XLSX.read(ev.target.result, { type: ext === 'xlsx' ? 'array' : 'string' });
        const sheet = workbook.Sheets[workbook.SheetNames[0]];
        const jsonData = XLSX.utils.sheet_to_json(sheet);

        const formatados = jsonData
          .map((item) => {
            const rawContact = item.Contacto || item.contacto || item.Telefone || item.telefone || '';
            const contacto = rawContact ? normalizePhoneNumber(rawContact, 'MZ') || rawContact : '';
            return {
              nome: item.Nome || item.nome || '',
              contacto,
              email: item.Email || item.email || '',
            };
          })
          .filter((c) => c.nome && (c.contacto || c.email));

        if (formatados.length === 0) {
          toast.error('Nenhum contacto válido encontrado no ficheiro.');
          return;
        }
        setContactosArquivo(formatados);
        toast.success(`${formatados.length} contacto(s) carregado(s).`);
      } catch (err) {
        console.error(err);
        toast.error('Erro ao ler o ficheiro.');
      }
    };
    if (ext === 'xlsx') reader.readAsArrayBuffer(file);
    else reader.readAsText(file);
  };

  // ── Destinatários manuais resolvidos (modo completo) ───────────────────────
  const destinatariosManuais = useMemo(() => {
    if (tipoEntradaManual === 'arquivo') return contactosArquivo;
    return parseTextarea(textareaContactos).map(({ nome, valor }) => {
      if (canal === 'email' || isEmail(valor)) return { nome, contacto: '', email: valor };
      const contacto = normalizePhoneNumber(valor, 'MZ') || valor;
      return { nome, contacto, email: '' };
    });
  }, [tipoEntradaManual, contactosArquivo, textareaContactos, canal]);

  const temEvento = listaFixa ? !!preset.eventoId : modoContactos === 'evento' && !!eventoId;
  const modoFontes = listaFixa
    ? preset.modoContactos || 'manual'
    : modoContactos;

  const fontesDisponiveis = useMemo(
    () => getFontesDisponiveis({ modoContactos: modoFontes, temEvento }),
    [modoFontes, temEvento]
  );

  // ── Contagem de destinatários actual ───────────────────────────────────────
  const totalDestinatarios = listaFixa
    ? destinos.length
    : modoContactos === 'manual'
    ? destinatariosManuais.length
    : selecionados.size;

  const primeiroDestinatario = listaFixa
    ? destinos[0]
    : modoContactos === 'manual'
    ? destinatariosManuais[0]
    : convidadosEvento.find((c) => selecionados.has(c.id));

  // ── Parâmetros e botões ────────────────────────────────────────────────────
  const addBodyParam = () => setBodyParams((p) => [...p, { origem: 'fixo', valor: '' }]);
  const updateBodyParam = (i, field, value) =>
    setBodyParams((p) => p.map((v, idx) => (idx === i ? { ...v, [field]: value, incerto: false } : v)));
  const removeBodyParam = (i) => setBodyParams((p) => p.filter((_, idx) => idx !== i));

  const addBotao = () => setBotoes((b) => [...b, { tipo: 'url', valorOrigem: 'fixo', valor: '' }]);
  const updateBotao = (i, field, value) =>
    setBotoes((b) => b.map((btn, idx) => (idx === i ? { ...btn, [field]: value, incerto: false } : btn)));
  const removeBotao = (i) => setBotoes((b) => b.filter((_, idx) => idx !== i));

  const handleHeaderImageChange = async (e) => {
    const file = e.target.files[0];
    if (!file) return;
    try {
      const { url } = await uploadHeaderImagem.mutateAsync(file);
      setHeaderImagemUrl(url);
      toast.success('Imagem carregada.');
    } catch (err) {
      console.error(err);
      toast.error('Erro ao carregar imagem.');
    }
  };

  const toggleConvidado = (id) => {
    if (modo === 'individual') {
      const convidado = convidadosEvento.find((c) => c.id === id);
      if (!convidado) return;
      setDestinos([
        {
          key: `conv-${convidado.id}`,
          nome: convidado.nome,
          contacto: convidado.contacto,
          email: '',
          convidado_id: convidado.id,
        },
      ]);
      return;
    }
    setSelecionados((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const toggleTodos = () => {
    if (selecionados.size === convidadosEvento.length) setSelecionados(new Set());
    else setSelecionados(new Set(convidadosEvento.map((c) => c.id)));
  };

  const removerDestino = (key) => setDestinos((d) => d.filter((x) => x.key !== key));

  // ── Destinatário avulso (modo individual) ──────────────────────────────────
  const aplicarAvulso = () => {
    const valor = avulsoContacto.trim();
    if (!valor) {
      toast.error('Indique o contacto ou email do destinatário.');
      return;
    }
    const ehEmail = canal === 'email' || isEmail(valor);
    const contacto = ehEmail ? '' : normalizePhoneNumber(valor, 'MZ') || valor;
    setDestinos([
      {
        key: `avulso-${valor}`,
        nome: avulsoNome.trim() || valor,
        contacto,
        email: ehEmail ? valor : '',
        convidado_id: null,
      },
    ]);
    toast.success('Destinatário definido.');
  };

  // ── Envio ──────────────────────────────────────────────────────────────────
  const construirPayload = () => {
    const payload = {
      nome_lote: nomeLote.trim(),
      canal,
      modo_contactos: listaFixa
        ? destinos.some((d) => d.convidado_id)
          ? 'evento'
          : 'manual'
        : modoContactos,
      evento_id: listaFixa
        ? preset.eventoId || null
        : modoContactos === 'evento'
        ? Number(eventoId)
        : null,
      whatsapp:
        canal === 'whatsapp'
          ? {
              template_name: templateName.trim(),
              language_code: languageCode.trim() || 'pt_PT',
              header_media_url: headerImagemUrl || null,
              body_params: bodyParams.map(({ origem, valor }) => ({ origem, valor })),
              botoes: botoes.map(({ tipo, valorOrigem, valor, index }) => ({ tipo, valorOrigem, valor, index })),
            }
          : undefined,
      email: canal === 'email' ? { assunto: assunto.trim(), corpo_email: corpoEmail } : undefined,
    };

    if (listaFixa) {
      const comConvidado = destinos.filter((d) => d.convidado_id);
      if (comConvidado.length > 0) {
        payload.convidado_ids = comConvidado.map((d) => d.convidado_id);
      } else {
        payload.destinatarios_manuais = destinos.map((d) => ({
          nome: d.nome,
          contacto: d.contacto || '',
          email: d.email || '',
        }));
      }
      return payload;
    }

    if (modoContactos === 'manual') payload.destinatarios_manuais = destinatariosManuais;
    else payload.convidado_ids = Array.from(selecionados);

    return payload;
  };

  const validar = () => {
    if (!nomeLote.trim()) return 'Indique um nome para o lote de envio.';
    if (canal === 'whatsapp' && !templateName.trim()) return 'Indique o nome do template do WhatsApp.';
    if (canal === 'email' && (!assunto.trim() || !corpoEmail.trim()))
      return 'Indique o assunto e o corpo do email.';
    if (totalDestinatarios === 0) return 'Escolha pelo menos um destinatário.';
    if (!listaFixa && modoContactos === 'evento' && !eventoId) return 'Seleccione um evento.';
    return null;
  };

  const erroValidacao = validar();

  const handleEnviar = async () => {
    const erro = validar();
    if (erro) {
      toast.error(erro);
      return;
    }
    try {
      const res = await enviarCampanha.mutateAsync(construirPayload());
      toast.success(`Envio iniciado para ${res.total} destinatário(s).`);
      onEnviado?.(res);
    } catch (err) {
      console.error(err);
      toast.error(err?.response?.data?.error || 'Erro ao iniciar o envio.');
    }
  };

  // ── Pré-visualização simples ───────────────────────────────────────────────
  const previewValor = (def) => {
    if (!def) return '';
    if (def.origem === 'fixo' || def.valorOrigem === 'fixo') return def.valor || '—';
    const fonte = def.valor;
    if (fonte === 'destinatario.nome') return primeiroDestinatario?.nome || '[nome]';
    if (fonte === 'destinatario.contacto')
      return primeiroDestinatario?.contacto || primeiroDestinatario?.email || '[contacto]';
    return `[${SOURCE_LABELS[fonte] || fonte}]`;
  };

  return (
    <div className="emm-form">
      {/* ─────────── Identificação ─────────── */}
      <section className="emm-card">
        <header className="emm-card-head">
          <h3>1. Identificação do envio</h3>
          <p>Serve para encontrar este envio mais tarde no histórico de lotes.</p>
        </header>

        <div className="emm-field">
          <label>Nome do lote</label>
          <input
            className="emm-input"
            placeholder="ex: Convites Casamento Ana &amp; João — Setembro"
            value={nomeLote}
            onChange={(e) => setNomeLote(e.target.value)}
          />
        </div>

        <div className="emm-field">
          <label>Canal</label>
          <div className="emm-pill-group">
            <button
              type="button"
              className={`emm-pill${canal === 'whatsapp' ? ' active' : ''}`}
              onClick={() => setCanal('whatsapp')}
            >
              <FaWhatsapp /> WhatsApp
            </button>
            <button
              type="button"
              className={`emm-pill${canal === 'email' ? ' active' : ''}`}
              onClick={() => setCanal('email')}
            >
              <FaEnvelope /> Email
            </button>
          </div>
        </div>
      </section>

      {/* ─────────── Destinatários ─────────── */}
      <section className="emm-card">
        <header className="emm-card-head">
          <h3>2. Destinatários</h3>
          <p>
            {listaFixa
              ? 'Lista já definida — pode remover quem não quer incluir neste envio.'
              : 'Escolha uma lista de contactos própria ou convidados de um evento registado.'}
          </p>
        </header>

        {/* Lista fixa: reenvio ou individual já resolvido */}
        {listaFixa && (
          <>
            {modo === 'individual' && (
              <div className="emm-pill-group emm-mb">
                <button
                  type="button"
                  className={`emm-pill emm-pill-sm${tipoIndividual === 'avulso' ? ' active' : ''}`}
                  onClick={() => {
                    setTipoIndividual('avulso');
                    setDestinos([]);
                  }}
                >
                  <FaUser /> Contacto avulso
                </button>
                <button
                  type="button"
                  className={`emm-pill emm-pill-sm${tipoIndividual === 'convidado' ? ' active' : ''}`}
                  onClick={() => {
                    setTipoIndividual('convidado');
                    setDestinos([]);
                  }}
                >
                  <FaUsers /> Convidado de um evento
                </button>
              </div>
            )}

            {modo === 'individual' && tipoIndividual === 'avulso' && (
              <div className="emm-grid-2">
                <div className="emm-field">
                  <label>Nome</label>
                  <input
                    className="emm-input"
                    placeholder="Nome do destinatário"
                    value={avulsoNome}
                    onChange={(e) => setAvulsoNome(e.target.value)}
                  />
                </div>
                <div className="emm-field">
                  <label>{canal === 'email' ? 'Email' : 'Telefone'}</label>
                  <div className="emm-inline">
                    <input
                      className="emm-input"
                      placeholder={canal === 'email' ? 'nome@email.com' : '+258 84 123 4567'}
                      value={avulsoContacto}
                      onChange={(e) => setAvulsoContacto(e.target.value)}
                      onBlur={() => avulsoContacto.trim() && aplicarAvulso()}
                    />
                    <button type="button" className="emm-btn-ghost" onClick={aplicarAvulso}>
                      <FaCheck /> Definir
                    </button>
                  </div>
                </div>
              </div>
            )}

            {modo === 'individual' && tipoIndividual === 'convidado' && (
              <>
                <div className="emm-field">
                  <label>Evento</label>
                  <input
                    className="emm-input"
                    placeholder="Pesquisar evento por email ou tipo…"
                    value={eventoSearch}
                    onChange={(e) => setEventoSearch(e.target.value)}
                  />
                </div>
                <div className="emm-chip-scroll">
                  {eventosFiltrados.slice(0, 30).map((ev) => (
                    <button
                      key={ev.id}
                      type="button"
                      className={`emm-pill emm-pill-sm${String(eventoId) === String(ev.id) ? ' active' : ''}`}
                      onClick={() => {
                        setEventoId(String(ev.id));
                        setDestinos([]);
                      }}
                    >
                      {ev.user_email || `Evento #${ev.id}`} · {ev.tipo_evento}
                    </button>
                  ))}
                  {eventosFiltrados.length === 0 && <p className="emm-hint">Nenhum evento encontrado.</p>}
                </div>

                {eventoId && (
                  <>
                    <div className="emm-field">
                      <label>Procurar convidado</label>
                      <input
                        className="emm-input"
                        placeholder="Escreva o nome do convidado…"
                        value={filtroNome}
                        onChange={(e) => setFiltroNome(e.target.value)}
                      />
                    </div>
                    <div className="emm-lista-scroll emm-lista-sm">
                      {carregandoConvidados && <p className="emm-hint">A carregar convidados…</p>}
                      {!carregandoConvidados && convidadosEvento.length === 0 && (
                        <p className="emm-hint">Nenhum convidado encontrado.</p>
                      )}
                      {convidadosEvento.slice(0, 80).map((c) => (
                        <button
                          key={c.id}
                          type="button"
                          className={`emm-guest-row${destinos[0]?.convidado_id === c.id ? ' active' : ''}`}
                          onClick={() => toggleConvidado(c.id)}
                        >
                          <span className="emm-guest-nome">{c.nome}</span>
                          <span className="emm-guest-meta">{c.contacto}</span>
                          {c.mesa_name && <span className="emm-tag">{c.mesa_name}</span>}
                          <span className="emm-tag">{c.status}</span>
                        </button>
                      ))}
                    </div>
                  </>
                )}
              </>
            )}

            <div className="emm-destinos">
              <div className="emm-destinos-head">
                <strong>{destinos.length}</strong> destinatário(s) neste envio
              </div>
              <div className="emm-destinos-chips">
                {destinos.length === 0 && <p className="emm-hint">Ainda não há destinatários definidos.</p>}
                {destinos.slice(0, 200).map((d) => (
                  <span key={d.key} className="emm-destino-chip">
                    <span className="emm-destino-nome">{d.nome}</span>
                    <span className="emm-destino-contacto">{d.contacto || d.email}</span>
                    {d.status && <span className={`emm-dot emm-dot-${d.status}`} title={d.status} />}
                    <button type="button" onClick={() => removerDestino(d.key)} title="Remover">
                      ×
                    </button>
                  </span>
                ))}
              </div>
            </div>
          </>
        )}

        {/* Modo completo */}
        {!listaFixa && (
          <>
            <div className="emm-pill-group emm-mb">
              <button
                type="button"
                className={`emm-pill${modoContactos === 'manual' ? ' active' : ''}`}
                onClick={() => setModoContactos('manual')}
              >
                Lista de contactos
              </button>
              <button
                type="button"
                className={`emm-pill${modoContactos === 'evento' ? ' active' : ''}`}
                onClick={() => setModoContactos('evento')}
              >
                Convidados de um evento
              </button>
            </div>

            {modoContactos === 'manual' && (
              <>
                <div className="emm-pill-group emm-mb">
                  <button
                    type="button"
                    className={`emm-pill emm-pill-sm${tipoEntradaManual === 'textarea' ? ' active' : ''}`}
                    onClick={() => setTipoEntradaManual('textarea')}
                  >
                    Lista (texto)
                  </button>
                  <button
                    type="button"
                    className={`emm-pill emm-pill-sm${tipoEntradaManual === 'arquivo' ? ' active' : ''}`}
                    onClick={() => setTipoEntradaManual('arquivo')}
                  >
                    Upload de ficheiro
                  </button>
                </div>

                {tipoEntradaManual === 'textarea' ? (
                  <textarea
                    className="emm-textarea"
                    rows={5}
                    placeholder={
                      canal === 'email'
                        ? 'joao@email.com, Maria:maria@email.com, …'
                        : 'João:+258841234567, +258849876543, …'
                    }
                    value={textareaContactos}
                    onChange={(e) => setTextareaContactos(e.target.value)}
                  />
                ) : (
                  <div className="emm-upload-box">
                    <label className="emm-upload-label">
                      <FaFileUpload />
                      <span>{fileName || 'Escolher ficheiro CSV ou XLSX'}</span>
                      <input type="file" accept=".csv,.xlsx" onChange={handleFileChange} hidden />
                    </label>
                  </div>
                )}

                <p className="emm-hint">
                  {destinatariosManuais.length > 0
                    ? `${destinatariosManuais.length} contacto(s) prontos para envio.`
                    : 'Separe por vírgula ou linha. Use "Nome:contacto" para incluir o nome.'}
                </p>
              </>
            )}

            {modoContactos === 'evento' && (
              <>
                <div className="emm-field">
                  <label>Pesquisar evento</label>
                  <input
                    className="emm-input"
                    placeholder="Pesquisar por email ou tipo de evento…"
                    value={eventoSearch}
                    onChange={(e) => setEventoSearch(e.target.value)}
                  />
                </div>
                <div className="emm-chip-scroll">
                  {eventosFiltrados.slice(0, 30).map((ev) => (
                    <button
                      key={ev.id}
                      type="button"
                      className={`emm-pill emm-pill-sm${String(eventoId) === String(ev.id) ? ' active' : ''}`}
                      onClick={() => {
                        setEventoId(String(ev.id));
                        setSelecionados(new Set());
                      }}
                    >
                      {ev.user_email || `Evento #${ev.id}`} · {ev.tipo_evento}
                    </button>
                  ))}
                  {eventosFiltrados.length === 0 && <p className="emm-hint">Nenhum evento encontrado.</p>}
                </div>

                {eventoId && (
                  <>
                    <div className="emm-filtros-grid">
                      <div className="emm-field">
                        <label>Mesa</label>
                        <select
                          className="emm-select"
                          value={filtroMesa}
                          onChange={(e) => setFiltroMesa(e.target.value)}
                        >
                          <option value="">Todas</option>
                          {mesas.map((m) => (
                            <option key={m.id} value={m.id}>
                              {m.name}
                            </option>
                          ))}
                        </select>
                      </div>
                      <div className="emm-field">
                        <label>Nome</label>
                        <input
                          className="emm-input"
                          placeholder="Filtrar por nome…"
                          value={filtroNome}
                          onChange={(e) => setFiltroNome(e.target.value)}
                        />
                      </div>
                      <div className="emm-field">
                        <label>Status de entrega</label>
                        <select
                          className="emm-select"
                          value={filtroEntrega}
                          onChange={(e) => setFiltroEntrega(e.target.value)}
                        >
                          {STATUS_ENTREGA_OPCOES.map((o) => (
                            <option key={o.value} value={o.value}>
                              {o.label}
                            </option>
                          ))}
                        </select>
                      </div>
                      <div className="emm-field">
                        <label>Status de confirmação</label>
                        <select
                          className="emm-select"
                          value={filtroConfirmacao}
                          onChange={(e) => setFiltroConfirmacao(e.target.value)}
                        >
                          {STATUS_CONFIRMACAO_OPCOES.map((o) => (
                            <option key={o.value} value={o.value}>
                              {o.label}
                            </option>
                          ))}
                        </select>
                      </div>
                    </div>

                    <div className="emm-lista-convidados">
                      <div className="emm-lista-header">
                        <label className="emm-checkbox-row">
                          <input
                            type="checkbox"
                            checked={
                              convidadosEvento.length > 0 && selecionados.size === convidadosEvento.length
                            }
                            onChange={toggleTodos}
                          />
                          Seleccionar todos ({convidadosEvento.length})
                        </label>
                        <span className="emm-hint">{selecionados.size} seleccionado(s)</span>
                      </div>

                      {carregandoConvidados ? (
                        <p className="emm-hint">A carregar convidados…</p>
                      ) : convidadosEvento.length === 0 ? (
                        <p className="emm-hint">Nenhum convidado encontrado com estes filtros.</p>
                      ) : (
                        <div className="emm-lista-scroll">
                          {convidadosEvento.map((c) => (
                            <label key={c.id} className="emm-checkbox-row">
                              <input
                                type="checkbox"
                                checked={selecionados.has(c.id)}
                                onChange={() => toggleConvidado(c.id)}
                              />
                              <span className="emm-guest-nome">{c.nome}</span>
                              <span className="emm-guest-meta">{c.contacto}</span>
                              {c.mesa_name && <span className="emm-tag">{c.mesa_name}</span>}
                              <span className="emm-tag">{c.status}</span>
                              <span className="emm-tag">
                                {canal === 'email'
                                  ? c.email_message_status || 'pendente'
                                  : c.whatsapp_message_status || 'pendente'}
                              </span>
                            </label>
                          ))}
                        </div>
                      )}
                    </div>
                  </>
                )}
              </>
            )}
          </>
        )}
      </section>

      {/* ─────────── Conteúdo ─────────── */}
      <section className="emm-card">
        <header className="emm-card-head">
          <h3>3. Conteúdo da mensagem</h3>
          <p>
            {canal === 'whatsapp'
              ? 'Configure o template aprovado, os parâmetros do corpo e os botões.'
              : 'Escreva o assunto e o corpo do email. Suporta HTML e variáveis.'}
          </p>
        </header>

        {canal === 'whatsapp' ? (
          <>
            <div className="emm-grid-2">
              <div className="emm-field">
                <label>Nome do template</label>
                <input
                  className="emm-input"
                  placeholder="ex: promo_evento_setembro"
                  value={templateName}
                  onChange={(e) => setTemplateName(e.target.value)}
                />
              </div>
              <div className="emm-field">
                <label>Idioma</label>
                <input
                  className="emm-input"
                  placeholder="pt_PT"
                  value={languageCode}
                  onChange={(e) => setLanguageCode(e.target.value)}
                />
              </div>
            </div>

            {templateName.trim().length >= 3 && (
              <div className="emm-template-info">
                {carregandoEstrutura && !estruturaAtual ? (
                  <p className="emm-hint">A procurar o template no WhatsApp…</p>
                ) : erroEstrutura && !estruturaAtual ? (
                  <p className="emm-warn">
                    ⚠️ {erroEstrutura.response?.data?.error || 'Não foi possível carregar o template.'} Pode
                    configurar os parâmetros manualmente.
                  </p>
                ) : estruturaAtual ? (
                  <>
                    <div className="emm-template-chips">
                      <span className={`emm-chip${estruturaAtual.status === 'APPROVED' ? ' ok' : ' warn'}`}>
                        {estruturaAtual.status}
                      </span>
                      <span className="emm-chip">{estruturaAtual.categoria}</span>
                      <span className="emm-chip">{estruturaAtual.body.parametros.length} parâmetro(s) no corpo</span>
                      <span className="emm-chip">{botoesDinamicosTemplate.length} botão(ões) dinâmico(s)</span>
                      {estruturaAtual.header && <span className="emm-chip">Header: {estruturaAtual.header.formato}</span>}
                    </div>
                    {estruturaAtual.body.texto && (
                      <p className="emm-template-texto">
                        {estruturaAtual.body.texto.split(/(\{\{\s*[\w]+\s*\}\})/g).map((parte, i) =>
                          /^\{\{/.test(parte) ? (
                            <mark key={i} className="emm-template-var">{parte}</mark>
                          ) : (
                            <span key={i}>{parte}</span>
                          )
                        )}
                      </p>
                    )}
                    {estruturaAtual.status !== 'APPROVED' && (
                      <p className="emm-warn">⚠️ Este template ainda não está aprovado — o envio vai falhar.</p>
                    )}
                    {estruturaAtual.formato_parametros === 'NAMED' && (
                      <p className="emm-warn">
                        ⚠️ Este template usa parâmetros com nome ({'{{nome}}'}), que o envio manual ainda não suporta.
                      </p>
                    )}
                    {estruturaAtual.header?.formato === 'IMAGE' && !headerImagemUrl && (
                      <p className="emm-warn">⚠️ Este template tem imagem no header — carregue uma imagem abaixo.</p>
                    )}
                    {estruturaAtual.header?.parametros.length > 0 && (
                      <p className="emm-warn">
                        ⚠️ O header deste template tem texto com parâmetros, que o envio manual ainda não suporta.
                      </p>
                    )}
                  </>
                ) : null}
              </div>
            )}

            <div className="emm-field">
              <label>Header — imagem (opcional)</label>
              <div className="emm-upload-box">
                <label className="emm-upload-label">
                  <FaFileUpload />
                  <span>{uploadHeaderImagem.isPending ? 'A carregar…' : 'Escolher imagem'}</span>
                  <input type="file" accept="image/*" onChange={handleHeaderImageChange} hidden />
                </label>
                {headerImagemUrl && (
                  <div className="emm-header-preview">
                    <img src={headerImagemUrl} alt="Header" />
                    <button type="button" className="emm-btn-link" onClick={() => setHeaderImagemUrl('')}>
                      Remover imagem
                    </button>
                  </div>
                )}
              </div>
            </div>

            <div className="emm-field">
              <div className="emm-field-header">
                <label>Parâmetros do corpo</label>
                {!estruturaAtual && (
                  <button type="button" className="emm-btn-link" onClick={addBodyParam}>
                    <FaPlus /> Adicionar {'{{' + (bodyParams.length + 1) + '}}'}
                  </button>
                )}
              </div>
              {bodyParams.length === 0 && <p className="emm-hint">Este template não tem parâmetros dinâmicos.</p>}
              {bodyParams.map((param, i) => (
                <div key={i} className={`emm-dynamic-row${param.incerto ? ' incerto' : ''}`}>
                  <span className="emm-pos">{'{{' + (i + 1) + '}}'}</span>
                  <select
                    className="emm-select emm-select-origem"
                    value={param.origem}
                    onChange={(e) => updateBodyParam(i, 'origem', e.target.value)}
                  >
                    <option value="fixo">Fixo</option>
                    <option value="dinamico">Dinâmico</option>
                  </select>
                  {param.origem === 'dinamico' ? (
                    <select
                      className="emm-select"
                      value={param.valor}
                      onChange={(e) => updateBodyParam(i, 'valor', e.target.value)}
                    >
                      <option value="">Escolher fonte…</option>
                      {fontesDisponiveis.map((f) => (
                        <option key={f} value={f}>
                          {SOURCE_LABELS[f]}
                        </option>
                      ))}
                    </select>
                  ) : (
                    <input
                      className="emm-input"
                      value={param.valor}
                      onChange={(e) => updateBodyParam(i, 'valor', e.target.value)}
                      placeholder="Valor do parâmetro"
                    />
                  )}
                  {!estruturaAtual && (
                    <button type="button" className="emm-icon-btn" onClick={() => removeBodyParam(i)}>
                      <FaTrash />
                    </button>
                  )}
                </div>
              ))}
              {bodyParams.some((p) => p.incerto) && (
                <p className="emm-warn">
                  ⚠️ Alguns parâmetros variavam entre destinatários no envio original e não foi possível
                  identificar a fonte. Confirme antes de reenviar.
                </p>
              )}
              {bodyParams.some(
                (p) => p.origem === 'dinamico' && !temEvento && FONTES_QUE_PRECISAM_EVENTO.includes(p.valor)
              ) && <p className="emm-warn">⚠️ Estas fontes precisam de um evento associado.</p>}
            </div>

            <div className="emm-field">
              <div className="emm-field-header">
                <label>Botões</label>
                {!estruturaAtual && (
                  <button type="button" className="emm-btn-link" onClick={addBotao}>
                    <FaPlus /> Adicionar botão
                  </button>
                )}
              </div>
              {botoes.length === 0 && <p className="emm-hint">Este template não tem botões dinâmicos.</p>}
              {botoes.map((botao, i) => {
                const infoTemplate = estruturaAtual?.botoes.find((b) => b.index === botao.index);
                return (
                <div key={i} className={`emm-dynamic-row${botao.incerto ? ' incerto' : ''}`}>
                  {infoTemplate ? (
                    <span className="emm-pos" title={infoTemplate.url}>
                      {infoTemplate.texto}
                      <small className="emm-btn-url">{infoTemplate.url}</small>
                    </span>
                  ) : (
                  <select
                    className="emm-select"
                    value={botao.tipo}
                    onChange={(e) => updateBotao(i, 'tipo', e.target.value)}
                  >
                    <option value="url">Link (URL)</option>
                    <option value="phone_number">Telefone</option>
                    <option value="quick_reply">Resposta rápida</option>
                  </select>
                  )}
                  <select
                    className="emm-select emm-select-origem"
                    value={botao.valorOrigem}
                    onChange={(e) => updateBotao(i, 'valorOrigem', e.target.value)}
                  >
                    <option value="fixo">Fixo</option>
                    <option value="dinamico">Dinâmico</option>
                  </select>
                  {botao.valorOrigem === 'dinamico' ? (
                    <select
                      className="emm-select"
                      value={botao.valor}
                      onChange={(e) => updateBotao(i, 'valor', e.target.value)}
                    >
                      <option value="">Escolher fonte…</option>
                      {fontesDisponiveis.map((f) => (
                        <option key={f} value={f}>
                          {SOURCE_LABELS[f]}
                        </option>
                      ))}
                    </select>
                  ) : (
                    <input
                      className="emm-input"
                      value={botao.valor}
                      onChange={(e) => updateBotao(i, 'valor', e.target.value)}
                      placeholder={
                        botao.tipo === 'url' ? 'https://…' : botao.tipo === 'phone_number' ? '+258…' : 'payload'
                      }
                    />
                  )}
                  {!estruturaAtual && (
                    <button type="button" className="emm-icon-btn" onClick={() => removeBotao(i)}>
                      <FaTrash />
                    </button>
                  )}
                </div>
                );
              })}
              <p className="emm-hint">
                💡 Use "Link do convite" num botão URL para enviar o RSVP personalizado de cada convidado.
              </p>
              {usaLinkConvite && modoFontes !== 'evento' && (
                <p className="emm-hint">
                  ⚠️ O template "{templateName.trim()}" usa o link do convite de cada convidado — escolha
                  "Convidados de um evento" para que o botão funcione.
                </p>
              )}
            </div>
          </>
        ) : (
          <>
            <div className="emm-field">
              <label>Assunto</label>
              <input
                className="emm-input"
                placeholder="ex: Convite, {{destinatario.nome}}!"
                value={assunto}
                onChange={(e) => setAssunto(e.target.value)}
              />
            </div>
            <div className="emm-field">
              <label>Corpo (HTML suportado)</label>
              <textarea
                className="emm-textarea"
                rows={9}
                placeholder="Olá {{destinatario.nome}}, está na mesa {{convidado.mesa}}…"
                value={corpoEmail}
                onChange={(e) => setCorpoEmail(e.target.value)}
              />
            </div>
            <div className="emm-placeholders-box">
              <p className="emm-hint">Variáveis disponíveis (clique para copiar):</p>
              <div className="emm-placeholders-list">
                {fontesDisponiveis.map((f) => (
                  <button
                    key={f}
                    type="button"
                    className="emm-tag emm-placeholder-tag"
                    onClick={() => {
                      navigator.clipboard?.writeText(`{{${f}}}`);
                      toast.success('Variável copiada.');
                    }}
                  >
                    {'{{' + f + '}}'} — {SOURCE_LABELS[f]}
                  </button>
                ))}
              </div>
            </div>
          </>
        )}
      </section>

      {/* ─────────── Pré-visualização ─────────── */}
      {mostrarPreview && (
        <section className="emm-card emm-preview">
          <header className="emm-card-head">
            <h3>Pré-visualização</h3>
            <p>Como fica para {primeiroDestinatario?.nome || 'o primeiro destinatário'}.</p>
          </header>
          {canal === 'whatsapp' ? (
            <div className="emm-preview-bubble">
              {headerImagemUrl && <img src={headerImagemUrl} alt="Header" />}
              <div className="emm-preview-template">{templateName || 'template_sem_nome'}</div>
              {bodyParams.length === 0 && <p className="emm-hint">Sem parâmetros dinâmicos.</p>}
              {bodyParams.map((p, i) => (
                <p key={i}>
                  <span className="emm-pos">{'{{' + (i + 1) + '}}'}</span> {previewValor(p)}
                </p>
              ))}
              {botoes.map((b, i) => (
                <div key={i} className="emm-preview-btn">
                  {b.tipo === 'url' ? '🔗' : b.tipo === 'phone_number' ? '📞' : '💬'}{' '}
                  {previewValor({ ...b, origem: b.valorOrigem })}
                </div>
              ))}
            </div>
          ) : (
            <div className="emm-preview-email">
              <div className="emm-preview-assunto">{assunto || '(sem assunto)'}</div>
              <div
                className="emm-preview-corpo"
                dangerouslySetInnerHTML={{ __html: corpoEmail || '<p>(sem corpo)</p>' }}
              />
            </div>
          )}
        </section>
      )}

      {/* ─────────── Barra de acção ─────────── */}
      <div className="emm-action-bar">
        <div className="emm-action-info">
          <strong>{totalDestinatarios}</strong> destinatário(s) · {canal === 'whatsapp' ? 'WhatsApp' : 'Email'}
          {erroValidacao && <span className="emm-action-erro">{erroValidacao}</span>}
        </div>
        <div className="emm-action-buttons">
          <button type="button" className="emm-btn-ghost" onClick={() => setMostrarPreview((v) => !v)}>
            <FaEye /> {mostrarPreview ? 'Ocultar' : 'Pré-visualizar'}
          </button>
          <button
            type="button"
            className="emm-btn-primary"
            onClick={handleEnviar}
            disabled={!!erroValidacao || enviarCampanha.isPending}
          >
            <FaPaperPlane /> {enviarCampanha.isPending ? 'A enviar…' : ctaLabel}
          </button>
        </div>
      </div>
    </div>
  );
};

export default EnvioForm;
