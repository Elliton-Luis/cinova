// T54 comp. 7: roda num processo filho uma ferramenta cujo erro escapa da Promise.
import { PassThrough } from 'node:stream';
import { executarFerramenta } from '../cabine/ferramentas/executar.ts';
import { ARQUIVO, criarFerramenta } from './ferramentas_de_teste.ts';

const erroComSegredo = () => Object.assign(new Error(`quebrou com ${process.env.FERRAMENTA_SEGREDO}`), { code: 'EPIPE' });
const nuncaTermina = () => new Promise<never>(() => {});

const CASOS = {
  fluxo_com_erro: () => {
    new PassThrough().destroy(erroComSegredo());
    return nuncaTermina();
  },
  rejeicao_e_espera: () => {
    void Promise.reject(erroComSegredo());
    return nuncaTermina();
  },
  duas_rejeicoes: () => {
    for (const atraso of [10, 300]) setTimeout(() => void Promise.reject(erroComSegredo()), atraso);
    return nuncaTermina();
  },
  rejeicao_e_retorna: () => {
    void Promise.reject(erroComSegredo());
    return { resultado: { volume: -14 } };
  },
};

const [caso, ...extras] = process.argv.slice(2);
const { ferramenta } = criarFerramenta(CASOS[caso as keyof typeof CASOS]);
// Sem process.exit: o processo tem de terminar sozinho.
process.exitCode = await executarFerramenta(ferramenta, [`--entrada=${ARQUIVO}`, '--contagem=5', ...extras], {
  stdout: (texto) => void process.stdout.write(texto),
  stderr: (texto) => void process.stderr.write(texto),
});
