// PDF para o salão e o catering:
//   1. o croqui: o mesmo desenho da tela (estilo escolhido, nomes à volta das cadeiras), em vetores;
//   2. mesas com os convidados de cada uma;
//   3. "Encontre a sua mesa": todos os nomes por ordem alfabética (para afixar à entrada);
//   4. restrições alimentares, com a mesa (para a cozinha);
//   5. quem ainda não tem mesa.
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { jsPDF } from 'jspdf';
import { svg2pdf } from 'svg2pdf.js';
import { eMesa } from './catalogo';
import { PlantaDesenho, type Ocupacao } from './desenho';
import type { Convidado, Lugar, Planta } from './modelo';
import { caixaDe, confirmou, lugaresDe, metros, numeroMostrado, porNome, recusou, rotuloMesa, temPosicao } from './modelo';
import { temaDe } from './temas';

interface Dados {
  planta: Planta;
  convidados: Convidado[];
  sentados: Map<number, string | null>;
  /** Quem está em cada cadeira, por mesa. */
  lugares: Map<string, Lugar[]>;
  evento?: { data_evento?: string | null; local_evento?: string | null; protagonistas?: { primeiro_nome?: string | null }[] | null } | null;
}

type Cor = [number, number, number];
const OURO: Cor = [160, 120, 48];
const ESCURO: Cor = [42, 36, 28];
const CINZA: Cor = [122, 112, 95];

const rgb = (hex: string): Cor => {
  const m = hex.replace('#', '').match(/^([0-9a-f]{2})([0-9a-f]{2})([0-9a-f]{2})$/i);
  return m ? [parseInt(m[1], 16), parseInt(m[2], 16), parseInt(m[3], 16)] : [255, 255, 255];
};

const dataBonita = (d?: string | null) => {
  if (!d) return '';
  const dt = new Date(d);
  return Number.isNaN(dt.getTime()) ? '' : dt.toLocaleDateString('pt-PT', { day: 'numeric', month: 'long', year: 'numeric' });
};

/** Letra do monograma (Great Vibes, em public/fonts), para o PDF ficar igual à tela. */
async function letraMonograma(doc: jsPDF) {
  try {
    const r = await fetch('/fonts/GreatVibes-Regular.ttf');
    if (!r.ok) return;
    const bytes = new Uint8Array(await r.arrayBuffer());
    let bin = '';
    for (let i = 0; i < bytes.length; i += 0x8000) bin += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
    doc.addFileToVFS('GreatVibes-Regular.ttf', btoa(bin));
    doc.addFont('GreatVibes-Regular.ttf', 'Great Vibes', 'normal');
  } catch { /* sem a letra: fica numa serifada */ }
}

