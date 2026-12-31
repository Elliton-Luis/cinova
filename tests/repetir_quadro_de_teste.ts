// O Chrome às vezes cobre a borda de 1 px de outro jeito na escala 0,25: redesenha os dois quadros antes de falhar.
export type Refazivel<T> = { refazer?: () => Promise<T> };

export async function repetirSeDiferem<T extends Refazivel<T>>(a: T, b: T, diferem: (a: T, b: T) => boolean): Promise<[T, T]> {
  for (let vez = 0; vez < 2 && a.refazer && b.refazer && diferem(a, b); vez++) [a, b] = [await a.refazer(), await b.refazer()];
  return [a, b];
}
