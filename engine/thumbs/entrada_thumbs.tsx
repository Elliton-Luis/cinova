import { Composition, registerRoot } from 'remotion';
import { Thumb, type PropsDaThumb } from '../../perfis/_base/thumbs/Thumb.tsx';
import type { DadosDaThumb } from './tipos.ts';

const VAZIA: DadosDaThumb = {
  estilo: 'risco',
  params: {},
  imagem: '',
  tema_claro: false,
  cores: { claro: '#fff', escuro: '#000', forte: '#fff', carimbo: '#f00' },
  fontes: { forte: 'sans-serif', papel: 'serif' },
};

const Quadro: React.FC<PropsDaThumb> = ({ thumb }) => <Thumb thumb={thumb} />;

registerRoot(() => (
  <Composition id="thumb" component={Quadro} defaultProps={{ thumb: VAZIA }} width={1280} height={720} fps={24} durationInFrames={1} />
));