export async function gerarPdf({ planta, convidados, sentados, lugares, evento }: Dados) {
  const elementos = planta.elementos.filter(temPosicao);
  const tema = temaDe(planta.sala.estilo);
  const escuro = planta.sala.estilo === 'noite';
  // limites do desenho: o salão (com as cotas) e o que ficou fora dele
  let x0 = -120;
  let y0 = -120;
  let x1 = planta.sala.largura + 40;
  let y1 = planta.sala.comprimento + 40;
  for (const e of elementos) { const c = caixaDe(e); x0 = Math.min(x0, c.x - 90); y0 = Math.min(y0, c.y - 90); x1 = Math.max(x1, c.x + c.w + 90); y1 = Math.max(y1, c.y + c.h + 90); }
  const doc = new jsPDF({ orientation: x1 - x0 >= y1 - y0 ? 'landscape' : 'portrait', unit: 'mm', format: 'a3' });
  await letraMonograma(doc);
  const casal = [...new Set((evento?.protagonistas ?? []).map((p) => p.primeiro_nome?.trim()).filter(Boolean))].slice(0, 2).join(' & ');
  const subtitulo = [casal, dataBonita(evento?.data_evento), evento?.local_evento].filter(Boolean).join(' · ');
  const mesas = elementos.filter(eMesa).sort((a, b) => (numeroMostrado(a) ?? 1e9) - (numeroMostrado(b) ?? 1e9) || porNome(a, b));
  const ativos = convidados.filter((c) => !recusou(c));
  const porMesa = new Map<string, Convidado[]>();
  for (const c of ativos) {
    const uid = sentados.get(c.id);
    if (uid) porMesa.set(uid, [...(porMesa.get(uid) ?? []), c]);
  }
  const ocupacao = new Map<string, Ocupacao>([...porMesa].map(([uid, l]) => [uid, { pessoas: l.reduce((t, c) => t + lugaresDe(c), 0), convites: l.length }]));
  const rotulo = new Map(planta.elementos.map((e) => [e.uid, rotuloMesa(e)]));

  // ─── 1. croqui ─────────────────────────────────────────────────────────────
  {
    const W = doc.internal.pageSize.getWidth();
    const H = doc.internal.pageSize.getHeight();
    if (escuro) { doc.setFillColor(...rgb(tema.fundo)); doc.rect(0, 0, W, H, 'F'); }
    const tinta = escuro ? rgb(tema.tinta) : ESCURO;
    const tinta2 = escuro ? rgb(tema.tinta2) : CINZA;
    cabecalho(doc, 'Mapa de mesas', subtitulo, tinta, tinta2);
    const area = { x: 15, y: 34, w: W - 30, h: H - 34 - 22 };
    const k = Math.min(area.w / (x1 - x0), area.h / (y1 - y0)); // mm por cm
    const largura = (x1 - x0) * k;
    const altura = (y1 - y0) * k;
    const svg = renderToStaticMarkup(createElement('svg', { xmlns: 'http://www.w3.org/2000/svg', viewBox: `${x0} ${y0} ${x1 - x0} ${y1 - y0}`, width: x1 - x0, height: y1 - y0 },
      createElement(PlantaDesenho, { planta, tema, s: 2, impressao: true, ocupacao, lugares, grelha: false })));
    const caixa = document.createElement('div');
    caixa.style.cssText = 'position:fixed;left:-99999px;top:0;width:10px;height:10px;overflow:hidden';
    caixa.innerHTML = svg;
    document.body.appendChild(caixa);
    try {
      await svg2pdf(caixa.querySelector('svg')!, doc, { x: area.x + (area.w - largura) / 2, y: area.y + (area.h - altura) / 2, width: largura, height: altura });
    } finally {
      caixa.remove();
    }
    // escala e totais
    const yb = H - 13;
    const umMetro = 100 * k;
    const passos = umMetro < 8 ? 5 : 1;
    doc.setDrawColor(...tinta);
    doc.setLineWidth(0.4);
    doc.line(15, yb, 15 + umMetro * passos, yb);
    doc.line(15, yb - 1.5, 15, yb + 1.5);
    doc.line(15 + umMetro * passos, yb - 1.5, 15 + umMetro * passos, yb + 1.5);
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(9);
    doc.setTextColor(...tinta2);
    doc.text(`${passos} m`, 15 + (umMetro * passos) / 2, yb - 2, { align: 'center' });
    const totalLugares = mesas.reduce((t, m) => t + m.chairs, 0);
    const pessoas = ativos.reduce((t, c) => t + lugaresDe(c), 0);
    const sentadas = ativos.filter((c) => sentados.get(c.id)).reduce((t, c) => t + lugaresDe(c), 0);
    doc.text(`${mesas.length} mesas · ${totalLugares} lugares · ${sentadas} de ${pessoas} pessoas sentadas · salão ${metros(planta.sala.largura)} × ${metros(planta.sala.comprimento)}`, W - 15, yb, { align: 'right' });
  }

  // ─── 2. mesas e convidados ─────────────────────────────────────────────────
  doc.addPage('a4', 'portrait');
  cabecalho(doc, 'Mesas e convidados', subtitulo);
  {
    const W = doc.internal.pageSize.getWidth();
    const H = doc.internal.pageSize.getHeight();
    const larg = (W - 30 - 8) / 2;
    const yCol = [36, 36];
    for (const m of mesas) {
      const lista = (porMesa.get(m.uid) ?? []).sort((a, b) => a.nome.localeCompare(b.nome, 'pt'));
      const pessoas = lista.reduce((t, c) => t + lugaresDe(c), 0);
      const altura = 9 + Math.max(1, lista.length) * 5 + 4;
      let col = yCol[0] <= yCol[1] ? 0 : 1;
      let y = yCol[col];
      if (y + altura > H - 15) {
        if (yCol[1 - col] + altura <= H - 15) { col = 1 - col; y = yCol[col]; }
        else { doc.addPage('a4', 'portrait'); cabecalho(doc, 'Mesas e convidados (cont.)', subtitulo); yCol[0] = 36; yCol[1] = 36; col = 0; y = 36; }
      }
      const x = 15 + col * (larg + 8);
      doc.setFillColor(251, 243, 223);
      doc.roundedRect(x, y, larg, 7, 1.5, 1.5, 'F');
      doc.setFont('times', 'bold');
      doc.setFontSize(12);
      doc.setTextColor(...ESCURO);
      doc.text(cortar(doc, rotuloMesa(m), larg - 30), x + 2.5, y + 5.1);
      doc.setFont('helvetica', 'normal');
      doc.setFontSize(9);
      doc.setTextColor(...(pessoas > m.chairs ? [192, 57, 43] as Cor : CINZA));
      doc.text(`${pessoas}/${m.chairs} lugares`, x + larg - 2.5, y + 4.9, { align: 'right' });
      let ly = y + 12;
      doc.setFontSize(9.5);
      if (lista.length === 0) { doc.setTextColor(...CINZA); doc.text('(sem convidados)', x + 2.5, ly); ly += 5; }
      for (const c of lista) {
        const n = lugaresDe(c);
        doc.setTextColor(...ESCURO);
        doc.text(cortar(doc, `${c.nome}${c.restricao_alimentar ? ' *' : ''}`, larg - 20), x + 2.5, ly);
        doc.setTextColor(...CINZA);
        doc.text(n > 1 ? `${n} pessoas` : '1 pessoa', x + larg - 2.5, ly, { align: 'right' });
        ly += 5;
      }
      yCol[col] = ly + 4;
    }
    doc.setFontSize(8);
    doc.setTextColor(...CINZA);
    doc.text('* restrição alimentar (ver a lista para a cozinha)', 15, H - 8);
  }

  // ─── 3. encontre a sua mesa ────────────────────────────────────────────────
  const sentadosLista = ativos.filter((c) => sentados.get(c.id)).sort((a, b) => a.nome.localeCompare(b.nome, 'pt'));
  if (sentadosLista.length) {
    doc.addPage('a4', 'portrait');
    cabecalho(doc, 'Encontre a sua mesa', subtitulo);
    const W = doc.internal.pageSize.getWidth();
    const H = doc.internal.pageSize.getHeight();
    const larg = (W - 30 - 10) / 2;
    let col = 0;
    let y = 38;
    let letra = '';
    for (const c of sentadosLista) {
      const l = c.nome.normalize('NFD').charAt(0).toUpperCase();
      const precisa = l !== letra ? 12 : 5.5;
      if (y + precisa > H - 12) {
        col++;
        y = 38;
        if (col >= 2) { doc.addPage('a4', 'portrait'); cabecalho(doc, 'Encontre a sua mesa (cont.)', subtitulo); col = 0; }
      }
      const x = 15 + col * (larg + 10);
      if (l !== letra) {
        letra = l;
        y += 2;
        doc.setFont('times', 'bolditalic');
        doc.setTextColor(...OURO);
        doc.setFontSize(15);
        doc.text(l, x, y + 2);
        y += 6.5;
      }
      doc.setFont('helvetica', 'normal');
      doc.setFontSize(10);
      doc.setTextColor(...ESCURO);
      doc.text(cortar(doc, c.nome, larg - 34), x, y);
      doc.setFont('times', 'bold');
      doc.setFontSize(11);
      doc.text(cortar(doc, rotulo.get(sentados.get(c.id)!) ?? '', 32), x + larg, y, { align: 'right' });
      doc.setDrawColor(230, 224, 212);
      doc.setLineWidth(0.1);
      doc.line(x, y + 1.6, x + larg, y + 1.6);
      y += 5.5;
    }
  }

  // ─── 4. restrições alimentares ─────────────────────────────────────────────
  const restricoes = ativos.filter((c) => c.restricao_alimentar).sort((a, b) => (rotulo.get(sentados.get(a.id) ?? '') ?? '~').localeCompare(rotulo.get(sentados.get(b.id) ?? '') ?? '~', 'pt', { numeric: true }));
  if (restricoes.length) {
    doc.addPage('a4', 'portrait');
    cabecalho(doc, 'Restrições alimentares', subtitulo);
    tabela(doc, ['Mesa', 'Convidado', 'Pessoas', 'O que não pode comer'], [30, 58, 18, 74], restricoes.map((c) => [
      rotulo.get(sentados.get(c.id) ?? '') ?? '—', c.nome, String(lugaresDe(c)), c.alimentos || '(não indicado)',
    ]));
  }

  // ─── 5. por sentar ─────────────────────────────────────────────────────────
  const porSentar = ativos.filter((c) => !sentados.get(c.id)).sort((a, b) => a.nome.localeCompare(b.nome, 'pt'));
  if (porSentar.length) {
    doc.addPage('a4', 'portrait');
    cabecalho(doc, `Ainda sem mesa (${porSentar.reduce((t, c) => t + lugaresDe(c), 0)} pessoas)`, subtitulo);
    tabela(doc, ['Convidado', 'Pessoas', 'Resposta'], [110, 25, 45], porSentar.map((c) => [c.nome, String(lugaresDe(c)), confirmou(c) ? 'Confirmou' : 'Por responder']));
  }

  const total = doc.getNumberOfPages();
  for (let i = 1; i <= total; i++) {
    doc.setPage(i);
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8);
    doc.setTextColor(...CINZA);
    doc.text(`${i} / ${total}`, doc.internal.pageSize.getWidth() - 15, doc.internal.pageSize.getHeight() - 6, { align: 'right' });
  }
  doc.save('mapa-de-mesas.pdf');
}

