// T58: a ferramenta num processo filho, para o teste matar o processo ou ter dois PIDs.
// Recebe HS_RAIZ_DADOS do pai: nao importa ambiente_isolado.
import { criarAudioTranscrever } from '../cabine/ferramentas/audio_transcrever.ts';
import { executarFerramenta } from '../cabine/ferramentas/executar.ts';

if (!process.env.HS_RAIZ_DADOS) throw new Error('sem pasta de dados temporaria');
const [base, audio] = process.argv.slice(2);
const ferramenta = criarAudioTranscrever({
  enderecoBase: base!,
  lerChave: () => 'chave-de-mentira-7c1d9e',
  esperar: (ms: number) => new Promise<void>((ok) => setTimeout(ok, Math.min(ms, 10))),
  agora: () => Date.now(),
});
process.exitCode = await executarFerramenta(ferramenta, [`--audio=${audio}`, '--enviar', '--json'], {
  stdout: (t) => void process.stdout.write(t),
  stderr: (t) => void process.stderr.write(t),
});
