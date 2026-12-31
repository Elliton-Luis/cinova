import { FalhaDaFerramenta } from './falha.ts';

const falha = (codigo: string, motivo: string, comoCorrigir: string) =>
  new FalhaDaFerramenta(codigo, motivo, comoCorrigir);

const CONTINUAR = 'Execute o mesmo comando de novo: ele continua o trabalho, sem enviar outra vez.';

export const recusarAudio = (motivo: string) =>
  falha('audio_invalido', motivo, 'Crie o som com: npm run -s cli -- audio-extrair --live="<nome>"');

export const faltaChave = () =>
  falha('chave_faltando', 'Falta a chave da Speechmatics.', 'Peça ao usuário para preencher SPEECHMATICS_API_KEY no .env.');

export const chaveRecusada = () =>
  falha('chave_recusada', 'A Speechmatics recusou a chave.', 'Peça ao usuário para conferir SPEECHMATICS_API_KEY no .env.');

// A pasta da live pode ter sido copiada com a marca, e o outro computador pode já ter as palavras.
const VER_O_OUTRO_COMPUTADOR = 'Veja antes se a pasta da live no outro computador já tem as palavras em transcricao/.';

const conferirAMarca = (arquivoDaMarca: string) =>
  `Pergunte ao usuário. Confira o painel da Speechmatics. Só então apague o arquivo "${arquivoDaMarca}".`;

// O sistema pode reusar um PID: a marca de um processo morto pode parecer viva.
export const jaEmAndamento = (arquivoDaMarca: string) =>
  falha(
    'em_andamento',
    'Outro processo está a enviar este áudio.',
    `Espere ele terminar e execute o mesmo comando. Se nenhum está a enviar: ${conferirAMarca(arquivoDaMarca)}`,
  );

export const envioIncerto = (arquivoDaMarca: string) =>
  falha(
    'envio_incerto',
    'Não se sabe se a Speechmatics recebeu este áudio. Um novo envio pode ser cobrado 2 vezes.',
    `${VER_O_OUTRO_COMPUTADOR} ${conferirAMarca(arquivoDaMarca)}`,
  );

export const idiomaInvalido = () =>
  falha('idioma_invalido', 'O --idioma não é um código de idioma.', 'Use 2 ou 3 letras minúsculas, como pt ou en.');

export const envioRecusado = (http: number) =>
  falha('envio_recusado', `A Speechmatics recusou o envio com HTTP ${http}.`, 'Confira o --idioma e a conta da Speechmatics.');

export const servicoSemConexao = () =>
  falha('servico_falhou', 'A conexão com a Speechmatics não abriu. Nada foi enviado.', 'Confira a internet e execute de novo.');

export const servicoFalhou = (http: number | undefined) =>
  falha(
    'servico_falhou',
    `A Speechmatics falhou 3 vezes seguidas (${http ? `HTTP ${http}` : 'sem resposta HTTP'}).`,
    CONTINUAR,
  );

export const passouDoPrazo = () => falha('demorou', 'O trabalho não terminou em 30 minutos.', CONTINUAR);

export const trabalhoRecusado = () =>
  falha('trabalho_recusado', 'A Speechmatics rejeitou o trabalho.', 'Confira o painel da Speechmatics antes de enviar de novo.');

export const trabalhoPerdido = () =>
  falha('trabalho_perdido', 'O trabalho não existe mais na Speechmatics.', `${VER_O_OUTRO_COMPUTADOR} Depois pergunte ao usuário antes de enviar de novo com --enviar.`);
