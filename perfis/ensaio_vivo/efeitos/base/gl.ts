// WebGL2 cru: um programa por passada, textura da pintura e campo de números.
export type Uniformes = Record<string, number | number[] | Float32Array | WebGLTexture>;

const VERTICE_DO_QUADRO = `#version 300 es
out vec2 uv;
void main() {
  vec2 p = vec2((gl_VertexID << 1) & 2, gl_VertexID & 2) * 2.0 - 1.0;
  uv = vec2(p.x * 0.5 + 0.5, 0.5 - p.y * 0.5);
  gl_Position = vec4(p, 0.0, 1.0);
}`;

export const CABECALHO = `#version 300 es
precision highp float;
in vec2 uv;
out vec4 cor;
`;

function compilar(gl: WebGL2RenderingContext, vertice: string, fragmento: string): WebGLProgram {
  const programa = gl.createProgram();
  for (const [tipo, fonte] of [[gl.VERTEX_SHADER, vertice], [gl.FRAGMENT_SHADER, fragmento]] as const) {
    const shader = gl.createShader(tipo)!;
    gl.shaderSource(shader, fonte);
    gl.compileShader(shader);
    if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) throw new Error(`Shader inválido: ${gl.getShaderInfoLog(shader)}`);
    gl.attachShader(programa, shader);
  }
  gl.linkProgram(programa);
  if (!gl.getProgramParameter(programa, gl.LINK_STATUS)) throw new Error(`Shader não ligou: ${gl.getProgramInfoLog(programa)}`);
  return programa;
}

function enviar(gl: WebGL2RenderingContext, programa: WebGLProgram, uniformes: Uniformes): void {
  let unidade = 0;
  for (const [nome, valor] of Object.entries(uniformes)) {
    const lugar = gl.getUniformLocation(programa, nome);
    if (typeof valor === 'number') gl.uniform1f(lugar, valor);
    else if (valor instanceof Float32Array) gl.uniform1fv(lugar, valor);
    else if (Array.isArray(valor)) (valor.length === 2 ? gl.uniform2fv : valor.length === 3 ? gl.uniform3fv : gl.uniform4fv).call(gl, lugar, valor);
    else {
      gl.activeTexture(gl.TEXTURE0 + unidade);
      gl.bindTexture(gl.TEXTURE_2D, valor);
      gl.uniform1i(lugar, unidade++);
    }
  }
}

function novaTextura(gl: WebGL2RenderingContext, preencher: () => void): WebGLTexture {
  const textura = gl.createTexture();
  gl.bindTexture(gl.TEXTURE_2D, textura);
  preencher();
  for (const eixo of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T]) gl.texParameteri(gl.TEXTURE_2D, eixo, gl.CLAMP_TO_EDGE);
  for (const filtro of [gl.TEXTURE_MIN_FILTER, gl.TEXTURE_MAG_FILTER]) gl.texParameteri(gl.TEXTURE_2D, filtro, gl.LINEAR);
  return textura;
}

// Cada contexto ocupa memória de vídeo, e o navegador só aceita alguns de uma vez.
export function liberarTelaGl(canvas: HTMLCanvasElement): void {
  canvas.getContext('webgl2')?.getExtension('WEBGL_lose_context')?.loseContext();
}

export function criarTelaGl(canvas: HTMLCanvasElement) {
  const gl = canvas.getContext('webgl2', { preserveDrawingBuffer: true, premultipliedAlpha: false, antialias: false });
  if (!gl) throw new Error('Sem WebGL2 neste navegador. Defina HS_GL=swangle e repita.');
  gl.viewport(0, 0, canvas.width, canvas.height);
  return {
    textura: (fonte: TexImageSource) => novaTextura(gl, () => gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, fonte)),
    campo: (dados: Float32Array, largura: number, altura: number) =>
      novaTextura(gl, () => gl.texImage2D(gl.TEXTURE_2D, 0, gl.R16F, largura, altura, 0, gl.RED, gl.FLOAT, dados)),
    quadro(fragmento: string) {
      const programa = compilar(gl, VERTICE_DO_QUADRO, CABECALHO + fragmento);
      return (uniformes: Uniformes) => {
        gl.useProgram(programa);
        gl.bindVertexArray(null);
        gl.disable(gl.BLEND);
        enviar(gl, programa, uniformes);
        gl.drawArrays(gl.TRIANGLES, 0, 3);
      };
    },
    /** `tamanhos`: quantos números cada atributo (a0, a1...) ocupa em cada ponto. */
    pontos(vertice: string, fragmento: string, tamanhos: number[]) {
      const programa = compilar(gl, vertice, fragmento);
      const vao = gl.createVertexArray();
      const memoria = gl.createBuffer();
      const passo = tamanhos.reduce((a, b) => a + b, 0);
      gl.bindVertexArray(vao);
      gl.bindBuffer(gl.ARRAY_BUFFER, memoria);
      let inicio = 0;
      tamanhos.forEach((tamanho, i) => {
        const lugar = gl.getAttribLocation(programa, `a${i}`);
        gl.enableVertexAttribArray(lugar);
        gl.vertexAttribPointer(lugar, tamanho, gl.FLOAT, false, passo * 4, inicio * 4);
        inicio += tamanho;
      });
      let quantos = 0;
      return (uniformes: Uniformes, dados?: Float32Array) => {
        gl.useProgram(programa);
        gl.bindVertexArray(vao);
        if (dados) {
          gl.bindBuffer(gl.ARRAY_BUFFER, memoria);
          gl.bufferData(gl.ARRAY_BUFFER, dados, gl.DYNAMIC_DRAW);
          quantos = dados.length / passo;
        }
        gl.enable(gl.BLEND);
        gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);
        enviar(gl, programa, uniformes);
        gl.drawArrays(gl.POINTS, 0, quantos);
      };
    },
  };
}
