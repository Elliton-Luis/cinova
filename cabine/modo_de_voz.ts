// O modo de voz de um roteiro solto, que ainda não tem projeto.
import type { ModoVozProjeto, RoteiroParsed } from '../engine/contratos.ts';

export function inferirModoVoz(roteiro: RoteiroParsed): ModoVozProjeto {
  if (roteiro.cenas.every((c) => c.falas.length === 0)) return 'sem_voz';
  return Object.keys(roteiro.vozes).length > 0 ? 'tts_kokoro' : 'externo';
}
