import { audioExtrair } from './audio_extrair.ts';
import { audioTranscrever } from './audio_transcrever.ts';
import { corteMontar } from './corte_montar.ts';
import { liveGuardar } from './live_guardar.ts';
import { COMANDO_DA_LISTA, listarFerramentas, montarCatalogo } from './catalogo.ts';
import { executarFerramenta } from './executar.ts';
import type { Ferramenta, Saidas } from './tipos.ts';

// Cada ferramenta nova entra nesta lista.
const FERRAMENTAS: Ferramenta[] = [liveGuardar, audioExtrair, audioTranscrever, corteMontar];

const COMANDOS_ANTIGOS = [
  'acervo', 'ajuda', 'anexar-audio', 'aprovar', 'conferir', 'criar', 'gerar-exemplo', 'limpar', 'listar',
  'novo-perfil', 'perfis', 'plano', 'previa', 'produzir', 'qualidade', 'recados', 'recortar', 'referencia',
  'retomar', 'roteiro', 'thumbs', 'volume',
] as const;

const SAIDAS_DO_TERMINAL: Saidas = {
  stdout: (texto) => process.stdout.write(texto),
  stderr: (texto) => process.stderr.write(texto),
};

// Devolve undefined quando o comando não é da casca das ferramentas.
export async function rodarFerramentaNoTerminal(comando: string, args: string[]): Promise<number | undefined> {
  const catalogo = montarCatalogo(FERRAMENTAS, COMANDOS_ANTIGOS);
  if (comando === COMANDO_DA_LISTA) return listarFerramentas(catalogo, args, SAIDAS_DO_TERMINAL);
  const ferramenta = catalogo.achar(comando);
  return ferramenta ? executarFerramenta(ferramenta, args, SAIDAS_DO_TERMINAL) : undefined;
}
