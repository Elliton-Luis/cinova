// `referencia efeitos`: o que cada efeito do perfil diz, o que pede e a linha pronta.
import { carregarPerfil } from '../engine/perfis_loader.ts';
import { listarCenasDoPerfil } from '../perfis/catalogo_cenas.ts';

export function mostrarReferenciaDeEfeitos(flags: Record<string, unknown>): void {
  if (!flags.perfil) throw new Error('Diga o perfil: referencia efeitos --perfil=<id>.');
  const perfil = carregarPerfil(String(flags.perfil));
  const cenas = listarCenasDoPerfil(perfil.cenas_permitidas).filter((c) => c.efeitos?.length);
  if (!cenas.length) {
    console.log(`O perfil "${perfil.id}" não tem efeitos.`);
    return;
  }
  for (const cena of cenas) {
    for (const efeito of cena.efeitos!) {
      console.log(`[${efeito.nome}] ${efeito.diz}`);
      console.log(`  fala: ${efeito.frase}`);
      console.log(`  pede: ${efeito.pede.map((p) => p.parametro).join(', ') || 'só a imagem'} | cena: ao menos ${efeito.segundos_minimos} s`);
      console.log(`  pronto: == id ${cena.tipo} | | imagem="originais/imagens/obra.jpg" ${efeito.exemplo}`);
    }
  }
}
