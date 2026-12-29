// Os estilos de thumb e o que cada um pede, sem React: o Node também lê.
export type EstiloDeThumb = 'risco' | 'carimbo' | 'desmorona' | 'cruza' | 'papel' | 'objeto';

export type FichaDoEstilo = {
  aparencia: string;
  textos: string[];
  opcionais: string[];
  exemplo: string; // os parâmetros depois do "|"
};

const OBRA = 'imagem="originais/imagens/obra.jpg"';

export const ESTILOS_DE_THUMB: Record<EstiloDeThumb, FichaDoEstilo> = {
  risco: {
    aparencia: 'três linhas, a do meio riscada de vermelho, a última na cor forte',
    textos: ['texto', 'risco', 'resposta'],
    opcionais: [],
    exemplo: `${OBRA} texto="Isso é" risco="Ciência" resposta="Fé."`,
  },
  carimbo: {
    aparencia: 'texto grande e um carimbo de borracha torto por cima',
    textos: ['texto', 'carimbo'],
    opcionais: [],
    exemplo: `${OBRA} foco="0.36,0.40" zoom=1.6 texto="Valia / uma casa." carimbo="Murchou"`,
  },
  desmorona: {
    aparencia: 'a palavra quebra e cai a partir da metade',
    textos: ['texto'],
    opcionais: ['chapeu'],
    exemplo: `${OBRA} texto="Certeza"`,
  },
  cruza: {
    aparencia: 'uma palavra atravessa a obra, e a obra vira negativo dentro da letra',
    textos: ['texto'],
    opcionais: ['negativo'],
    exemplo: `${OBRA} texto="Ninguém viu." negativo=cor`,
  },
  papel: {
    aparencia: 'papel antigo, gravura e letra de tipografia em preto e vermelho',
    textos: ['texto'],
    opcionais: [],
    exemplo: `${OBRA} texto="Parabéns, / perderam."`,
  },
  objeto: {
    aparencia: 'um objeto, uma palavra enorme e uma frase pequena',
    textos: ['texto', 'frase'],
    opcionais: ['recorte'],
    exemplo: `${OBRA} texto="Papel" frase="eles não compraram a flor"`,
  },
};

export const PARAMETROS_COMUNS = 'imagem (obrigatória), foco="x,y", zoom=1 a 3, luz=0.5 a 2, lado=direita (não no cruza), logo=<nome>, selo=nao (sem o selo do canal)';
