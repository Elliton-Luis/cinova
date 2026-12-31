// A auréola se desenha em volta do ponto: anéis de um planetário, com letras e sinais de astro, girando.
import { useCurrentFrame } from 'remotion';
import { useTemaPerfil } from '../../_base/params.ts';

const OURO = '#FFD98A';
const MARCAS = 90;
const INSCRICAO = 'SOL · LUNA · MERCURIUS · VENUS · MARS · IUPITER · SATURNUS · ';
// Cada sinal cabe num quadrado de -5 a 5.
const SINAIS = [
  'M-3.5 0a3.5 3.5 0 1 0 7 0a3.5 3.5 0 1 0-7 0M-.6 0h1.2',
  'M1-4A4 4 0 1 0 1 4A5 5 0 0 1 1-4Z',
  'M-2.4-1a2.4 2.4 0 1 0 4.8 0a2.4 2.4 0 1 0-4.8 0M0 1.4V5M-2 3.4H2M-2.4-5Q0-2 2.4-5',
  'M-2.8-1.6a2.8 2.8 0 1 0 5.6 0a2.8 2.8 0 1 0-5.6 0M0 1.2V5M-2 3.2H2',
  'M-4 1a3 3 0 1 0 6 0a3 3 0 1 0-6 0M1.1-1.1L4-4M1-4H4V-1',
  'M-3.5-3C-.5-6 3-2-3.5 2H4M2-3V5',
  'M-1.5-5V2M-3.5-3H1.5M-1.5-1C2-3.5 4.5 0 1.5 2.5C0 4 1.5 6 3.5 4',
];

type Ponto = { centro: number; raio: number };

const Anel: React.FC<Ponto & { fator: number; fino?: number }> = ({ centro, raio, fator, fino = 0.009 }) => (
  <circle cx={centro} cy={centro} r={raio * fator} fill="none" stroke={OURO} strokeWidth={raio * fino} />
);

const Inscricao: React.FC<Ponto> = ({ centro, raio }) => {
  const tema = useTemaPerfil();
  const r = raio * 1.33;
  return (
    <>
      <path id="volta_da_aureola" d={`M${centro - r} ${centro}a${r} ${r} 0 1 1 ${2 * r} 0a${r} ${r} 0 1 1 ${-2 * r} 0`} fill="none" />
      <text fill={OURO} style={{ fontFamily: tema.fonte_titulo, fontSize: raio * 0.13 }}>
        <textPath href="#volta_da_aureola" textLength={2 * Math.PI * r} lengthAdjust="spacing">{INSCRICAO}</textPath>
      </text>
    </>
  );
};

const Marcas: React.FC<Ponto> = ({ centro, raio }) => (
  <>
    {Array.from({ length: MARCAS }, (_, i) => (
      <line key={i} x1={centro + raio * 1.5} y1={centro} x2={centro + raio * (i % 5 ? 1.54 : 1.59)} y2={centro} stroke={OURO} strokeWidth={raio * 0.008} transform={`rotate(${(360 / MARCAS) * i} ${centro} ${centro})`} />
    ))}
  </>
);

const Astros: React.FC<Ponto> = ({ centro, raio }) => (
  <>
    {SINAIS.map((sinal, i) => (
      <g key={sinal} transform={`rotate(${(360 / SINAIS.length) * i} ${centro} ${centro}) translate(${centro} ${centro - raio * 1.71}) scale(${raio * 0.015})`}>
        <circle r={7.5} fill="rgba(20,13,5,.85)" stroke={OURO} strokeWidth={0.5} />
        <path d={sinal} fill="none" stroke={OURO} strokeWidth={0.8} strokeLinecap="round" />
      </g>
    ))}
  </>
);

export const Aureola: React.FC<{ x: number; y: number; raio: number; desenhado: number }> = ({ x, y, raio, desenhado }) => {
  const quadro = useCurrentFrame();
  if (desenhado <= 0) return null;
  const lado = raio * 4;
  const ponto = { centro: lado / 2, raio };
  const volta = 2 * Math.PI * raio;
  const girar = (graus: number) => `rotate(${graus} ${ponto.centro} ${ponto.centro})`;
  return (
    <svg width={lado} height={lado} style={{ position: 'absolute', left: x - ponto.centro, top: y - ponto.centro, overflow: 'visible', filter: 'drop-shadow(0 0 7px rgba(255,190,80,.95))' }}>
      {[1, 1.1].map((escala, i) => (
        <circle key={escala} cx={ponto.centro} cy={ponto.centro} r={raio * escala} fill="none" stroke={OURO} strokeWidth={raio * (i ? 0.012 : 0.04)}
          strokeDasharray={volta * escala} strokeDashoffset={volta * escala * (1 - desenhado)} transform={girar(-90)} />
      ))}
      <g opacity={desenhado * 0.9} transform={girar(quadro * 0.6)}>
        <Anel {...ponto} fator={1.24} />
        <Inscricao {...ponto} />
        <Anel {...ponto} fator={1.48} />
        <Marcas {...ponto} />
      </g>
      <g opacity={desenhado * 0.85} transform={girar(-quadro * 0.4)}>
        <Anel {...ponto} fator={1.71} fino={0.007} />
        <Astros {...ponto} />
      </g>
      {[24, -24].map((inclinacao) => (
        <ellipse key={inclinacao} cx={ponto.centro} cy={ponto.centro} rx={raio * 1.82} ry={raio * 1.16} fill="none" stroke={OURO} strokeWidth={raio * 0.007} opacity={desenhado * 0.5} transform={girar(inclinacao + quadro * 0.25)} />
      ))}
    </svg>
  );
};
