// `recortar`: confere o pedido, separa a figura no Python e registra os 2 arquivos no acervo.
import { createHash } from 'node:crypto';
import { copyFileSync, existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { executarProcesso } from '../engine/ambiente/processos.ts';
import { ambienteDoPython, exigirPython } from '../engine/ambiente/python.ts';
import { ARQ_INDICE_ASSETS, DIR_ASSETS, DIR_CABINE, RAIZ_DADOS } from '../engine/caminhos.ts';
import { carregarIndiceAcervo, salvarIndiceAcervo, type ItemAcervo } from '../engine/midia/acervo.ts';
import { comTrava } from '../engine/midia/trava_de_arquivo.ts';

const USO = 'Uso: npm run -s cli -- recortar <imagem> --figura="x,y;x,y;x,y" [--figura=...] --saida=<nome> [--sobrescrever]';
const PRAZO_MS = 60_000;
// O que este comando gravou (arquivo e hash): só isso o `--sobrescrever` troca.
const ARQ_FEITOS = path.join(DIR_ASSETS, 'imagens', 'recortes_feitos.json');

function lerFigura(texto: string): number[][] {
  const pontos = texto.split(';').map((p) => p.trim()).filter(Boolean)
    .map((p) => p.split(',').map((n) => (n.trim() ? Number(n) : NaN)));
  if (pontos.length < 3) throw new Error(`O contorno "${texto}" tem menos de 3 pontos.`);
  if (pontos.some((p) => p.length !== 2 || !p.every((n) => n >= 0 && n <= 1))) {
    throw new Error(`O contorno "${texto}" tem ponto fora da imagem. Use frações de 0 a 1, como "0.2,0.4".`);
  }
  return pontos;
}

function lerPedido(args: string[]) {
  const valores = (nome: string) => args.filter((a) => a.startsWith(`--${nome}=`)).map((a) => a.slice(nome.length + 3));
  const [imagem] = args.filter((a) => !a.startsWith('--'));
  const figuras = valores('figura').map(lerFigura);
  const [saida] = valores('saida');
  if (!imagem || !figuras.length || !saida) throw new Error(USO);
  if (!/^[a-z0-9_]+$/.test(saida)) throw new Error('O nome de --saida usa só letras minúsculas, números e "_".');
  const origem = [path.resolve(imagem), path.resolve(RAIZ_DADOS, imagem)].find((c) => existsSync(c) && statSync(c).isFile());
  if (!origem) throw new Error(`Imagem não encontrada: "${imagem}".`);
  return { origem, figuras, saida, sobrescrever: args.includes('--sobrescrever') };
}

const lerFeitos = (): Record<string, string> => (existsSync(ARQ_FEITOS) ? JSON.parse(readFileSync(ARQ_FEITOS, 'utf-8')) : {});

// Arquivos que existem não se perdem: nem a origem, nem o que o comando não fez.
function conferirDestinos(destinos: string[], origem: string, sobrescrever: boolean): void {
  const feitos = lerFeitos();
  for (const destino of destinos.filter((d) => existsSync(d))) {
    const nome = path.basename(destino);
    if (statSync(destino).ino === statSync(origem).ino) throw new Error(`"${nome}" é a própria imagem de origem. Use outro --saida.`);
    if (!sobrescrever) throw new Error(`"${nome}" já existe. Use outro --saida, ou --sobrescrever para trocar um recorte feito por este comando.`);
    if (feitos[nome] !== resumir(destino)) throw new Error(`"${nome}" já existe e não foi feito por este comando. Use outro --saida.`);
  }
}

const resumir = (arquivo: string) => createHash('sha1').update(readFileSync(arquivo)).digest('hex').slice(0, 12);

// A origem e a licença vêm da obra. Imagem fora do índice não entra: pode ser arquivo do usuário.
function registrar(origem: string, criados: string[]): boolean {
  return comTrava(ARQ_INDICE_ASSETS, () => {
    const indice = carregarIndiceAcervo();
    const doHash = resumir(origem);
    const obra = indice.itens.find((i) => path.resolve(RAIZ_DADOS, i.caminho_relativo) === origem || i.hash_sha1 === doHash);
    if (!obra) return false;
    for (const arquivo of criados) {
      const caminho = path.relative(RAIZ_DADOS, arquivo).replace(/\\/g, '/');
      const hash = resumir(arquivo);
      const item: ItemAcervo = {
        id: `imagens_${hash}`, hash_sha1: hash, tipo: 'imagem', caminho_relativo: caminho,
        origem: obra.origem, licenca: obra.licenca, tags: [path.basename(arquivo, path.extname(arquivo))], adicionado_em: new Date().toISOString(),
      };
      indice.itens = [...indice.itens.filter((i) => i.caminho_relativo !== caminho), item];
    }
    salvarIndiceAcervo(indice);
    return true;
  });
}

export async function rodarComandoRecortar(args: string[]): Promise<void> {
  const { origem, figuras, saida, sobrescrever } = lerPedido(args);
  const nomes = [`${saida}_recorte.png`, `${saida}_fundo.jpg`];
  const destino = path.join(DIR_ASSETS, 'imagens');
  const criados = nomes.map((n) => path.join(destino, n));
  conferirDestinos(criados, origem, sobrescrever);
  const temporaria = mkdtempSync(path.join(tmpdir(), 'recorte_'));
  try {
    const arquivoDasFiguras = path.join(temporaria, 'figuras.json');
    writeFileSync(arquivoDasFiguras, JSON.stringify(figuras), 'utf-8');
    const provisorios = nomes.map((n) => path.join(temporaria, n));
    const r = await executarProcesso(exigirPython('principal'), [path.join(DIR_CABINE, 'recortar.py'), origem, arquivoDasFiguras, ...provisorios], {
      env: ambienteDoPython(),
      tempoMaximoMs: PRAZO_MS,
    });
    if (r.codigo !== 0) throw new Error(`Não foi possível recortar: ${r.erro.trim() || r.saida.trim() || 'o processo passou do prazo'}`);
    mkdirSync(destino, { recursive: true });
    criados.forEach((arquivo, i) => copyFileSync(provisorios[i], arquivo));
    comTrava(ARQ_FEITOS, () => {
      const feitos = { ...lerFeitos(), ...Object.fromEntries(criados.map((a) => [path.basename(a), resumir(a)])) };
      writeFileSync(ARQ_FEITOS, JSON.stringify(feitos, null, 2), 'utf-8');
    });
    const registrado = registrar(origem, criados);
    for (const arquivo of criados) console.log(path.relative(RAIZ_DADOS, arquivo).replace(/\\/g, '/'));
    if (!registrado) console.log('Aviso: a imagem não está no índice do acervo. Os recortes ficaram fora do índice.');
  } finally {
    rmSync(temporaria, { recursive: true, force: true });
  }
}
