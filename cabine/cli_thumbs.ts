import { criarPerfil } from '../engine/criar_perfil.ts';
import { carregarPerfil } from '../engine/perfis_loader.ts';
import { gerarThumbsDoArquivo, gerarThumbsDoProjeto } from '../engine/thumbs/gerar_thumbs.ts';
import { listarEstilosDoPerfil } from '../engine/thumbs/validar_thumbs.ts';
import { ESTILOS_DE_THUMB, PARAMETROS_COMUNS, type EstiloDeThumb } from '../perfis/_base/thumbs/catalogo.ts';

type Flags = Record<string, string | boolean>;

const USO_THUMBS = 'Uso: npm run -s cli -- thumbs <id_projeto> | --arquivo=<thumbs.txt> --saida=<pasta> --perfil=<id>';
const USO_PERFIL = 'Uso: npm run -s cli -- novo-perfil --id=<id> --base=<perfil> [--nome="..."]';

const lerFlag = (flags: Flags, nome: string): string => (typeof flags[nome] === 'string' ? (flags[nome] as string) : '');

export async function rodarComandoThumbs(id: string | undefined, flags: Flags): Promise<void> {
  const [arquivo, saida, perfil] = ['arquivo', 'saida', 'perfil'].map((n) => lerFlag(flags, n));
  if (!id && !(arquivo && saida && perfil)) throw new Error(USO_THUMBS);
  const r = id ? await gerarThumbsDoProjeto(id) : await gerarThumbsDoArquivo(arquivo, saida, perfil);
  for (const thumb of r.arquivos) console.log(`Thumb : ${thumb}`);
  console.log(`Folha : ${r.folha}`);
  for (const aviso of r.avisos) console.log(`  aviso: ${aviso}`);
}

export function mostrarReferenciaDeThumbs(flags: Flags): void {
  const perfil = lerFlag(flags, 'perfil');
  const estilos = (perfil ? listarEstilosDoPerfil(carregarPerfil(perfil)) : Object.keys(ESTILOS_DE_THUMB)) as EstiloDeThumb[];
  for (const estilo of estilos) {
    const { aparencia, textos, opcionais } = ESTILOS_DE_THUMB[estilo];
    console.log(`[${estilo}] ${aparencia}`);
    console.log(`  textos: ${textos.join(', ')}${opcionais.length ? ` | opcionais: ${opcionais.join(', ')}` : ''}`);
  }
  console.log(`em todos: ${PARAMETROS_COMUNS}`);
  console.log('" / " dentro de texto quebra a linha.\n\nExemplo de thumbs.txt:');
  estilos.slice(0, 3).forEach((e, i) => console.log(`== ${i + 1} ${e} | ${ESTILOS_DE_THUMB[e].exemplo}`));
  if (estilos.length > 3) {
    console.log('\nOutros estilos, para trocar no exemplo:');
    for (const e of estilos.slice(3)) console.log(`== 1 ${e} | ${ESTILOS_DE_THUMB[e].exemplo}`);
  }
}

export function rodarComandoNovoPerfil(flags: Flags): void {
  const [id, base, nome] = ['id', 'base', 'nome'].map((n) => lerFlag(flags, n));
  if (!id || !base) throw new Error(USO_PERFIL);
  console.log(`Perfil criado : ${criarPerfil(id, base, nome)}`);
}
