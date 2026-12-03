/**
 * Recibe las confirmaciones de la web y las apunta en esta hoja de cálculo.
 * Se pega en la hoja (Extensiones → Apps Script) y se publica como aplicación web: ver README → Respuestas.
 * No lleva claves ni direcciones: la hoja y el correo son los de quien lo publica.
 * La línea siguiente limita el permiso del programa a esta hoja de cálculo: no puede tocar ningún otro fichero.
 *
 * @OnlyCurrentDoc
 */

// Pon `true` si quieres un correo con cada respuesta
const AVISAR_POR_CORREO = false

const NOMBRE_HOJA = 'Respostes'
/** Topes de seguridad contra envíos masivos o desmesurados. */
const MAX_RESPUESTAS = 500
const MAX_CUERPO = 2500
/** Palabras que hablan de varias personas. */
const DE_GRUPO =
  'fam flia familia families familias family matrimoni matrimonio parella pareja germans hermanos fills hijos nets nietos cosins primos tots todos amics amigos grup grupo'.split(' ')
const CABECERA = ['Data', 'Nom i cognoms', 'Hi serà?', 'Al·lèrgens o intoleràncies']

function doPost(evento) {
  const respuesta = leer(evento)
  if (!respuesta) return contestar(false)
  try {
    if (!apuntar(respuesta)) return contestar(false)
  } catch (error) {
    // Al que envía no se le enseña ningún detalle; queda en el registro de Apps Script
    console.error(error)
    return contestar(false)
  }
  avisar(respuesta)
  return contestar(true)
}

/** Añade la fila; `false` si la hoja ya está en su tope. */
function apuntar(respuesta) {
  // De una en una: dos envíos a la vez no deben pisarse
  const cerrojo = LockService.getScriptLock()
  cerrojo.waitLock(10000)
  try {
    const hoja = hojaDeRespuestas()
    if (hoja.getLastRow() > MAX_RESPUESTAS) return false
    hoja.appendRow([new Date(), comoTexto(respuesta.nom), siONo(respuesta), comoTexto(respuesta.alergens)])
    return true
  } finally {
    cerrojo.releaseLock()
  }
}

/** Abrir la dirección en el navegador sirve para comprobar que está publicada. No enseña ningún dato. */
function doGet() {
  return contestar(true)
}

function contestar(ok) {
  return ContentService.createTextOutput(JSON.stringify({ ok: ok })).setMimeType(ContentService.MimeType.JSON)
}

/** La respuesta ya comprobada, o `null` si no es válida. Los límites son los del formulario. */
function leer(evento) {
  try {
    if (evento.postData.contents.length > MAX_CUERPO) return null
    const datos = JSON.parse(evento.postData.contents)
    const nom = limpiar(typeof datos.nom === 'string' ? datos.nom : '')
    if (nom.length < 2 || nom.length > 80) return null
    if (typeof datos.assistira !== 'boolean') return null
    if (typeof datos.alergens !== 'string' || datos.alergens.length > 300) return null
    if (!esUnaPersona(nom)) return null
    const parella = datos.assistira && datos.parella === true
    return { nom: nom, assistira: datos.assistira, parella: parella, alergens: limpiar(datos.alergens) }
  } catch (error) {
    return null
  }
}

/** En una sola línea, sin caracteres de control y sin espacios sobrantes. */
function limpiar(texto) {
  return texto.replace(/[\u0000-\u001F\u007F\u2028\u2029]+/g, ' ').trim()
}

/**
 * Un texto que empieza como una fórmula lleva un punto delante: así no se ejecuta ni en la hoja ni al exportarla y
 * abrirla en Excel.
 */
function comoTexto(texto) {
  return /^[=+\-@'＝＋－＠]/.test(texto) ? '· ' + texto : texto
}

function siONo(respuesta) {
  if (!respuesta.assistira) return 'No'
  return respuesta.parella ? 'Sí, amb parella' : 'Sí'
}

/** El nombre de una sola persona: la misma regla que `src/formulario/nombre.ts`. */
function esUnaPersona(nom) {
  if (!/^\p{L}[\p{L}\p{M} .'’·-]*$/u.test(nom)) return false
  const palabras = nom.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase().split(/[^a-z]+/)
  return !palabras.some((palabra) => DE_GRUPO.indexOf(palabra) !== -1 || casiFamilia(palabra))
}

/** «familia» con una letra de más, de menos, cambiada o dos cambiadas de sitio. */
function casiFamilia(palabra) {
  const buena = 'familia'
  if (palabra.charAt(0) !== 'f' || Math.abs(palabra.length - buena.length) > 1) return false
  let i = 0
  while (i < buena.length && palabra[i] === buena[i]) i++
  const resto = (a, b) => palabra.slice(a) === buena.slice(b)
  const cambiadas = palabra[i] === buena[i + 1] && palabra[i + 1] === buena[i] && resto(i + 2, i + 2)
  return resto(i + 1, i + 1) || resto(i + 1, i) || resto(i, i + 1) || cambiadas
}

function hojaDeRespuestas() {
  const libro = SpreadsheetApp.getActiveSpreadsheet()
  const existente = libro.getSheetByName(NOMBRE_HOJA)
  if (existente) return existente
  const hoja = libro.insertSheet(NOMBRE_HOJA)
  hoja.appendRow(CABECERA)
  hoja.setFrozenRows(1)
  return hoja
}

/** El aviso es un extra: si falla, la respuesta ya está apuntada. */
function avisar(respuesta) {
  if (!AVISAR_POR_CORREO) return
  try {
    MailApp.sendEmail(
      Session.getEffectiveUser().getEmail(),
      'Nova resposta: ' + respuesta.nom,
      [
        CABECERA[1] + ': ' + respuesta.nom,
        CABECERA[2] + ' ' + siONo(respuesta),
        CABECERA[3] + ': ' + respuesta.alergens,
      ].join('\n'),
    )
  } catch (error) {
    console.error(error)
  }
}
