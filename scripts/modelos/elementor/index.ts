// Modelos do catálogo feitos a partir de convites do Elementor: cada receita parte da página
// convertida pelo importador (o desenho fica igual ao original) e troca os dados pessoais por
// variáveis, blocos do painel e fotos livres.
import type { InviteDoc } from '../../../src/convite/documento/schema';
import type { ResolverImagem } from '../blocos';
import { ANIVERSARIOS } from './aniversarios';
import { CASAMENTOS } from './casamentos';
import { DIAMOND } from './diamond';
import { EMERALD } from './emerald';
import { maresia } from './maresia';
import type { Config } from './padrao';

export interface Receita {
  /** Página do WordPress (id) com o convite original. */
  wpId: number;
  slug: string;
  nome: string;
  pacoteId: number;
  tipo: string;
  categoria: string;
  /** Passa primeiro pelo anonimizador (nomes e contactos que a receita não trata um a um). */
  anonimizar?: boolean;
  /** Nós indicados à mão: servem de medida à deteção automática da importação por link. */
  config?: Config;
  aplicar: (doc: InviteDoc, img: ResolverImagem) => InviteDoc;
}

export const RECEITAS: Receita[] = [maresia, ...CASAMENTOS, ...EMERALD, ...DIAMOND, ...ANIVERSARIOS];
