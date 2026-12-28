// `conferir --folha`: os quadros parados das cenas, sem a prévia.
import { gerarFolhaRapida } from '../engine/ciclo/folha_do_projeto.ts';

export async function rodarComandoFolha(idProjeto: string, pedidas: string | boolean | undefined): Promise<void> {
  const lista = typeof pedidas === 'string' ? pedidas.split(',').map((c) => c.trim()).filter(Boolean) : undefined;
  // `--cenas a,b` chega sem valor: o nome das cenas vira outro argumento.
  if (pedidas !== undefined && !lista?.length) throw new Error('Use --cenas=a,b');
  const { folha, cenas, avisos } = await gerarFolhaRapida(idProjeto, lista);
  console.log(`Folha rápida  : ${folha}`);
  console.log(`Cenas         : ${cenas.join(', ')}`);
  for (const aviso of avisos) console.log(`  aviso: ${aviso}`);
  console.log('A folha não mostra a legenda nem o nome do canal. Ela não substitui a prévia na aprovação.');
}