function cabecalho(doc: jsPDF, titulo: string, sub: string, cor: Cor = ESCURO, cor2: Cor = CINZA) {
  doc.setFont('times', 'bold');
  doc.setFontSize(22);
  doc.setTextColor(...cor);
  doc.text(titulo, 15, 19);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(10);
  doc.setTextColor(...cor2);
  if (sub) doc.text(sub, 15, 25.5);
  doc.setDrawColor(...OURO);
  doc.setLineWidth(0.5);
  doc.line(15, 29, 40, 29);
}

const cortar = (doc: jsPDF, txt: string, max: number) => {
  if (doc.getTextWidth(txt) <= max) return txt;
  let t = txt;
  while (t.length > 1 && doc.getTextWidth(`${t}…`) > max) t = t.slice(0, -1);
  return `${t.trimEnd()}…`;
};

function tabela(doc: jsPDF, cab: string[], larguras: number[], linhas: string[][]) {
  const H = doc.internal.pageSize.getHeight();
  let y = 38;
  const total = larguras.reduce((a, b) => a + b, 0);
  const desenharCab = () => {
    doc.setFillColor(251, 243, 223);
    doc.rect(15, y - 5, total, 7, 'F');
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(9.5);
    doc.setTextColor(...ESCURO);
    let x = 17;
    cab.forEach((c, i) => { doc.text(c, x, y); x += larguras[i]; });
    doc.setFont('helvetica', 'normal');
    y += 7;
  };
  desenharCab();
  for (const l of linhas) {
    const partes = l.map((v, i) => doc.splitTextToSize(v, larguras[i] - 4) as string[]);
    const alt = Math.max(...partes.map((p) => p.length)) * 4.6 + 1.5;
    if (y + alt > H - 14) { doc.addPage('a4', 'portrait'); y = 20; desenharCab(); }
    let x = 17;
    doc.setTextColor(...ESCURO);
    partes.forEach((p, i) => { doc.text(p, x, y); x += larguras[i]; });
    doc.setDrawColor(230, 224, 212);
    doc.setLineWidth(0.1);
    doc.line(15, y + alt - 3.5, 15 + total, y + alt - 3.5);
    y += alt;
  }
}
