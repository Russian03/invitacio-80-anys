import { describe, expect, it } from 'vitest'
import codigo from '../../google/respuestas.gs?raw'
import { esGrupo, soloLetras } from '../../src/formulario/nombre'

const PERSONAS = ['Maria', 'Maria Puig', 'Joan-Pere d’Alòs', "Anna O'Brien", 'Gal·la M. Núñez', 'Emília Camil', 'Camila Fabra', 'Amilia Font']
const NO_PERSONAS = [
  'Maria 2', '2 persones', 'Joan + 1', 'Anna & Pere', 'Anna, Pere', '=1+1',
  'Família Díaz Carreras', 'familia diaz', 'Famila Puig', 'familai Puig', 'faimlia Puig', 'Familla Puig', 'Famlia Puig',
  'Fam. Puig', 'Flia Puig', 'Matrimoni Puig', 'Els germans Font', 'Tots els Puig',
]

/** La misma función del script de la hoja, para que las dos reglas no se separen. */
const enLaHoja = new Function(`${codigo}\nreturn esUnaPersona`)() as (nom: string) => boolean
const enLaWeb = (nom: string) => soloLetras(nom) && !esGrupo(nom)

describe('nombre de una persona', () => {
  it.each(PERSONAS)('acepta %s', (nom) => {
    expect(enLaWeb(nom)).toBe(true)
    expect(enLaHoja(nom)).toBe(true)
  })

  it.each(NO_PERSONAS)('rechaza %s', (nom) => {
    expect(enLaWeb(nom)).toBe(false)
    expect(enLaHoja(nom)).toBe(false)
  })
})
