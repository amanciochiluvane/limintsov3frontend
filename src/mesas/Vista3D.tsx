// Vista 3D da planta: o salão montado (mesas com toalha, cadeiras, convidados sentados com a cor
// do lugar, pista, bar, palco, flores...). Rodar, aproximar e deslocar com rato ou dedos.
// Unidades: centímetros, como a planta. O x da planta é o x do 3D e o y da planta é o z.
import { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { LuCamera, LuFootprints, LuMove3D, LuRotateCw, LuSquare, LuX } from 'react-icons/lu';
import { cadeirasDe, eMesa, tipoDe } from './catalogo';
import type { Ocupacao } from './desenho';
import type { Lugar, Planta } from './modelo';
import { centroDe, temPosicao, tituloMesa } from './modelo';
import { corLugar, temaDe } from './temas';
import { poligonos, zonaDoNome } from './mesaDesenhada';

const ALTURA_MESA = 76;
const ALTURA_PAREDE = 110; // paredes baixas: vê-se o salão por dentro de qualquer ângulo
const PELE = ['#e7b896', '#c68e6a', '#8d5a3b', '#f1cfb3', '#a96f4b'];

interface Props {
  planta: Planta;
  ocupacao: Map<string, Ocupacao>;
  lugares: Map<string, Lugar[]>;
  onFechar: () => void;
}

export default function Vista3D({ planta, ocupacao, lugares, onFechar }: Props) {
  const caixa = useRef<HTMLDivElement>(null);
  const comandos = useRef<{ vista: (v: 'perspetiva' | 'cima') => void; rodar: (on: boolean) => void; imagem: () => void; caminhar: (on: boolean) => void } | null>(null);
  const [rodar, setRodar] = useState(false);
  const [aCaminhar, setACaminhar] = useState(false);
  /** Comando de polegar (telemóvel): x = para o lado, y = para trás (+) / para a frente (−). */
  const comando = useRef({ x: 0, y: 0 });

  useEffect(() => {
    const el = caixa.current;
    if (!el) return;
    const tema = temaDe(planta.sala.estilo);
    const noite = planta.sala.estilo === 'noite';
    const { largura: L, comprimento: C } = planta.sala;
    const maior = Math.max(L, C);

    const renderer = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.05;
    el.appendChild(renderer.domElement);

    const cena = new THREE.Scene();
    cena.background = new THREE.Color(tema.fundo);
    const camera = new THREE.PerspectiveCamera(42, 1, 10, maior * 12);
    const centro = new THREE.Vector3(L / 2, 0, C / 2);

    // luz: céu suave + sol com sombras a cobrir o salão
    cena.add(new THREE.HemisphereLight(0xffffff, new THREE.Color(tema.chao).multiplyScalar(0.8), 1.25));
    const sol = new THREE.DirectionalLight(0xfff4e2, 1.6);
    sol.position.set(L * 0.25, maior * 1.1, C * 0.15);
    sol.target.position.copy(centro);
    sol.castShadow = true;
    sol.shadow.mapSize.set(2048, 2048);
    const cs = sol.shadow.camera as THREE.OrthographicCamera;
    cs.left = -maior * 0.75; cs.right = maior * 0.75; cs.top = maior * 0.75; cs.bottom = -maior * 0.75;
    cs.near = 10; cs.far = maior * 3;
    sol.shadow.bias = -0.0004;
    cena.add(sol, sol.target);

    // materiais e geometrias partilhados (centenas de cadeiras)
    const materiais = new Map<string, THREE.MeshStandardMaterial>();
    const mat = (cor: string, extra: Partial<THREE.MeshStandardMaterialParameters> = {}) => {
      const k = `${cor}|${JSON.stringify(extra)}`;
      let m = materiais.get(k);
      if (!m) { m = new THREE.MeshStandardMaterial({ color: cor, roughness: 0.75, metalness: 0.02, ...extra }); materiais.set(k, m); }
      return m;
    };
    const geoms: THREE.BufferGeometry[] = [];
    const g = <T extends THREE.BufferGeometry>(x: T) => { geoms.push(x); return x; };
    const malha = (geo: THREE.BufferGeometry, m: THREE.Material, sombra = true) => {
      const me = new THREE.Mesh(geo, m);
      me.castShadow = sombra;
      me.receiveShadow = true;
      return me;
    };
    const texturas: THREE.Texture[] = [];

    // chão à volta e chão do salão
    const fora = malha(g(new THREE.PlaneGeometry(maior * 8, maior * 8)), mat(tema.fundo, { roughness: 1 }), false);
    fora.rotation.x = -Math.PI / 2;
    fora.position.set(L / 2, -2, C / 2);
    cena.add(fora);
    const chao = malha(g(new THREE.PlaneGeometry(L, C)), mat(tema.chao, { roughness: 0.85 }), false);
    chao.rotation.x = -Math.PI / 2;
    chao.position.set(L / 2, 0, C / 2);
    cena.add(chao);
    // paredes
    const parede = mat(noite ? '#2a3448' : '#e4ddd1', { roughness: 0.9 });
    for (const [x, z, w, d] of [[L / 2, -8, L + 32, 16], [L / 2, C + 8, L + 32, 16], [-8, C / 2, 16, C], [L + 8, C / 2, 16, C]]) {
      const p = malha(g(new THREE.BoxGeometry(w, ALTURA_PAREDE, d)), parede);
      p.position.set(x, ALTURA_PAREDE / 2, z);
      cena.add(p);
    }

    // peças reutilizadas
    const cadeiraAssento = g(new THREE.BoxGeometry(40, 6, 40));
    const cadeiraEncosto = g(new THREE.BoxGeometry(40, 42, 5));
    const perna = g(new THREE.CylinderGeometry(1.6, 1.6, 45, 6));
    const corpo = g(new THREE.CapsuleGeometry(14, 30, 4, 10));
    const cabeca = g(new THREE.SphereGeometry(10.5, 16, 12));
    const flor = g(new THREE.SphereGeometry(1, 12, 10));
    const corCadeira = noite ? '#c9a96e' : '#d8c29a';

    const etiqueta = (texto: string, opcoes: { italico?: boolean; tamanho?: number } = {}) => {
      const canvas = document.createElement('canvas');
      const ctx = canvas.getContext('2d')!;
      const fs = 64;
      const fonte = opcoes.italico ? `italic 600 ${fs}px 'Cormorant Garamond', Georgia, serif` : `600 ${fs * 0.7}px Montserrat, Arial, sans-serif`;
      ctx.font = fonte;
      const largura = Math.ceil(ctx.measureText(texto).width) + 48;
      canvas.width = largura;
      canvas.height = fs + 36;
      const c2 = canvas.getContext('2d')!;
      c2.fillStyle = 'rgba(255,255,255,0.92)';
      const r = 22;
      c2.beginPath();
      c2.roundRect(0, 0, canvas.width, canvas.height, r);
      c2.fill();
      c2.font = fonte;
      c2.fillStyle = '#2b2620';
      c2.textAlign = 'center';
      c2.textBaseline = 'middle';
      c2.fillText(texto, canvas.width / 2, canvas.height / 2 + 2);
      const tex = new THREE.CanvasTexture(canvas);
      tex.colorSpace = THREE.SRGBColorSpace;
      texturas.push(tex);
      // tamanho fixo no ecrã (não cresce ao aproximar) e escondida atrás das coisas
      const sm = new THREE.SpriteMaterial({ map: tex, transparent: true, sizeAttenuation: false, depthTest: true });
      const sp = new THREE.Sprite(sm);
      const alto = opcoes.tamanho ?? 0.03;
      sp.scale.set((alto * canvas.width) / canvas.height, alto, 1);
      sp.renderOrder = 10;
      return sp;
    };

    /** Texto deitado no chão (monograma, indicações). */
    const textoNoChao = (texto: string, w: number, h: number, familia: string, cor: string, peso = '400') => {
      const canvas = document.createElement('canvas');
      canvas.width = 1024;
      canvas.height = Math.max(64, Math.round((1024 * h) / Math.max(w, 1)));
      const ctx = canvas.getContext('2d')!;
      let fs = canvas.height * 0.7;
      ctx.font = `${peso} ${fs}px ${familia}`;
      while (ctx.measureText(texto).width > canvas.width * 0.92 && fs > 10) { fs *= 0.92; ctx.font = `${peso} ${fs}px ${familia}`; }
      ctx.fillStyle = cor;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(texto, canvas.width / 2, canvas.height / 2);
      const tex = new THREE.CanvasTexture(canvas);
      tex.colorSpace = THREE.SRGBColorSpace;
      texturas.push(tex);
      const m = new THREE.Mesh(g(new THREE.PlaneGeometry(w, h)), new THREE.MeshBasicMaterial({ map: tex, transparent: true, depthWrite: false }));
      m.rotation.x = -Math.PI / 2;
      m.position.y = 1.5;
      return m;
    };

    const parquet = () => {
      const canvas = document.createElement('canvas');
      canvas.width = 512; canvas.height = 512;
      const ctx = canvas.getContext('2d')!;
      ctx.fillStyle = noite ? '#3a4560' : '#d9b98a';
      ctx.fillRect(0, 0, 512, 512);
      for (let y = 0, r = 0; y < 512; y += 32, r++) {
        for (let x = -((r % 2) * 64); x < 512; x += 128) {
          ctx.fillStyle = `hsl(32, 35%, ${noite ? 26 + ((x + y) % 7) : 58 + ((x * 7 + y * 3) % 9)}%)`;
          ctx.fillRect(x + 1, y + 1, 126, 30);
        }
      }
      const tex = new THREE.CanvasTexture(canvas);
      tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
      tex.colorSpace = THREE.SRGBColorSpace;
      texturas.push(tex);
      return tex;
    };

    const adicionarCadeira = (grupo: THREE.Group, x: number, z: number, a: number, lugar: Lugar | undefined, i: number, ocupada: boolean) => {
      const ch = new THREE.Group();
      ch.position.set(x, 0, z);
      ch.rotation.y = (-a * Math.PI) / 180;
      const madeira = mat(corCadeira, { metalness: 0.25, roughness: 0.45 });
      const assento = malha(cadeiraAssento, ocupada ? mat(corLugar(i), { roughness: 0.9 }) : mat('#fbf8f2', { roughness: 0.9 }));
      assento.position.y = 46;
      const encosto = malha(cadeiraEncosto, madeira);
      encosto.position.set(0, 46 + 22, 18);
      ch.add(assento, encosto);
      for (const [px, pz] of [[-17, -17], [17, -17], [-17, 17], [17, 17]]) {
        const p = malha(perna, madeira, false);
        p.position.set(px, 22.5, pz);
        ch.add(p);
      }
      if (ocupada) {
        // convidado sentado, virado para a mesa, com a cor do lugar
        const c = malha(corpo, mat(corLugar(i), { roughness: 0.8 }));
        c.position.set(0, 46 + 34, 6);
        c.rotation.x = -0.08;
        const cab = malha(cabeca, mat(PELE[(i * 3 + (lugar?.iniciais.charCodeAt(0) ?? 0)) % PELE.length], { roughness: 0.6 }));
        cab.position.set(0, 46 + 72, 3);
        ch.add(c, cab);
      }
      grupo.add(ch);
    };

    const arranjo = (grupo: THREE.Group, x: number, z: number, raio: number, y = ALTURA_MESA) => {
      const vaso = malha(g(new THREE.CylinderGeometry(raio * 0.35, raio * 0.25, raio * 0.9, 16)), mat('#ffffff', { roughness: 0.2, metalness: 0.1, transparent: true, opacity: 0.85 }));
      vaso.position.set(x, y + raio * 0.45, z);
      grupo.add(vaso);
      const cores = [tema.destaque, '#f4d6dc', '#ffffff', '#e9c8a0', '#c9d8b6'];
      for (let k = 0; k < 9; k++) {
        const f = malha(flor, mat(cores[k % cores.length], { roughness: 0.9 }));
        const ang = (k / 9) * Math.PI * 2;
        const rr = k === 0 ? 0 : raio * 0.55;
        f.scale.setScalar(raio * (k === 0 ? 0.55 : 0.42));
        f.position.set(x + Math.cos(ang) * rr, y + raio * 1.1 + (k === 0 ? raio * 0.25 : 0), z + Math.sin(ang) * rr);
        grupo.add(f);
      }
    };

    // ─── elementos ───────────────────────────────────────────────────────────
    for (const e of planta.elementos.filter(temPosicao)) {
      const t = tipoDe(e.type);
      const c = centroDe(e);
      const grupo = new THREE.Group();
      grupo.position.set(c.x, 0, c.y);
      grupo.rotation.y = (-e.rotation * Math.PI) / 180;
      cena.add(grupo);
      const { w, h } = e;
      // ponto local da planta (0..w, 0..h) → coordenadas do grupo (centradas)
      const px = (x: number) => x - w / 2;
      const pz = (y: number) => y - h / 2;
      const caixa3 = (bw: number, bh: number, bd: number, cor: string, y = bh / 2, x = 0, z = 0, extra: Partial<THREE.MeshStandardMaterialParameters> = {}) => {
        const m = malha(g(new THREE.BoxGeometry(bw, bh, bd)), mat(cor, extra));
        m.position.set(x, y, z);
        grupo.add(m);
        return m;
      };

      if (eMesa(e)) {
        const toalha = mat(e.desenho?.cor ?? (noite ? '#2c3852' : '#fdfbf7'), { roughness: 0.95 });
        let tampo: THREE.Mesh;
        if (e.desenho && e.desenho.forma !== 'redonda' && e.desenho.forma !== 'oval') {
          // forma desenhada no editor (retângulo com cantos, U, T): o contorno levantado à altura da mesa
          // (uma faixa pode ter várias peças: cada uma é uma forma)
          const formas = poligonos(w, h, e.desenho).filter((c) => c.length > 2).map((c) => {
            const forma = new THREE.Shape();
            c.forEach((q, k) => (k ? forma.lineTo(px(q.x), -pz(q.y)) : forma.moveTo(px(q.x), -pz(q.y))));
            return forma;
          });
          const geo = g(new THREE.ExtrudeGeometry(formas, { depth: ALTURA_MESA, bevelEnabled: false }));
          geo.rotateX(-Math.PI / 2);
          tampo = malha(geo, toalha);
        } else if (e.desenho || t.forma === 'redonda' || t.forma === 'oval') {
          tampo = malha(g(new THREE.CylinderGeometry(w / 2, w / 2 + 3, ALTURA_MESA, 48)), toalha);
          tampo.scale.z = h / w;
        } else if (t.forma === 'meia-lua' || t.forma === 'serpentina') {
          const forma = new THREE.Shape();
          const pts: [number, number][] = [];
          if (t.forma === 'meia-lua') {
            pts.push([0, 0], [w, 0]);
            for (let k = 0; k <= 24; k++) { const a = (k / 24) * Math.PI; pts.push([w / 2 + Math.cos(a) * w / 2, Math.sin(a) * h]); }
          } else {
            const r1 = w / 2; const r0 = Math.max(10, r1 - h / 2);
            for (let k = 0; k <= 24; k++) { const a = Math.PI - (k / 24) * Math.PI; pts.push([w / 2 + Math.cos(a) * r1, h / 2 + Math.sin(a) * (h / 2)]); }
            for (let k = 0; k <= 24; k++) { const a = (k / 24) * Math.PI; pts.push([w / 2 + Math.cos(a) * r0, h / 2 + Math.sin(a) * (h / 4)]); }
          }
          pts.forEach(([x, y], k) => (k ? forma.lineTo(px(x), -pz(y)) : forma.moveTo(px(x), -pz(y))));
          const geo = g(new THREE.ExtrudeGeometry(forma, { depth: ALTURA_MESA, bevelEnabled: false }));
          geo.rotateX(-Math.PI / 2);
          tampo = malha(geo, toalha);
        } else {
          tampo = malha(g(new THREE.BoxGeometry(w, ALTURA_MESA, h)), toalha);
        }
        if (!(tampo.geometry instanceof THREE.ExtrudeGeometry)) tampo.position.y = ALTURA_MESA / 2;
        grupo.add(tampo);
        // flores ao centro (na mesa de honra, uma grinalda à frente)
        if (e.type === 'MESA_PRINCIPAL') {
          for (let x = 20; x < w - 10; x += 26) {
            const f = malha(flor, mat([tema.destaque, '#f4d6dc', '#ffffff'][Math.round(x / 26) % 3], { roughness: 0.9 }));
            f.scale.setScalar(11);
            f.position.set(px(x), ALTURA_MESA - 8, pz(h) + 6);
            grupo.add(f);
          }
          arranjo(grupo, 0, pz(h * 0.35), 16);
        } else if (e.desenho && (e.desenho.forma === 'u' || e.desenho.forma === 't')) {
          // nas mesas compridas, um arranjo de 1,5 em 1,5 m ao longo da barra de cima
          const z = zonaDoNome(w, h, e.desenho);
          const n = Math.max(1, Math.round(w / 150));
          for (let k = 0; k < n; k++) arranjo(grupo, px((w / n) * (k + 0.5)), pz(z.y), Math.min(e.desenho.braco * 0.18, 20));
        } else if (e.desenho && (e.desenho.forma === 'faixa' || e.desenho.forma === 'livre')) {
          // formas desenhadas à mão: o arranjo onde fica o nome (em cima do tampo)
          const z = zonaDoNome(w, h, e.desenho);
          arranjo(grupo, px(z.x), pz(z.y), Math.min(z.altura * 0.25, 20));
        } else if (t.forma !== 'serpentina') {
          arranjo(grupo, t.forma === 'meia-lua' ? 0 : 0, t.forma === 'meia-lua' ? pz(h * 0.3) : 0, Math.min(w, h) * 0.12);
        }
        const lista = lugares.get(e.uid);
        const pessoas = ocupacao.get(e.uid)?.pessoas ?? 0;
        cadeirasDe(e).forEach((ch, i) => adicionarCadeira(grupo, px(ch.x), pz(ch.y), ch.a, lista?.[i], i, i < pessoas));
        const nome = etiqueta(tituloMesa(e), { italico: true, tamanho: 0.034 });
        const zn = e.desenho ? zonaDoNome(w, h, e.desenho) : null;
        nome.position.set(zn ? px(zn.x) : 0, ALTURA_MESA + 120, zn ? pz(zn.y) : 0);
        grupo.add(nome);
        continue;
      }

      switch (e.type) {
        case 'PISTA_DANCA': {
          const tex = parquet();
          tex.repeat.set(w / 380, h / 380);
          const p = malha(g(new THREE.BoxGeometry(w, 3, h)), new THREE.MeshStandardMaterial({ map: tex, roughness: 0.35, metalness: 0.05 }), false);
          p.position.y = 1.5;
          grupo.add(p);
          break;
        }
        case 'PALCO':
          caixa3(w, 45, h, noite ? '#2b3753' : '#efe6d4');
          caixa3(4, 140, 4, '#333', 45 + 70, 0, -h * 0.15);
          caixa3(10, 14, 10, '#222', 45 + 145, 0, -h * 0.15);
          break;
        case 'MESA_SOM':
          caixa3(w, 100, h, '#2b2b31', 50);
          for (const fx of [-0.26, 0.26]) {
            const d = malha(g(new THREE.CylinderGeometry(Math.min(h * 0.28, w * 0.13), Math.min(h * 0.28, w * 0.13), 4, 32)), mat('#111'));
            d.position.set(w * fx, 102, 0);
            grupo.add(d);
          }
          break;
        case 'BAR': {
          caixa3(w, 110, h, '#efe7da', 55);
          caixa3(w + 8, 5, h + 8, tema.destaque, 112, 0, 0, { metalness: 0.4, roughness: 0.35 });
          const n = Math.max(2, Math.floor(w / 70));
          for (let k = 0; k < n; k++) {
            const banco = malha(g(new THREE.CylinderGeometry(17, 17, 6, 20)), mat('#3a332b'));
            banco.position.set(px((w / n) * (k + 0.5)), 75, pz(h) + 34);
            const pe = malha(perna, mat('#777', { metalness: 0.6 }));
            pe.scale.set(2, 1.6, 2);
            pe.position.set(px((w / n) * (k + 0.5)), 36, pz(h) + 34);
            grupo.add(banco, pe);
          }
          break;
        }
        case 'MESA_BUFFET': {
          caixa3(w, 85, h, '#fdfbf7');
          const n = Math.max(2, Math.floor(w / 85));
          for (let k = 0; k < n; k++) {
            const prato = malha(g(new THREE.CylinderGeometry(24, 20, 14, 24)), mat('#cfcfcf', { metalness: 0.7, roughness: 0.3 }));
            prato.scale.z = 0.7;
            prato.position.set(px((w / n) * (k + 0.5)), 92, 0);
            grupo.add(prato);
          }
          break;
        }
        case 'BOLO': {
          const mesa = malha(g(new THREE.CylinderGeometry(w / 2, w / 2 + 2, ALTURA_MESA, 32)), mat('#fdfbf7'));
          mesa.position.y = ALTURA_MESA / 2;
          grupo.add(mesa);
          let y = ALTURA_MESA;
          for (const [r, a] of [[24, 16], [18, 14], [12, 12]]) {
            const andar = malha(g(new THREE.CylinderGeometry(r, r, a, 32)), mat('#fffaf2', { roughness: 0.6 }));
            andar.position.y = y + a / 2;
            grupo.add(andar);
            y += a;
          }
          arranjo(grupo, 0, 0, 7, y);
          break;
        }
        case 'MESA_PRESENTES': {
          caixa3(w, ALTURA_MESA, h, '#fdfbf7');
          [[-0.25, 22, '#f0b9a6'], [0.05, 30, tema.destaque], [0.3, 18, '#a9c8df']].forEach(([fx, s, cor]) => caixa3(s as number, s as number, s as number, cor as string, ALTURA_MESA + (s as number) / 2, w * (fx as number), 0));
          break;
        }
        case 'FOTOS': {
          const painel = caixa3(w, 230, 8, noite ? '#34405c' : '#f3e7d2', 115, 0, -h / 2 + 4);
          painel.castShadow = true;
          arranjo(grupo, -w / 2 + 25, -h / 2 + 30, 18, 0);
          arranjo(grupo, w / 2 - 25, -h / 2 + 30, 18, 0);
          break;
        }
        case 'LOUNGE': {
          const sw = w * 0.62;
          for (const lado of [-1, 1]) {
            caixa3(sw, 42, 70, '#e9dfcf', 21, 0, lado * (h / 2 - 53));
            caixa3(sw, 40, 16, '#d7cab4', 62, 0, lado * (h / 2 - 26));
          }
          caixa3(sw * 0.44, 40, 44, '#8a7560', 20);
          break;
        }
        case 'ENTRADA':
          caixa3(10, 240, 30, tema.tinta, 120, -w / 2, 0);
          caixa3(10, 240, 30, tema.tinta, 120, w / 2, 0);
          caixa3(w + 10, 14, 30, tema.tinta, 247, 0, 0);
          break;
        case 'WC':
          caixa3(w, 230, h, '#e8eaec', 115, 0, 0, { transparent: true, opacity: 0.9 });
          break;
        case 'COLUNA':
          caixa3(w, 300, h, '#d6cfc2', 150);
          break;
        case 'ZONA': {
          const z = malha(g(new THREE.PlaneGeometry(w, h)), mat(tema.suave, { transparent: true, opacity: 0.7 }), false);
          z.rotation.x = -Math.PI / 2;
          z.position.y = 1;
          grupo.add(z);
          break;
        }
        case 'PLANTA': {
          const r = Math.min(w, h) / 2;
          const vaso = malha(g(new THREE.CylinderGeometry(r * 0.5, r * 0.38, 45, 20)), mat('#efe9df'));
          vaso.position.y = 22;
          const copa = malha(g(new THREE.SphereGeometry(r, 18, 14)), mat('#6f8f5f', { roughness: 0.95 }));
          copa.scale.y = 1.25;
          copa.position.y = 45 + r * 1.1;
          const copa2 = malha(g(new THREE.SphereGeometry(r * 0.7, 16, 12)), mat('#86a774', { roughness: 0.95 }));
          copa2.position.set(r * 0.35, 45 + r * 1.7, r * 0.2);
          grupo.add(vaso, copa, copa2);
          break;
        }
        case 'ARCO': {
          const arco = malha(g(new THREE.TorusGeometry(w / 2 - 18, 5, 10, 48, Math.PI)), mat(tema.destaque, { metalness: 0.4, roughness: 0.4 }));
          arco.scale.y = 260 / (w / 2 - 18);
          grupo.add(arco);
          for (let k = 0; k <= 16; k++) {
            const a = (k / 16) * Math.PI;
            const f = malha(flor, mat(['#ffffff', '#f4d6dc', tema.destaque, '#c9d8b6'][k % 4], { roughness: 0.9 }));
            f.scale.setScalar(k % 2 ? 11 : 15);
            f.position.set(Math.cos(a) * (w / 2 - 18), Math.sin(a) * 260, 0);
            grupo.add(f);
          }
          break;
        }
        case 'MONOGRAMA':
          grupo.add(textoNoChao(e.name, w, h, "'Great Vibes', cursive", tema.destaque));
          break;
        case 'TEXTO':
          grupo.add(textoNoChao(e.name.toUpperCase(), w, h, 'Montserrat, Arial, sans-serif', tema.tinta, '600'));
          break;
        default:
          caixa3(w, 80, h, '#f2ece2');
      }
      // nome dos espaços (bar, DJ, buffet...) por cima
      if (t.rotulo && e.type !== 'PISTA_DANCA' && e.type !== 'COLUNA') {
        const s = etiqueta((e.name && e.name !== t.nome ? e.name : t.rotulo).toUpperCase(), { tamanho: 0.024 });
        s.position.set(0, e.type === 'WC' || e.type === 'FOTOS' ? 280 : 190, 0);
        grupo.add(s);
      }
    }

    // ─── obstáculos (para caminhar sem atravessar mesas, bares, paredes) ──────
    const RAIO_PESSOA = 22;
    const PASSA = new Set(['PISTA_DANCA', 'ZONA', 'MONOGRAMA', 'TEXTO', 'ENTRADA', 'LOUNGE', 'FOTOS']);
    const obstaculos = planta.elementos.filter(temPosicao).filter((e) => !PASSA.has(e.type)).map((e) => {
      const c = centroDe(e);
      const t = tipoDe(e.type);
      const cadeiras = eMesa(e) && e.chairs > 0 ? 58 : 0; // as cadeiras ocupam ~58 cm à volta
      const redonda = (e.desenho ? e.desenho.forma === 'redonda' : t.forma === 'redonda') && Math.abs(e.w - e.h) < 1;
      return { cx: c.x, cz: c.y, hw: e.w / 2 + cadeiras + RAIO_PESSOA, hh: e.h / 2 + cadeiras + RAIO_PESSOA, r: (-e.rotation * Math.PI) / 180, redonda, raio: e.w / 2 + cadeiras + RAIO_PESSOA };
    });
    const livre = (x: number, z: number) => {
      if (x < 30 || z < 30 || x > L - 30 || z > C - 30) return false;
      for (const o of obstaculos) {
        const dx = x - o.cx;
        const dz = z - o.cz;
        if (o.redonda) { if (dx * dx + dz * dz < o.raio * o.raio) return false; continue; }
        const lx = dx * Math.cos(o.r) - dz * Math.sin(o.r);
        const lz = dx * Math.sin(o.r) + dz * Math.cos(o.r);
        if (Math.abs(lx) < o.hw && Math.abs(lz) < o.hh) return false;
      }
      return true;
    };

    // ─── câmara e controlos ──────────────────────────────────────────────────
    const controlos = new OrbitControls(camera, renderer.domElement);
    controlos.target.copy(centro);
    controlos.enableDamping = true;
    controlos.dampingFactor = 0.08;
    controlos.maxPolarAngle = Math.PI / 2 - 0.06;
    controlos.minDistance = 150;
    controlos.maxDistance = maior * 4;
    controlos.autoRotateSpeed = 0.6;
    const vista = (v: 'perspetiva' | 'cima') => {
      if (v === 'cima') camera.position.set(L / 2, maior * 1.35, C / 2 + 1);
      else camera.position.set(L / 2 + maior * 0.15, maior * 0.62, C + maior * 0.55);
      controlos.target.copy(centro);
      controlos.update();
    };
    vista('perspetiva');

    const ajustar = () => {
      const w = el.clientWidth || 1;
      const h = el.clientHeight || 1;
      renderer.setSize(w, h);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
    };
    ajustar();
    const ro = new ResizeObserver(ajustar);
    ro.observe(el);

    // caminhar: olhos a 1,60 m, olhar arrastando, andar com teclas ou com o comando no ecrã
    const OLHOS = 160;
    let caminhar = false;
    let yaw = 0;
    let pitch = 0;
    const teclas = new Set<string>();
    const pos = new THREE.Vector3();
    const entrar = () => {
      const porta = planta.elementos.find((e) => e.type === 'ENTRADA' && temPosicao(e));
      let x = L / 2;
      let z = C - 150;
      let dirX = 0;
      let dirZ = -1;
      if (porta && temPosicao(porta)) {
        const c = centroDe(porta);
        const r = (porta.rotation * Math.PI) / 180;
        // a porta abre para +y local: é por aí que se entra no salão
        dirX = -Math.sin(r);
        dirZ = Math.cos(r);
        x = c.x + dirX * 170;
        z = c.y + dirZ * 170;
      }
      // se o sítio estiver ocupado, procura o mais perto livre
      for (let k = 0; k < 40 && !livre(x, z); k++) { x += dirX * 25; z += dirZ * 25; }
      pos.set(Math.min(L - 40, Math.max(40, x)), OLHOS, Math.min(C - 40, Math.max(40, z)));
      yaw = Math.atan2(-dirX, -dirZ);
      pitch = -0.08;
    };
    const olhar = { ativo: false, x: 0, y: 0, id: -1 };
    const naTela = renderer.domElement;
    const baixo = (ev: PointerEvent) => { if (!caminhar) return; olhar.ativo = true; olhar.x = ev.clientX; olhar.y = ev.clientY; olhar.id = ev.pointerId; naTela.setPointerCapture(ev.pointerId); };
    const mover = (ev: PointerEvent) => {
      if (!caminhar || !olhar.ativo || ev.pointerId !== olhar.id) return;
      yaw -= (ev.clientX - olhar.x) * 0.005;
      pitch = Math.max(-1.1, Math.min(1.1, pitch - (ev.clientY - olhar.y) * 0.004));
      olhar.x = ev.clientX;
      olhar.y = ev.clientY;
    };
    const cima = (ev: PointerEvent) => { if (ev.pointerId === olhar.id) olhar.ativo = false; };
    naTela.addEventListener('pointerdown', baixo);
    naTela.addEventListener('pointermove', mover);
    naTela.addEventListener('pointerup', cima);
    naTela.addEventListener('pointercancel', cima);
    const teclaBaixo = (ev: KeyboardEvent) => { if (caminhar) { teclas.add(ev.key.toLowerCase()); if (ev.key.startsWith('Arrow')) ev.preventDefault(); } };
    const teclaCima = (ev: KeyboardEvent) => teclas.delete(ev.key.toLowerCase());
    window.addEventListener('keydown', teclaBaixo);
    window.addEventListener('keyup', teclaCima);
    window.addEventListener('blur', () => teclas.clear());

    let quadro = 0;
    let antes = performance.now();
    const animar = () => {
      quadro = requestAnimationFrame(animar);
      const agora = performance.now();
      // passo de cada fotograma (com teto: um fotograma lento não dá um salto por cima das mesas)
      const dt = Math.min(0.1, (agora - antes) / 1000);
      antes = agora;
      if (caminhar) {
        const k = (...n: string[]) => n.some((x) => teclas.has(x));
        let frente = (k('w', 'arrowup') ? 1 : 0) - (k('s', 'arrowdown') ? 1 : 0) - comando.current.y;
        let lado = (k('d') ? 1 : 0) - (k('a') ? 1 : 0) + comando.current.x;
        // setas para os lados viram (mais natural para quem não joga)
        yaw += ((k('arrowleft') ? 1 : 0) - (k('arrowright') ? 1 : 0)) * 1.8 * dt;
        const n = Math.hypot(frente, lado);
        if (n > 1) { frente /= n; lado /= n; }
        const vel = (k('shift') ? 300 : 150) * dt;
        const fx = -Math.sin(yaw);
        const fz = -Math.cos(yaw);
        const dx = (fx * frente + Math.cos(yaw) * lado) * vel;
        const dz = (fz * frente - Math.sin(yaw) * lado) * vel;
        // bate e desliza ao longo do obstáculo
        if (livre(pos.x + dx, pos.z + dz)) { pos.x += dx; pos.z += dz; }
        else if (livre(pos.x + dx, pos.z)) pos.x += dx;
        else if (livre(pos.x, pos.z + dz)) pos.z += dz;
        camera.position.copy(pos);
        camera.rotation.set(pitch, yaw, 0, 'YXZ');
      } else {
        controlos.update();
      }
      renderer.render(cena, camera);
    };
    animar();

    comandos.current = {
      vista: (v) => { caminhar = false; controlos.enabled = true; vista(v); },
      caminhar: (on) => {
        caminhar = on;
        controlos.enabled = !on;
        controlos.autoRotate = false;
        if (on) entrar();
        else { camera.rotation.order = 'XYZ'; vista('perspetiva'); }
      },
      rodar: (on) => { controlos.autoRotate = on; },
      imagem: () => {
        renderer.render(cena, camera);
        const a = document.createElement('a');
        a.href = renderer.domElement.toDataURL('image/png');
        a.download = 'mapa-de-mesas-3d.png';
        a.click();
      },
    };

    return () => {
      cancelAnimationFrame(quadro);
      ro.disconnect();
      naTela.removeEventListener('pointerdown', baixo);
      naTela.removeEventListener('pointermove', mover);
      naTela.removeEventListener('pointerup', cima);
      naTela.removeEventListener('pointercancel', cima);
      window.removeEventListener('keydown', teclaBaixo);
      window.removeEventListener('keyup', teclaCima);
      controlos.dispose();
      geoms.forEach((x) => x.dispose());
      materiais.forEach((m) => m.dispose());
      texturas.forEach((x) => x.dispose());
      cena.traverse((o) => { if (o instanceof THREE.Sprite) o.material.dispose(); if (o instanceof THREE.Mesh && o.material instanceof THREE.MeshBasicMaterial) o.material.dispose(); });
      renderer.dispose();
      renderer.domElement.remove();
    };
  }, [planta, ocupacao, lugares]);

  useEffect(() => {
    const k = (e: KeyboardEvent) => { if (e.key === 'Escape') onFechar(); };
    window.addEventListener('keydown', k);
    return () => window.removeEventListener('keydown', k);
  }, [onFechar]);

  return (
    <div className="mm-3d" role="dialog" aria-modal="true" aria-label="Vista 3D do salão">
      <div ref={caixa} className="mm-3d-tela" />
      <div className="mm-3d-barra">
        <strong>Vista 3D</strong>
        <span className="mm-3d-dica">{aCaminhar
          ? 'W A S D ou setas para andar (Shift corre) · arraste para olhar à volta'
          : 'Arraste para rodar · roda ou dois dedos para aproximar · botão direito ou três dedos para deslocar'}</span>
        <span className="mm-espaco" />
        <button className={`mm-btn${aCaminhar ? ' escuro' : ''}`} aria-pressed={aCaminhar}
          onClick={() => { const on = !aCaminhar; comandos.current?.caminhar(on); setACaminhar(on); setRodar(false); }}>
          <LuFootprints size={15} /> {aCaminhar ? 'Sair do passeio' : 'Caminhar'}
        </button>
        <button className="mm-btn" onClick={() => { comandos.current?.vista('perspetiva'); setACaminhar(false); }}><LuMove3D size={15} /> Perspetiva</button>
        <button className="mm-btn" onClick={() => { comandos.current?.vista('cima'); setACaminhar(false); }}><LuSquare size={15} /> De cima</button>
        {!aCaminhar && <button className={`mm-btn${rodar ? ' escuro' : ''}`} onClick={() => { comandos.current?.rodar(!rodar); setRodar(!rodar); }} aria-pressed={rodar}><LuRotateCw size={15} /> Rodar</button>}
        <button className="mm-btn" onClick={() => comandos.current?.imagem()}><LuCamera size={15} /> Imagem</button>
        <button className="mm-btn icone" onClick={onFechar} aria-label="Fechar a vista 3D"><LuX size={18} /></button>
      </div>
      {aCaminhar && <ComandoPolegar valor={comando} />}
    </div>
  );
}

/** Comando de polegar para andar no telemóvel (e com o rato, para quem não usa teclas). */
function ComandoPolegar({ valor }: { valor: React.MutableRefObject<{ x: number; y: number }> }) {
  const [p, setP] = useState({ x: 0, y: 0 });
  const RAIO = 46;
  const atualizar = (ev: React.PointerEvent<HTMLDivElement>) => {
    const r = ev.currentTarget.getBoundingClientRect();
    let x = ev.clientX - (r.left + r.width / 2);
    let y = ev.clientY - (r.top + r.height / 2);
    const d = Math.hypot(x, y);
    if (d > RAIO) { x = (x / d) * RAIO; y = (y / d) * RAIO; }
    setP({ x, y });
    valor.current = { x: x / RAIO, y: y / RAIO };
  };
  const largar = () => { setP({ x: 0, y: 0 }); valor.current = { x: 0, y: 0 }; };
  return (
    <div className="mm-polegar" aria-label="Comando para andar"
      onPointerDown={(ev) => { ev.currentTarget.setPointerCapture(ev.pointerId); atualizar(ev); }}
      onPointerMove={(ev) => { if (ev.buttons || ev.pointerType === 'touch') atualizar(ev); }}
      onPointerUp={largar} onPointerCancel={largar}>
      <span style={{ transform: `translate(${p.x}px, ${p.y}px)` }} />
    </div>
  );
}

