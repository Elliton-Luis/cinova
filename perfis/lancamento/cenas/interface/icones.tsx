// Ícones próprios da interface, com traço de espessura constante.
type Props = { nome: 'mais' | 'certo' | 'sino' | 'inicio' | 'lista' | 'ajustes' | 'fechar' | 'apagar' | 'seta'; tamanho: number; cor: string; traco?: number };

const DESENHOS: Record<Props['nome'], string> = {
  mais: 'M12 5V19M5 12H19',
  certo: 'M4.5 12.5L10 18L19.5 7',
  sino: 'M6 16.5V11a6 6 0 0 1 12 0v5.5l1.5 1.5h-15L6 16.500M10 21h4',
  inicio: 'M4 11L12 4l8 7v9H4z',
  lista: 'M9 6h11M9 12h11M9 18h11M4 6h.5M4 12h.5M4 18h.5',
  ajustes: 'M4 8h9M19 8h1M4 16h1M11 16h9M16 5v6M8 13v6',
  fechar: 'M6 6l12 12M18 6L6 18',
  apagar: 'M9 5h12v14H9l-7-7zM12 9l6 6M18 9l-6 6',
  seta: 'M9 5l7 7-7 7',
};

export function Icone({ nome, tamanho, cor, traco = 2.2 }: Props) {
  return (
    <svg width={tamanho} height={tamanho} viewBox="0 0 24 24" fill="none" stroke={cor} strokeWidth={traco} strokeLinecap="round" strokeLinejoin="round">
      <path d={DESENHOS[nome]} />
    </svg>
  );
}

export function BarraDeStatus({ largura, altura, cor }: { largura: number; altura: number; cor: string }) {
  return (
    <div style={{ width: largura, height: altura, display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '0 52px', boxSizing: 'border-box' }}>
      <div style={{ fontSize: 36, fontWeight: 700, color: cor }}>9:41</div>
      <svg width={104} height={24} viewBox="0 0 104 24" fill={cor}>
        {[0, 1, 2, 3].map((i) => <rect key={i} x={i * 9} y={16 - i * 4} width={6} height={6 + i * 4} rx={1.5} />)}
        <path d="M44 9q12-11 24 0l-4 4q-8-7-16 0zM51 16q5-4 10 0l-5 5z" />
        <rect x={76} y={4} width={24} height={16} rx={4} fill="none" stroke={cor} strokeWidth={2} />
        <rect x={79} y={7} width={15} height={10} rx={2} />
        <rect x={101} y={9} width={3} height={6} rx={1} />
      </svg>
    </div>
  );
}
