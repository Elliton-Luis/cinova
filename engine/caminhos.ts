import path from 'node:path';

export const RAIZ = path.resolve(import.meta.dirname, '..');
export const DIR_ENGINE = path.join(RAIZ, 'engine');
export const DIR_PERFIS = path.join(RAIZ, 'perfis');
export const DIR_CABINE = path.join(RAIZ, 'cabine');
export const DIR_FONTES = path.join(RAIZ, 'assets', 'fontes');
export const DIR_SONS_DO_REPOSITORIO = path.join(RAIZ, 'assets', 'sons');

export const RAIZ_DADOS = path.resolve(process.env.HS_RAIZ_DADOS || RAIZ);
export const DIR_ASSETS = path.join(RAIZ_DADOS, 'assets');
export const DIR_SELOS_DO_CANAL = path.join(RAIZ_DADOS, 'canal', 'selo_da_thumb');
export const DIR_INPUT = path.join(RAIZ_DADOS, 'input');
export const DIR_PROJETOS = path.join(RAIZ_DADOS, 'projetos');
export const DIR_OUTPUT = path.join(RAIZ_DADOS, 'output');
export const DIR_LIVES = path.join(RAIZ_DADOS, 'lives');
export const DIR_INPUT_LIVES = path.join(DIR_INPUT, 'lives');
export const DIR_MARCAS = path.join(RAIZ_DADOS, 'marcas');
export const ARQ_CONFIG_CABINE = path.join(RAIZ_DADOS, 'cabine_config.json');
export const ARQ_INDICE_ASSETS = path.join(DIR_ASSETS, 'indice.json');
