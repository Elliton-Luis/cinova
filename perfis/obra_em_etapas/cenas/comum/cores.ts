// Cores dos desenhos. A marca do cliente pinta fundo, máquinas e linhas; a natureza tem cor própria.
import type { TemaVisualPerfil } from '../../../../engine/contratos.ts';
import { comCoresValidas, contraste, corLegivel, corSobre, misturar } from '../../../_base/cor.ts';
import deFabrica from '../../perfil.json' with { type: 'json' };

export type Cores = ReturnType<typeof coresDaObra>;

// O tema de fábrica vem do perfil.json. Com ele, a natureza sai com os tons do céu e das máquinas.
const { destaque: MARCA_DE_FABRICA, fundo: SOMBRA_DE_FABRICA } = deFabrica.tema;
// Planta e sombra têm sempre o mesmo tom, qualquer que seja a cor do cliente.
const verde = (quanto: number) => misturar(SOMBRA_DE_FABRICA, MARCA_DE_FABRICA, quanto);

// Multiplicar os 3 canais aviva o tom sem mudar o matiz nem a saturação.
function avivar(cor: string, vezes: number): string {
  const canais = canaisDe(cor).map((v) => Math.min(255, Math.round(v * vezes)));
  return `#${canais.map((v) => v.toString(16).padStart(2, '0')).join('')}`;
}

const canaisDe = (cor: string): number[] => {
  const seis = misturar(cor, cor, 0); // aceita `#RGB`
  return [1, 3, 5].map((i) => parseInt(seis.slice(i, i + 2), 16));
};

// Matiz em graus. Cinza, preto, branco e marrom apagado não contam.
function matiz(cor: string): number | null {
  const [r, g, b] = canaisDe(cor);
  const [maior, menor] = [Math.max(r, g, b), Math.min(r, g, b)];
  if (maior - menor < 60) return null;
  const h = maior === r ? (g - b) / (maior - menor) : maior === g ? (b - r) / (maior - menor) + 2 : (r - g) / (maior - menor) + 4;
  return (h * 60 + 360) % 360;
}

const entre = (valor: number | null, de: number, ate: number): boolean => valor !== null && valor >= de && valor <= ate;
const AZUL_DO_FUNDO = 104; // canal mais forte do fundo de uma marca azul-marinho

// Sem cor de cliente, o fundo é o do tema. Com ela, um tom escuro dela, legível para o texto.
function fundoDaPrancha(t: TemaVisualPerfil): string {
  if (t.destaque.toUpperCase() === MARCA_DE_FABRICA.toUpperCase()) return t.fundo;
  const grau = matiz(t.destaque);
  // O tom escuro do amarelo e do laranja é um verde-lama.
  if (entre(grau, 18, 65)) return SOMBRA_DE_FABRICA;
  // O azul-marinho misturado com preto perde o azul.
  if (entre(grau, 200, 260) && contraste(t.destaque, '#05090C') < 4.5) return avivar(t.destaque, AZUL_DO_FUNDO / Math.max(...canaisDe(t.destaque)));
  let tom = t.fundo;
  for (let quanto = 0.72; quanto <= 0.96; quanto += 0.03) {
    tom = misturar(t.destaque, '#05090C', quanto);
    if (contraste(t.texto, tom) >= 7 && contraste(t.destaque, tom) >= 4.5) break;
  }
  return tom;
}

// A forma da marca pede 3:1 contra o fundo. A cor escura aviva e, se não bastar, recebe branco.
function marcaVisivel(cor: string, fundo: string): string {
  const maior = Math.max(1, ...canaisDe(cor));
  let tom = cor;
  for (let vezes = 1.05; contraste(tom, fundo) < 3 && vezes < 255 / maior + 0.05; vezes += 0.05) tom = avivar(cor, Math.min(vezes, 255 / maior));
  const vivo = tom;
  for (let quanto = 0.02; contraste(tom, fundo) < 3 && quanto <= 1; quanto += 0.02) tom = misturar(vivo, '#FFFFFF', quanto);
  return tom;
}

// A letra sobre a marca parte do papel ou da tinta e muda só até chegar a 4,5:1.
const letraSobre = (marca: string, papel: string, tinta: string): string =>
  corLegivel(corSobre(marca, papel, tinta), marca, corSobre(marca, '#FFFFFF', '#000000'));

export function coresDaObra(tema: TemaVisualPerfil) {
  const t = comCoresValidas(tema, deFabrica.tema);
  const ceu = fundoDaPrancha(t);
  const papel = t.texto;
  // O fundo mais claro em que a marca aparece é a nuvem.
  const nuvem = misturar(ceu, papel, 0.12);
  const cor1 = marcaVisivel(t.destaque, nuvem);
  const cor2 = t.destaque_secundario ?? t.destaque;
  const terra = t.borda;
  const terraEscura = t.fundo_secundario;
  const concreto = t.superficie;
  // O contorno tem o tom de fábrica: a borda da terra não muda com a cor do cliente.
  const tinta = misturar(misturar(terraEscura, SOMBRA_DE_FABRICA, 0.75), SOMBRA_DE_FABRICA, 0.1);
  const linha = misturar(tinta, ceu, 0.25);
  const parede = misturar(papel, MARCA_DE_FABRICA, 0.14);
  return {
    ceu, papel, cor1, cor2, terra, terraEscura, concreto, tinta, linha, parede,
    luz: MARCA_DE_FABRICA, // janela e luminária: sempre quente
    // `marca` é legível também sobre uma nuvem.
    marca: corLegivel(cor1, nuvem, papel), sobreMarca: letraSobre(cor1, papel, tinta),
    folha: verde(0.34), folhaClara: verde(0.5), folhaEscura: verde(0.2), sombra: SOMBRA_DE_FABRICA,
    cor1Escura: misturar(cor1, terraEscura, 0.4), cor1Clara: misturar(cor1, papel, 0.55),
    cor2Escura: misturar(cor2, tinta, 0.3),
    concretoEscuro: misturar(concreto, ceu, 0.28), concretoClaro: misturar(concreto, papel, 0.6),
    terraClara: misturar(terra, papel, 0.22), terraFunda: misturar(terraEscura, tinta, 0.35),
    tijolo: misturar(terra, cor2, 0.45), tijoloClaro: misturar(misturar(terra, cor2, 0.45), papel, 0.18),
    madeira: misturar(terra, MARCA_DE_FABRICA, 0.4),
    paredeSombra: misturar(parede, terra, 0.25),
    vidro: misturar(ceu, papel, 0.32), vidroClaro: misturar(ceu, papel, 0.55),
    distante: misturar(ceu, papel, 0.07), grade: misturar(ceu, papel, 0.075), nuvem,
    asfalto: misturar(tinta, concreto, 0.14), aco: misturar(ceu, concreto, 0.55),
  };
}
