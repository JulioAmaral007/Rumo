/**
 * Sites públicos (B3, Tesouro) às vezes deixam uma conexão parada e respondem na seguinte: desistir cedo e tentar de
 * novo rende mais que esperar. Quem chama põe um tempo curto em cada tentativa; o erro da última é lançado.
 */
export async function withRetry<T>(run: () => Promise<T>, maxAttempts: number): Promise<T> {
  for (let attempt = 1; attempt < maxAttempts; attempt++) {
    try {
      return await run();
    } catch {
      // A próxima tentativa decide.
    }
  }
  return run();
}
