// T49: começo, meio e fim de cada efeito novo, em 16:9 e 9:16, e o meio igual em 2 desenhos (item 13).
import { conferirMesmoQuadro, prepararVivo, type Tela } from './ensaio_vivo_de_teste.ts';
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { distancia, limpa, momentos } from './efeitos_tela_de_teste.ts';

prepararVivo();

/** Quantas cópias amarelas há lado a lado, na linha que tem mais delas; menos de 3 pontos seguidos é sobra de borda. */
function figurasLadoALado({ rgb, largura, altura }: Tela): number {
  let maximo = 0;
  for (let y = 0; y < altura; y++) {
    let [n, seguidos] = [0, 0];
    for (let x = 0; x < largura; x++) {
      const i = (y * largura + x) * 3;
      const amarelo = rgb[i] > 120 && rgb[i + 1] > 120 && rgb[i + 2] < rgb[i] * 0.5;
      seguidos = amarelo ? seguidos + 1 : 0;
      if (seguidos === 3) n++;
    }
    maximo = Math.max(maximo, n);
  }
  return maximo;
}

type Caso = {
  obra: string;
  params: string;
  fundo?: string;
  comecaDiferente?: boolean;
  enquadramento?: string; // o do efeito, quando não é o do roteiro
  fim: 'fundo' | 'obra' | 'girada' | 'multidao';
};
const COM_FIGURA = 'recorte="figura_grande.png" fundo_limpo="fundo.png"';
const CASOS: Record<string, Caso> = {
  poeira: { obra: 'obra_fig.png', params: COM_FIGURA, fundo: 'fundo.png', fim: 'fundo' },
  fogo: { obra: 'obra.png', params: 'fundo_limpo="mundo.png"', fundo: 'mundo.png', fim: 'fundo' },
  // A lanterna mantém os pontos da `camera`, com o zoom dela, de 1,15.
  lanterna: { obra: 'obra.png', params: '', comecaDiferente: true, fim: 'obra', enquadramento: 'camera="0.5,0.5,1.15;0.5,0.5,1.15"' },
  engrenagem: { obra: 'rodas.png', params: 'area="0.5,0.5,0.3"', fim: 'girada' },
  esboco: { obra: 'obra.png', params: '', comecaDiferente: true, fim: 'obra' },
  multidao: { obra: 'obra_fig.png', params: COM_FIGURA, fundo: 'fundo.png', fim: 'multidao' },
};

for (const [nome, caso] of Object.entries(CASOS)) {
  for (const formato of ['16:9', '9:16']) {
    test(`T49: comeco, meio e fim de ${nome} em ${formato}`, async () => {
      const obra = await limpa(caso.obra, formato, caso.enquadramento);
      const fundo = caso.fundo ? await limpa(caso.fundo, formato) : undefined;
      const { tl, meio, comeco, doMeio, fim } = await momentos(nome, `imagem="${caso.obra}" efeito=${nome} ${caso.params}`, formato);
      // Os traços da engrenagem são finos: pouca coisa muda de lugar.
      const minimo = nome === 'engrenagem' ? 0.02 : 0.04;

      const inicio = distancia(comeco, obra);
      if (caso.comecaDiferente) assert.ok(inicio > 0.2, `o começo já é a obra: ${inicio}`);
      else assert.ok(inicio < 0.03, `o começo não parece a obra: ${inicio}`);
      assert.ok(distancia(doMeio, obra) > minimo, `o meio é a obra parada: ${distancia(doMeio, obra)}`);
      if (fundo) assert.ok(distancia(doMeio, fundo) > minimo, `o meio já é o fundo: ${distancia(doMeio, fundo)}`);
      if (caso.fim === 'fundo') assert.ok(distancia(fim, fundo!) < 0.05, `o fim não é o fundo: ${distancia(fim, fundo!)}`);
      if (caso.fim === 'obra') assert.ok(distancia(fim, obra) < 0.05, `o fim não é a obra: ${distancia(fim, obra)}`);
      if (caso.fim === 'girada') assert.ok(distancia(fim, obra) > minimo, `os anéis não giraram: ${distancia(fim, obra)}`);
      if (caso.fim === 'multidao') {
        // Conta cópias, e não área: em pé a figura encolhe para a multidão caber.
        assert.equal(figurasLadoALado(obra), 1);
        assert.ok(figurasLadoALado(fim) >= 4, `${figurasLadoALado(fim)} cópias lado a lado`);
      }
      await conferirMesmoQuadro(tl, meio);
    });
  }
}
