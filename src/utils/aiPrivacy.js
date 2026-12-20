import { redactPersonalData } from './redaction.js'

// Las etiquetas se sustituyen completas para evitar revelar parte de un dato.
const extra = [
  ['id', /\b(?:cuenta|contrato|ine|clabe|tarjeta|folio)(?:\s+(?:n[uú]mero|no\.?))?[ \t:#-]{1,10}\d{2,8}(?:[ -]\d{2,8}){1,5}(?![\w-])/gi, '[IDENTIFICADOR]'],
  ['id', /\b(?:(?:n[uú]mero|no\.?|folio|clave)\s+(?:de\s+)?(?:contrato|cuenta|identificaci[oó]n|ine|cliente|cr[eé]dito|elector)|contrato|cuenta|ine|pasaporte|identificaci[oó]n|nss|ocr|cic|clabe|tarjeta)(?:\s+(?:n[uú]mero|no\.?|n[úu]m\.?|folio))?[ \t:#º°-]{1,12}(?=[a-z0-9./_-]{0,36}\d)[a-z0-9][a-z0-9/_-]{2,60}(?![\w/-])/gi, '[IDENTIFICADOR]'],
  ['address', /\b(?:domicilio(?: fiscal)?|direcci[oó]n|residencia)[ \t]*(?:es |en |[:=])[ \t]*[^\n;[\]]{1,220}(?=[;\n]|$)/gi, '[DOMICILIO]'],
  ['name', /\b(?:nombre(?: completo| del (?:cliente|titular|acreditado))?|titular|cliente|beneficiario|acreditad[oa]|solicitante)[ \t]*[:=][ \t]*[\p{L} .'-]{2,100}(?=[,;\n]|$)/giu, '[NOMBRE]'],
  ['name', /\b(?:[Ee]l |[Ll]a )?(?:[Aa]creditad[oa]|[Ss]r[a]?\.|[Tt]itular|[Cc]liente|[Dd]eudor|[Aa]val|[Ff]irmante|[Yy]o,?) +[A-ZÁÉÍÓÚÑ][\p{L}'-]{1,30}(?: (?:de |del |de la )?[A-ZÁÉÍÓÚÑ][\p{L}'-]{1,30}){1,5}(?!\p{L})/gu, '[NOMBRE]'],
]
const hidden = /[\u200b-\u200f\u202a-\u202e\u2060-\u2069\ufeff]/g
export function protect(text) {
  const result = redactPersonalData(text)
  for (const [key, pattern, marker] of extra) {
    result.text = result.text.replace(pattern, () => {
      result.found[key] = (result.found[key] ?? 0) + 1
      result.total++
      return marker
    })
  }
  return result
}

// Segunda pasada sobre el texto exacto que se intenta enviar. Nunca se reescribe en el servidor.
export function privacyIssue(text) {
  const clean = text.normalize('NFKC').replace(hidden, '')
  if (protect(clean).total) return 'datos personales'
  if (/@|\barroba\b/i.test(clean)) return 'correo electrónico'
  if (/\d(?:[\s()./-]{0,4}\d){9}|(?:\d[ -]?){3,4}[*x]{3,}\d{2,}/i.test(clean)) return 'teléfono o número largo'
  if (/\b(?:[A-ZÑ&][ .-]?){3,6}(?:\d[ .-]?){6}[A-Z0-9]{2,}/i.test(clean)) return 'identificación'
  if (/(?:^|[^\p{L}])\p{Lu}\p{Ll}{2,30} (?:de la |del |de )?\p{Lu}\p{Ll}{2,30}(?=\s+(?:recibir|pagar|firm|deber|debe|solicit|acept)|[,;]|$)/u.test(clean)) return 'posible nombre'
  const rest = clean.replace(/\[(?:CURP|RFC|TELEFONO|CLAVE_ELECTOR|NUMERO_LARGO|IDENTIFICADOR|NOMBRE|DOMICILIO|CORREO)\]/g,'')
  if (/\b(?:curp|rfc|ine|nss|clabe|tel[eé]fono|celular|pasaporte|cuenta|contrato|cliente|identificaci[oó]n|tarjeta|folio)\b[ \t:#.-]{0,10}(?:(?:es|no\.?|n[uú]mero)\s+)?[a-zñ&/-]{0,10}\s*\d{2,}/i.test(rest)) return 'identificador'
  if (/\b(?:calle|avenida|av\.|colonia|fraccionamiento|c[oó]digo postal|domicilio en|direcci[oó]n:)\s+[\p{L}\d]/iu.test(rest)) return 'domicilio'
  if (/\b(?:nombre(?: completo)?|titular|acreditad[oa]|cliente)\s*[:=]\s*\p{L}|(?:^|[,\n;])\s*\p{Lu}\p{Ll}{1,30} +\p{Lu}\p{Ll}{1,30}(?=[,;\n.]|$)/u.test(rest)) return 'nombre'
  if (/\b(?:confidencial|secreto comercial|historia cl[ií]nica|diagn[oó]stico m[eé]dico)\b/i.test(rest)) return 'información sensible o confidencial'
  return ''
}
