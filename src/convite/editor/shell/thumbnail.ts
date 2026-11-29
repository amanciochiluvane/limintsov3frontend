// Miniatura de um documento (primeiro ecrã num telemóvel, 390×844), feita no próprio browser:
// o convite é desenhado fora da vista e convertido em JPEG pelo motor do browser (html-to-image),
// com as mesmas fontes e regras CSS do convite real.
import { createElement } from 'react';
import { createRoot } from 'react-dom/client';
import { toBlob } from 'html-to-image';
import type { InviteDoc } from '../../documento/schema';
import type { InviteContext } from '../../documento/variables';
import { InviteRenderer } from '../../render/InviteRenderer';
import { customFontsCss } from '../../render/css';

const W = 390;
const H = 844;
const HOST_CLASS = 'inv-thumb-host';

// A cópia que o html-to-image desenha recebe os estilos calculados de cada elemento: animações e
// transições recomeçariam (tudo invisível) e os fundos "fixed" ficariam fora do sítio.
const FREEZE_CSS = `.${HOST_CLASS} *, .${HOST_CLASS} *::before, .${HOST_CLASS} *::after {
  animation: none !important; transition: none !important; background-attachment: scroll !important; }`;

const wait = (ms: number) => new Promise((r) => setTimeout(r, ms));

const toDataUrl = async (url: string) => {
  const blob = await fetch(url).then((r) => (r.ok ? r.blob() : Promise.reject(new Error(String(r.status)))));
  return new Promise<string>((resolve) => { const fr = new FileReader(); fr.onload = () => resolve(String(fr.result)); fr.readAsDataURL(blob); });
};

/** Troca os url(...) das fontes por data URLs (a imagem final não pode ir buscar ficheiros). */
async function inlineFontUrls(css: string): Promise<string> {
  const urls = [...new Set([...css.matchAll(/url\((['"]?)(https?:[^)'"]+)\1\)/g)].map((m) => m[2]))];
  const data = await Promise.all(urls.map((u) => toDataUrl(u).catch(() => null)));
  return urls.reduce((out, u, i) => (data[i] ? out.split(u).join(data[i]!) : out), css);
}

/** CSS das fontes do convite (Google Fonts, só latim, e fontes próprias), pronto a embutir. */
async function fontCss(doc: InviteDoc): Promise<string> {
  const links = [...document.querySelectorAll<HTMLLinkElement>('link[href^="https://fonts.googleapis.com"]')];
  const google = (await Promise.all(links.map((l) => fetch(l.href).then((r) => r.text()).catch(() => '')))).join('\n');
  const latin = google.split(/(?=\/\* )/).filter((block) => /^\/\* latin(-ext)? \*\//.test(block)).join('\n');
  return inlineFontUrls(`${latin}\n${customFontsCss(doc.customFonts)}`);
}

export async function captureThumbnail(doc: InviteDoc, ctx: InviteContext): Promise<Blob> {
  // na página, mas invisível: as fontes e as imagens carregam como no convite real
  const host = document.createElement('div');
  host.className = HOST_CLASS;
  host.setAttribute('aria-hidden', 'true');
  Object.assign(host.style, {
    position: 'fixed', left: '0', top: '0', width: `${W}px`, height: `${H}px`, overflow: 'hidden',
    opacity: '0', pointerEvents: 'none', zIndex: '-1', background: '#fff',
    // a capa e as barras fixas ("position: fixed") medem-se por este telemóvel, não pela janela
    transform: 'translateZ(0)',
  });
  const freeze = document.createElement('style');
  freeze.textContent = FREEZE_CSS;
  document.head.appendChild(freeze);
  document.body.appendChild(host);
  const root = createRoot(host);
  try {
    root.render(createElement(InviteRenderer, {
      doc, mode: 'preview', ctx, noOpening: true,
      style: { ['--inv-vh' as string]: `${H / 100}px`, minHeight: H },
    }));
    // fontes e imagens do primeiro ecrã (no máximo 8 s)
    await wait(100);
    const imgs = [...host.querySelectorAll('img')].filter((i) => i.getBoundingClientRect().top < H);
    // imagens de fundo (CSS) do primeiro ecrã: capas com fotografia
    const fundos = [...host.querySelectorAll<HTMLElement>('*')]
      .filter((el) => el.getBoundingClientRect().top < H)
      .flatMap((el) => [...getComputedStyle(el).backgroundImage.matchAll(/url\("?([^")]+)"?\)/g)].map((m) => m[1]));
    await Promise.race([
      wait(8000),
      Promise.all([
        document.fonts.ready,
        ...imgs.map((i) => (i.complete ? null : new Promise((r) => { i.onload = r; i.onerror = r; }))),
        ...[...new Set(fundos)].map((src) => new Promise((r) => { const i = new Image(); i.onload = r; i.onerror = r; i.src = src; })),
      ]),
    ]);
    await wait(300);
    const blob = await toBlob(host, {
      width: W, height: H, pixelRatio: 1.5, quality: 0.82, type: 'image/jpeg', backgroundColor: '#ffffff',
      style: { opacity: '1' },
      fontEmbedCSS: await fontCss(doc),
      // imagem que não se consegue ler (sem CORS) fica transparente em vez de falhar a miniatura
      imagePlaceholder: 'data:image/gif;base64,R0lGODlhAQABAAAAACH5BAEKAAEALAAAAAABAAEAAAICTAEAOw==',
    });
    if (!blob) throw new Error('Não foi possível gerar a miniatura');
    return blob;
  } finally {
    root.unmount();
    host.remove();
    freeze.remove();
  }
}
