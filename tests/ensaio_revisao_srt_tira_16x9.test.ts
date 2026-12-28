// T12, rodada 2, item 7: o .srt e a tira de papel em 16:9. O vídeo usa o dublê; a tira, o Remotion de verdade.
import { conferirSrt } from './srt_de_teste.ts';
import { test } from 'node:test';
import { prepararAuditoria } from './auditoria_de_teste.ts';

prepararAuditoria();

test('T12 r2 item 7: o .srt tem os blocos, tempos e pontuacao da tira de papel em 16:9', () =>
  conferirSrt('colagem_editorial', '16:9', 'colagem_jornal', 'manchete="Ideia"'));
