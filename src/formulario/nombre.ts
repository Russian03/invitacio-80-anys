/** Qué es el nombre de una persona. La misma regla está en `google/respuestas.gs`. */

/** Letras con sus acentos, espacios, apóstrofos, guiones, punto volado y punto. */
const SOLO_LETRAS = /^\p{L}[\p{L}\p{M} .'’·-]*$/u

/** Palabras que hablan de varias personas. */
const DE_GRUPO = new Set(
  'fam flia familia families familias family matrimoni matrimonio parella pareja germans hermanos fills hijos nets nietos cosins primos tots todos amics amigos grup grupo'.split(' '),
)

export function soloLetras(nom: string): boolean {
  return SOLO_LETRAS.test(nom)
}

/** Si `palabra` es «familia» con una letra de más, de menos, cambiada o dos cambiadas de sitio. */
function casiFamilia(palabra: string): boolean {
  const buena = 'familia'
  // Empezando por f: «Amilia» o «Emilia» son nombres
  if (!palabra.startsWith('f') || Math.abs(palabra.length - buena.length) > 1) return false
  let i = 0
  while (i < buena.length && palabra[i] === buena[i]) i++
  const resto = (a: number, b: number) => palabra.slice(a) === buena.slice(b)
  const cambiadas = palabra[i] === buena[i + 1] && palabra[i + 1] === buena[i] && resto(i + 2, i + 2)
  return resto(i + 1, i + 1) || resto(i + 1, i) || resto(i, i + 1) || cambiadas
}

export function esGrupo(nom: string): boolean {
  const palabras = nom.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase().split(/[^a-z]+/)
  return palabras.some((palabra) => DE_GRUPO.has(palabra) || casiFamilia(palabra))
}
