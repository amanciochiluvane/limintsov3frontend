// ════════════════════════════════════════════════════════════════════════════
// Utilitários partilhados do módulo "Envio manual".
// Tudo aqui é lógica de frontend — não depende de endpoints novos no backend.
// ════════════════════════════════════════════════════════════════════════════

export const STATUS_LABELS = {
  pendente: 'Pendente',
  enviado: 'Enviado',
  entregue: 'Entregue',
  visto: 'Visto',
  falha: 'Falha',
};

export const STATUS_COLORS = {
  pendente: 'slate',
  enviado: 'indigo',
  entregue: 'emerald',
  visto: 'teal',
  falha: 'rose',
};

// Fontes dinâmicas — têm de bater certo com AVAILABLE_SOURCES no backend.
export const SOURCE_LABELS = {
  'destinatario.nome': 'Nome do destinatário',
  'destinatario.contacto': 'Contacto usado no envio',
  'convidado.mesa': 'Mesa do convidado',
  'protagonistas.nomes': 'Nomes dos protagonistas',
  'evento.tipo_formatado': 'Tipo de evento',
  'evento.data_formatada': 'Data do evento',
  'evento.local': 'Local do evento',
  'convite.link': 'Link do convite (do convidado)',
};

export const FONTES_QUE_PRECISAM_EVENTO = [
  'protagonistas.nomes',
  'evento.tipo_formatado',
  'evento.data_formatada',
  'evento.local',
];

export const getFontesDisponiveis = ({ modoContactos, temEvento }) => {
  const fontes = ['destinatario.nome', 'destinatario.contacto'];
  if (modoContactos === 'evento') fontes.push('convidado.mesa', 'convite.link');
  if (temEvento) fontes.push(...FONTES_QUE_PRECISAM_EVENTO);
  return fontes;
};

// ─── Formatação ──────────────────────────────────────────────────────────────

export const formatDateTime = (value) =>
  value
    ? new Date(value).toLocaleString('pt-PT', {
        day: '2-digit',
        month: 'short',
        hour: '2-digit',
        minute: '2-digit',
      })
    : '—';

export const formatDateLong = (value) =>
  value
    ? new Date(value).toLocaleString('pt-PT', {
        day: '2-digit',
        month: 'long',
        year: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
      })
    : '—';

export const isEmail = (value) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(String(value || '').trim());

// ─── Telefones ───────────────────────────────────────────────────────────────

export const onlyDigits = (value) => String(value || '').replace(/\D/g, '');

/**
 * Chave usada para cruzar mensagens recebidas (from_number) com os
 * destinatários de um lote. Usa os últimos 9 dígitos para ser tolerante a
 * prefixos internacionais escritos de formas diferentes (+258, 258, 00258…).
 */
export const phoneKey = (value) => {
  const digits = onlyDigits(value);
  return digits.length > 9 ? digits.slice(-9) : digits;
};

// ─── JSON vindo do Postgres (pode chegar como string ou já como array) ───────

