// Dubles dos processos externos que ainda anotam, no arquivo de T_ALINHAMENTOS, cada pedido de alinhamento.
import { appendFileSync } from 'node:fs';
import { pedidosDeAlinhamento } from './idiomas_processos_duble.ts';

process.on('exit', () => appendFileSync(process.env.T_ALINHAMENTOS!, 'alinhou\n'.repeat(pedidosDeAlinhamento.length)));
