import type { EstiloDeThumb } from '../../perfis/_base/thumbs/catalogo.ts';

// Uma linha "== N estilo | ..." do thumbs.txt.
export type OpcaoDeThumb = { numero: number; estilo: string; params: Record<string, unknown> };

export type CoresDaThumb = { claro: string; escuro: string; forte: string; carimbo: string };
export type FontesDaThumb = { forte: string; papel: string };

// O que o desenho recebe. `imagem` e `logo` são nomes de arquivo na pasta pública do render.
export type DadosDaThumb = {
  estilo: EstiloDeThumb;
  params: Record<string, string>;
  imagem: string;
  logo?: string;
  tema_claro: boolean;
  cores: CoresDaThumb;
  ajustar_cor_forte?: boolean; // a cor veio do tema: clarear até dar leitura
  fontes: FontesDaThumb;
};
