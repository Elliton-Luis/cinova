import type { ComponentType } from 'react';
import type { NomeDoDesenho } from '../comum/parametros.ts';
import { Caixa } from './caixa.tsx';
import { Calendario } from './calendario.tsx';
import { Caminhao } from './caminhao.tsx';
import { Celular } from './celular.tsx';
import { Consulta } from './consulta.tsx';
import { Escudo } from './escudo.tsx';
import { Grafico } from './grafico.tsx';
import { Mensagem } from './mensagem.tsx';
import { Dinheiro } from './dinheiro.tsx';
import { Documento } from './documento.tsx';
import { Ferramenta } from './ferramenta.tsx';
import { Loja } from './loja.tsx';
import { Pessoa } from './pessoa.tsx';
import { Predio } from './predio.tsx';
import type { PropsDesenho } from './traco.tsx';

export const DESENHOS: Record<NomeDoDesenho, ComponentType<PropsDesenho>> = {
  pessoa: Pessoa, celular: Celular, documento: Documento, loja: Loja, predio: Predio,
  caminhao: Caminhao, dinheiro: Dinheiro, calendario: Calendario, ferramenta: Ferramenta, caixa: Caixa,
  consulta: Consulta,
  mensagem: Mensagem,
  escudo: Escudo,
  grafico: Grafico,
};

// O nome já chega conferido por `lerDesenho`: desconhecido vira `caixa`.
export const obterDesenho = (nome: NomeDoDesenho): ComponentType<PropsDesenho> => DESENHOS[nome];
