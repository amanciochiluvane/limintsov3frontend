// Convite publicado, como o convidado o vê. /c/:slug?token=...
import { useEffect, useMemo, useState } from 'react';
import { apiError, conviteApi, type EventoContexto } from '../api';
import { migrateDocument } from '../documento/migrations';
import type { Action, InviteDoc } from '../documento/schema';
import type { InviteContext } from '../documento/variables';
import { InviteRenderer } from '../render/InviteRenderer';
import type { RsvpHandler, RsvpState } from '../render/widgets';
import type { GuestbookHandler } from '../render/extras';
import axios from 'axios';

type Guest = Awaited<ReturnType<typeof conviteApi.convidado>>;

export function PublicInvitePage({ slug, token }: { slug: string; token: string | null }) {
  const [data, setData] = useState<{ doc: InviteDoc; evento: EventoContexto } | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [guest, setGuest] = useState<Guest | null>(null);

  useEffect(() => {
    conviteApi.publico(slug)
      .then((r) => {
        setData({ doc: migrateDocument(r.documento), evento: r.evento });
        document.title = r.documento.meta?.title || 'Convite';
      })
      .catch((e) => setError(apiError(e)));
  }, [slug]);

  useEffect(() => {
    if (token) conviteApi.convidado(token).then(setGuest).catch(() => setGuest(null));
  }, [token]);

  const ctx = useMemo<InviteContext>(() => ({
    evento: data?.evento ?? null,
    convidado: guest ? { nome: guest.nome, mesa: guest.mesa, validade: guest.validade } : null,
  }), [data?.evento, guest]);

  const rsvp = useMemo<RsvpHandler>(() => ({
    state: guest && token
      ? { status: guest.status, maxPeople: Number(guest.validade) || 1, confirmedPeople: guest.numero_confirmado } satisfies RsvpState
      : null,
    submit: async (attending, people) => {
      if (!token) return;
      const r = await conviteApi.responder(token, attending, people);
      setGuest((g) => (g ? { ...g, status: r.status, numero_confirmado: r.numero_confirmado } : g));
    },
  }), [guest, token]);

  const guestbook = useMemo<GuestbookHandler | undefined>(() => {
    const id = data?.evento?.id;
    if (!id) return undefined;
    const base = `${import.meta.env.VITE_APP_BACKEND_URL}/api/felicitacoes`;
    return {
      list: () => axios.get(`${base}/${id}`).then((r) => (r.data?.data ?? []).map((f: { id: number; nome_felicitante: string; mensagem: string; created_at: string }) => ({ id: f.id, nome: f.nome_felicitante, mensagem: f.mensagem, data: f.created_at }))),
      submit: (nome, mensagem) => axios.post(base, { evento_id: id, nome_felicitante: nome, mensagem }).then(() => undefined),
    };
  }, [data?.evento?.id]);

  const onAction = (action: Action) => {
    const ev = data?.evento;
    if (action.kind === 'rsvp') {
      document.getElementById('confirmar')?.scrollIntoView({ behavior: 'smooth', block: 'center' });
    } else if (action.kind === 'map' && ev) {
      const q = ev.mapa?.startsWith('http') ? ev.mapa : `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(ev.local ?? '')}`;
      window.open(q, '_blank', 'noopener');
    } else if (action.kind === 'calendar' && ev?.data && data) {
      downloadIcs(data.doc.meta.title, ev);
    }
  };

  if (error) return <Centered>{error === 'Convite não encontrado' ? 'Este convite não existe ou ainda não foi publicado.' : error}</Centered>;
  if (!data) return <Centered><span className="inv-loading-dot" />A abrir o convite…</Centered>;

  return <InviteRenderer doc={data.doc} mode="live" ctx={ctx} rsvp={rsvp} guestbook={guestbook} onAction={onAction} style={{ minHeight: '100svh' }} />;
}

function Centered({ children }: { children: React.ReactNode }) {
  return (
    <div style={{ minHeight: '100svh', display: 'grid', placeItems: 'center', padding: 24, font: '15px/1.5 system-ui, sans-serif', color: '#52525b', textAlign: 'center' }}>
      <div>{children}</div>
    </div>
  );
}

function downloadIcs(title: string, ev: EventoContexto) {
  const date = ev.data!.slice(0, 10).replace(/-/g, '');
  const time = (ev.hora ?? '').slice(0, 5).replace(':', '');
  const start = time ? `DTSTART:${date}T${time}00` : `DTSTART;VALUE=DATE:${date}`;
  const esc = (s: string) => s.replace(/[,;\\]/g, (c) => `\\${c}`).replace(/\n/g, '\\n');
  const ics = [
    'BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Limintso//Convites//PT', 'BEGIN:VEVENT',
    `UID:${date}-${Math.random().toString(36).slice(2)}@limintso.com`, start,
    `SUMMARY:${esc(title)}`, ev.local ? `LOCATION:${esc(ev.local)}` : '', 'END:VEVENT', 'END:VCALENDAR',
  ].filter(Boolean).join('\r\n');
  const url = URL.createObjectURL(new Blob([ics], { type: 'text/calendar' }));
  const a = document.createElement('a');
  a.href = url;
  a.download = 'convite.ics';
  a.click();
  URL.revokeObjectURL(url);
}