export const parseJsonArray = (value) => {
  if (!value) return [];
  if (Array.isArray(value)) return value;
  try {
    const parsed = JSON.parse(value);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
};

// ─── Resumo de um lote a partir das suas linhas ──────────────────────────────

export const resumirLote = (rows = []) => {
  const base = {
    total: rows.length,
    pendente: 0,
    enviado: 0,
    entregue: 0,
    visto: 0,
    falha: 0,
  };
  rows.forEach((r) => {
    if (base[r.status] !== undefined) base[r.status] += 1;
  });
  const alcancadas = base.enviado + base.entregue + base.visto;
  base.taxaSucesso = base.total ? Math.round((alcancadas / base.total) * 100) : 0;
  return base;
};

export const getLoteConfig = (rows = []) => {
  const first = rows[0] || {};
  return {
    lote_id: first.lote_id,
    nome_lote: first.nome_lote || 'Sem nome',
    canal: first.canal || 'whatsapp',
    modo_contactos: first.modo_contactos || (first.convidado_id ? 'evento' : 'manual'),
    evento_id: first.evento_id || null,
    tipo_evento: first.tipo_evento || null,
    template_name: first.template_name || '',
    language_code: first.language_code || 'pt_PT',
    header_media_url: first.header_media_url || '',
    assunto: first.assunto || '',
    corpo_email: first.corpo_email || '',
    created_at: first.created_at || null,
  };
};

// ─── Inferência dos parâmetros dinâmicos ─────────────────────────────────────
// O backend guarda os parâmetros JÁ RESOLVIDOS por destinatário. Para permitir
// reenviar/editar um lote, comparamos o valor entre destinatários: se varia,
// era um campo dinâmico e tentamos adivinhar a fonte; se é igual para todos,
// era um valor fixo.

const adivinharFonte = (rows, valores) => {
  const iguaisA = (getter) => rows.every((r, i) => (valores[i] || '') === (getter(r) || ''));

  if (iguaisA((r) => r.nome_destinatario)) return 'destinatario.nome';
  if (iguaisA((r) => r.contacto)) return 'destinatario.contacto';
  // Link completo, ou só o caminho (botões URL guardam "api/convidados/s/CODE")
  if (valores.every((v) => /^(https?:\/\/|api\/convidados\/s\/)/i.test(v || ''))) return 'convite.link';
  return null;
};

export const inferBodyParams = (rows = []) => {
  if (rows.length === 0) return [];
  const listas = rows.map((r) => parseJsonArray(r.body_params));
  const tamanho = listas.reduce((max, l) => Math.max(max, l.length), 0);

  return Array.from({ length: tamanho }, (_, i) => {
    const valores = listas.map((l) => l[i] ?? '');
    const unicos = new Set(valores);

    if (unicos.size <= 1) return { origem: 'fixo', valor: valores[0] || '' };

    const fonte = adivinharFonte(rows, valores);
    if (fonte) return { origem: 'dinamico', valor: fonte };
    return { origem: 'fixo', valor: valores[0] || '', incerto: true };
  });
};

export const inferBotoes = (rows = []) => {
  if (rows.length === 0) return [];
  const listas = rows.map((r) => parseJsonArray(r.botoes));
  const tamanho = listas.reduce((max, l) => Math.max(max, l.length), 0);

  return Array.from({ length: tamanho }, (_, i) => {
    const itens = listas.map((l) => l[i] || {});
    const tipo = itens.find((b) => b.tipo)?.tipo || 'url';
    const index = itens.find((b) => Number.isInteger(b.index))?.index;
    const comIndex = Number.isInteger(index) ? { index } : {};
    const valores = itens.map((b) => b.valor ?? '');
    const unicos = new Set(valores);

    if (unicos.size <= 1) return { tipo, valorOrigem: 'fixo', valor: valores[0] || '', ...comIndex };

    const fonte = adivinharFonte(rows, valores);
    if (fonte) return { tipo, valorOrigem: 'dinamico', valor: fonte, ...comIndex };
    return { tipo, valorOrigem: 'fixo', valor: valores[0] || '', incerto: true, ...comIndex };
  });
};

// ─── Construção de payloads de (re)envio ─────────────────────────────────────

/**
 * Reenvio exacto de UMA linha já existente: usa os valores já resolvidos
 * dessa linha como valores fixos, garantindo uma cópia fiel da mensagem.
 */
export const buildPayloadFromRow = (row, nomeLote) => {
  const isEvento = !!row.convidado_id && !!row.evento_id;

  return {
    nome_lote: nomeLote || `${row.nome_lote || 'Envio'} — reenvio`,
    canal: row.canal,
    modo_contactos: isEvento ? 'evento' : 'manual',
    evento_id: row.evento_id || null,
    whatsapp:
      row.canal === 'whatsapp'
        ? {
            template_name: row.template_name,
            language_code: row.language_code || 'pt_PT',
            header_media_url: row.header_media_url || null,
            body_params: parseJsonArray(row.body_params).map((v) => ({ origem: 'fixo', valor: v })),
            botoes: parseJsonArray(row.botoes).map((b) => ({
              tipo: b.tipo,
              valorOrigem: 'fixo',
              valor: b.valor,
              ...(Number.isInteger(b.index) ? { index: b.index } : {}),
            })),
          }
        : undefined,
    email:
      row.canal === 'email'
        ? { assunto: row.assunto || '', corpo_email: row.corpo_email || '' }
        : undefined,
    convidado_ids: isEvento ? [row.convidado_id] : undefined,
    destinatarios_manuais: isEvento
      ? undefined
      : [
          {
            nome: row.nome_destinatario || row.contacto,
            contacto: row.canal === 'email' ? '' : row.contacto,
            email: row.canal === 'email' ? row.contacto : '',
          },
        ],
  };
};

/** Converte linhas de um lote em destinatários utilizáveis por um novo envio. */
export const rowsToDestinatarios = (rows = []) =>
  rows.map((r) => ({
    key: `row-${r.id}`,
    nome: r.nome_destinatario || r.contacto,
    contacto: r.canal === 'email' ? '' : r.contacto,
    email: r.canal === 'email' ? r.contacto : '',
    convidado_id: r.convidado_id || null,
    status: r.status,
  }));
