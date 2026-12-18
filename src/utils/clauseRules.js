/**
 * Motor local de análisis de cláusulas — ClaroFin (Entrega A).
 *
 * Todo ocurre en el navegador: este módulo no hace peticiones de red, no usa
 * almacenamiento y no registra el texto en consola.
 *
 * Importante: una "señal" es un punto que conviene revisar, NO una conclusión
 * legal. Una comisión, por ejemplo, no es necesariamente abusiva.
 *
 * Seguridad de rendimiento: todas las expresiones regulares son lineales
 * (sin cuantificadores anidados ni alternancias ambiguas), se aplican por
 * segmentos cortos y el texto total está limitado por analysisGate.js.
 */

export const LEVELS = {
  high: { id: 'high', label: 'Atención alta', rank: 3 },
  medium: { id: 'medium', label: 'Atención media', rank: 2 },
  info: { id: 'info', label: 'Informativo', rank: 1 },
}

/** Longitud máxima de un segmento analizado y del fragmento mostrado. */
const MAX_SEGMENT = 450
const MAX_FRAGMENT = 320
const MAX_FRAGMENTS_PER_ALERT = 3

/* ------------------------------------------------------------------ */
/* Glosario de términos                                                */
/* ------------------------------------------------------------------ */
export const GLOSSARY = {
  interes_ordinario: {
    term: 'Interés ordinario',
    definition: 'Lo que cuesta usar el dinero prestado mientras pagas a tiempo. Se calcula sobre lo que aún debes.',
  },
  interes_moratorio: {
    term: 'Interés moratorio',
    definition: 'Cargo adicional que puede aplicarse cuando te atrasas en un pago. Se suma a lo que ya debes.',
  },
  tasa_variable: {
    term: 'Tasa variable',
    definition: 'Tasa que puede cambiar durante el crédito según un indicador o una decisión de la institución. Tu pago podría subir o bajar.',
  },
  saldo_insoluto: {
    term: 'Saldo insoluto',
    definition: 'La parte del préstamo que todavía no has pagado.',
  },
  cat: {
    term: 'CAT (Costo Anual Total)',
    definition: 'Indicador que expresa en porcentaje anual el costo de un crédito: intereses, comisiones y otros cargos. Sirve para comparar ofertas.',
  },
  comision: {
    term: 'Comisión',
    definition: 'Cobro por un servicio o evento (abrir el crédito, administrarlo, pagar tarde). Conviene saber monto, cuándo se cobra y cuántas veces.',
  },
  pena_convencional: {
    term: 'Pena convencional / penalización',
    definition: 'Cantidad que el contrato fija de antemano que pagarías si incumples una obligación o terminas antes de tiempo.',
  },
  vencimiento_anticipado: {
    term: 'Vencimiento anticipado',
    definition: 'Cláusula que permite a la institución exigir toda la deuda de inmediato si ocurre cierta causa (por ejemplo, dejar de pagar).',
  },
  garantia: {
    term: 'Garantía',
    definition: 'Bien o respaldo (casa, auto, depósito) que se compromete para asegurar el pago. Si no pagas, podría ejecutarse.',
  },
  aval: {
    term: 'Aval / obligado solidario',
    definition: 'Persona que se compromete a pagar si tú no lo haces. Un obligado solidario puede ser reclamado directamente por la deuda.',
  },
  beneficio_orden_excusion: {
    term: 'Beneficio de orden y excusión',
    definition: 'Derecho de un aval o fiador a exigir que primero se cobre al deudor principal. Algunos contratos piden renunciar a él.',
  },
  domiciliacion: {
    term: 'Domiciliación',
    definition: 'Autorización para que te cobren automáticamente de tu cuenta o tarjeta. Si no hay saldo, pueden generarse otros cargos.',
  },
  renovacion_automatica: {
    term: 'Renovación automática',
    definition: 'El contrato se extiende solo al terminar su plazo, salvo que avises a tiempo que no quieres continuar.',
  },
  pago_minimo: {
    term: 'Pago mínimo',
    definition: 'Cantidad más baja que debes pagar para no caer en mora. Pagar solo el mínimo suele alargar la deuda y aumentar los intereses.',
  },
  prepago: {
    term: 'Pago anticipado / prepago',
    definition: 'Pagar antes de lo pactado. Conviene confirmar si el contrato cobra algo por hacerlo.',
  },
  rescision: {
    term: 'Rescisión',
    definition: 'Terminación del contrato por incumplimiento de alguna de las partes.',
  },
  modificacion_unilateral: {
    term: 'Modificación unilateral',
    definition: 'Cambio de condiciones decidido por una sola de las partes, sin necesidad de tu acuerdo.',
  },
  anatocismo: {
    term: 'Intereses sobre intereses (capitalización)',
    definition: 'Cuando los intereses no pagados se suman a la deuda y luego generan más intereses.',
  },
  seguro: {
    term: 'Seguro asociado al crédito',
    definition: 'Póliza (de vida, daños, desempleo, etc.) que puede cobrarse junto con el crédito. Conviene saber si es obligatoria y quién es el beneficiario.',
  },
}

/* ------------------------------------------------------------------ */
/* Reglas                                                              */
/* ------------------------------------------------------------------ */
/**
 * Campos de cada regla:
 * - triggers:     expresiones explícitas (activan por sí solas).
 * - weakTriggers: expresiones genéricas; solo activan si además se cumple
 *                 alguna de `needs` en el contexto (evita marcar coincidencias aisladas).
 * - needs:        patrones de apoyo para weakTriggers.
 * - suppressedBy: ids de reglas que, si coinciden en el mismo segmento,
 *                 eliminan los aciertos *débiles* de esta regla (evita duplicados).
 * - escalate:     [{ test, level, reason? }] eleva el nivel si el fragmento lo justifica.
 * - anchors:      patrones extra que solo sirven para delimitar fragmentos
 *                 (no generan alertas por sí solos).
 * - skipIf:       si el segmento coincide con alguno, la regla no se aplica
 *                 (p. ej. pago anticipado exigido por la institución ≠ derecho del cliente).
 * - conditions:   [{ test, label }] condiciones que el propio texto menciona.
 * - conditionsEmpty: mensaje cuando el fragmento no precisa condiciones.
 * Todos los patrones se escriben sin acentos ni mayúsculas: el texto se
 * normaliza antes de comparar.
 */
export const RULES = [
  {
    id: 'ordinary_interest',
    category: 'Intereses',
    title: 'Intereses ordinarios',
    level: 'info',
    triggers: [
      /\bintereses? ordinari[oa]s?\b/,
      /\btasa (de interes )?ordinaria\b/,
      /\btasa de interes (anual|mensual|fija|variable)\b/,
      /\b(?:y|e|asi como) (?:los |las )?ordinari[oa]s?\b/,
      /\bmientras que (?:los |las )?ordinari[oa]s?\b/,
    ],
    weakTriggers: [/\bintereses?\b/, /\btasa (fija|variable|anual|mensual)\b/],
    needs: [/\btasa\b/, /\d\s?%/, /\bpor ciento\b/, /\banual(es)?\b/, /\bmensual(es)?\b/, /\btiie\b/, /\bsaldos? insolutos?\b/, /\bdevenga/, /\bcalcul/],
    suppressedBy: ['moratory_interest', 'penalty'],
    anchors: [/\bordinari[oa]s?\b/],
    escalate: [{ test: /\btasa variable\b|\btiie\b|\bcetes\b|\bindice (de referencia|nacional)\b|\bse podra (modificar|ajustar|variar)\b/, level: 'medium' }],
    why: 'El texto menciona intereses o una tasa: es el precio de usar el dinero prestado.',
    meaning: 'Los intereses determinan buena parte de lo que terminarás pagando. Si la tasa es variable, tu pago podría cambiar durante el crédito.',
    ask: [
      '¿Cuál es la tasa de interés, es anual o mensual, y es fija o variable?',
      '¿Sobre qué cantidad se calculan los intereses (saldo insoluto o monto original)?',
      '¿Cuál es el CAT de esta oferta?',
    ],
    terms: ['interes_ordinario', 'saldo_insoluto', 'tasa_variable'],
  },
  {
    id: 'moratory_interest',
    category: 'Intereses',
    title: 'Intereses moratorios',
    level: 'medium',
    triggers: [
      /\bintereses? moratori[oa]s?\b/,
      /\btasa moratori[oa]\b/,
      /\bmoratori[oa]s?\b/,
      /\bpor mora\b/,
      /\ben caso de mora\b/,
      /\bmora en el pago\b/,
    ],
    weakTriggers: [],
    needs: [],
    suppressedBy: [],
    escalate: [
      {
        test: /\bintereses? sobre intereses\b|\bcapitaliz|\banatocism|\bpor cada dia\b|\bdiariamente\b|\bsobre el saldo total\b|\bademas de (los )?intereses ordinarios\b|\badicional(es)? a (los )?intereses\b/,
        level: 'high',
      },
    ],
    why: 'Se menciona un cargo por atraso o mora en los pagos.',
    meaning: 'Si te atrasas, la deuda podría crecer más rápido. Conviene entender sobre qué base se calcula y si se suma a otros cargos por el mismo atraso.',
    ask: [
      '¿Cómo se calcula el interés moratorio (tasa, periodo y sobre qué cantidad)?',
      '¿Se cobra junto con otras penalizaciones o comisiones por el mismo atraso?',
      '¿Desde qué día de atraso empieza a aplicarse?',
    ],
    terms: ['interes_moratorio', 'anatocismo'],
  },
  {
    id: 'opening_fee',
    category: 'Comisiones y costos',
    title: 'Comisión por apertura o disposición',
    level: 'medium',
    triggers: [
      /\bcomision(es)? (por |de )?(apertura|disposicion|originacion|otorgamiento)\b/,
      /\b(cargo|cobro|gastos?) (por |de )?(apertura|originacion)\b/,
    ],
    weakTriggers: [],
    needs: [],
    suppressedBy: [],
    escalate: [{ test: /\bno (es )?reembolsable\b|\bno se devuelve\b|\bsin derecho a (devolucion|reembolso)\b/, level: 'high' }],
    why: 'Se menciona un cobro al inicio del crédito.',
    meaning: 'Un cobro de apertura se paga una sola vez, pero puede restarse del dinero que recibes o sumarse a la deuda. Eso cambia el costo real del préstamo.',
    ask: [
      '¿Cuánto es la comisión por apertura, en pesos y como porcentaje?',
      '¿Se descuenta del monto que recibo o se suma a lo que debo?',
      '¿Está incluida en el CAT?',
    ],
    terms: ['comision', 'cat'],
  },
  {
    id: 'admin_fee',
    category: 'Comisiones y costos',
    title: 'Comisión administrativa o de manejo',
    level: 'medium',
    triggers: [
      /\bcomision(es)? (por |de )?(administracion|manejo|gestion|mantenimiento|anualidad)\b/,
      /\bgastos? administrativos?\b/,
      /\bcuota (de |por )?(administracion|manejo|mantenimiento)\b/,
      /\banualidad\b/,
      /\bmembresia\b/,
    ],
    weakTriggers: [],
    needs: [],
    suppressedBy: [],
    escalate: [],
    why: 'Se menciona un cobro por administrar o mantener el producto.',
    meaning: 'Estos cobros pueden repetirse cada mes o cada año, así que su efecto total depende de la frecuencia y del plazo.',
    ask: [
      '¿Cada cuánto se cobra y de cuánto es?',
      '¿Puedo evitarla cumpliendo alguna condición?',
      '¿Está incluida en el CAT?',
    ],
    terms: ['comision', 'cat'],
  },
  {
    id: 'generic_fee',
    category: 'Comisiones y costos',
    title: 'Comisiones o cargos mencionados',
    level: 'info',
    triggers: [],
    weakTriggers: [/\bcomision(es)?\b/, /\bcargos? por servicio\b/],
    needs: [/\d/, /%/, /\$/, /\bcobr/, /\bpagar\b/, /\bmonto\b/, /\bporcentaje\b/, /\bse aplicar/, /\bse genera/],
    suppressedBy: ['opening_fee', 'admin_fee', 'late_fee', 'penalty'],
    escalate: [],
    why: 'El texto habla de una comisión sin precisar de qué tipo es en este fragmento.',
    meaning: 'Una comisión no es necesariamente abusiva, pero conviene conocer su monto, cuándo se cobra, con qué frecuencia y si está incluida en el CAT.',
    ask: [
      '¿Qué servicio o evento genera esta comisión?',
      '¿Cuál es su monto y cada cuánto se cobra?',
      '¿Está claramente indicada en el contrato y en el CAT?',
    ],
    terms: ['comision', 'cat'],
  },
  {
    id: 'penalty',
    category: 'Penalizaciones',
    title: 'Penalizaciones o pena convencional',
    level: 'medium',
    triggers: [/\bpena convencional\b/, /\bclausula penal\b/, /\bpenalizacion(es)?\b/, /\bpenaliza(r|ra|rse|n)?\b/, /\bmultas?\b/],
    weakTriggers: [],
    needs: [],
    suppressedBy: [],
    escalate: [
      { test: /\bademas de (los )?intereses\b|\badicional(es)? a (los )?intereses\b|\bacumulativ[oa]s?\b|\bsin (limite|tope)\b/, level: 'high' },
    ],
    why: 'Se menciona una penalización o multa.',
    meaning: 'Una penalización fija de antemano lo que pagarías en ciertos casos. Es importante saber en cuáles, de cuánto es y si se suma a otros cargos.',
    ask: [
      '¿En qué situaciones exactas se aplica la penalización?',
      '¿De cuánto es y se cobra una vez o de forma repetida?',
      '¿Se suma a intereses moratorios u otras comisiones?',
    ],
    terms: ['pena_convencional'],
  },
  {
    id: 'late_fee',
    category: 'Penalizaciones',
    title: 'Cargos por pago tardío',
    level: 'medium',
    triggers: [
      /\b(cargo|comision|cobro|penalizacion) (por )?pagos? (tardios?|extemporaneos?|atrasados?)\b/,
      /\bpagos? extemporaneos?\b/,
    ],
    weakTriggers: [/\bpagos? tardios?\b/, /\bretraso en (el )?pago\b/, /\bpagos? atrasados?\b/, /\bmensualidad(es)? vencidas?\b/],
    needs: [/\bcargo\b/, /\bcomision\b/, /\bcobr/, /\bmulta\b/, /\d/, /\$/, /%/],
    suppressedBy: ['moratory_interest', 'penalty'],
    escalate: [],
    why: 'El texto habla de consecuencias o cargos por pagar fuera de tiempo.',
    meaning: 'Un solo atraso podría generar costos extra. Conviene saber si hay un plazo de gracia y qué se cobra exactamente.',
    ask: [
      '¿Hay días de tolerancia antes de cobrar el cargo?',
      '¿Cuánto cuesta un pago tardío y se cobra cada vez que ocurre?',
      '¿Un atraso afecta mi historial crediticio?',
    ],
    terms: ['interes_moratorio', 'comision'],
  },
  {
    id: 'early_maturity',
    category: 'Incumplimiento y vencimiento',
    title: 'Vencimiento anticipado',
    level: 'medium',
    triggers: [
      /\bvencimiento anticipado\b/,
      /\bplazos? anticipad[oa]s?\b/,
      /\bdar(a|an)? por vencid[oa]s?\b/,
      /\bdeclarar (anticipadamente )?vencid[oa]s?\b/,
      /\bexigir (de inmediato )?el pago (total|inmediato|de la totalidad)\b/,
      // La institución exige toda la deuda (no confundir con el derecho del cliente a pagar antes)
      /\bexig\w*\b.{0,50}\b(totalidad|saldo total|adeudo total|total (del|de la) (credito|deuda|adeudo|saldo))\b/,
      /\b(requerir|reclamar|demandar)\b.{0,50}\b(pago|liquidacion)\b.{0,30}\b(total|totalidad|inmediat\w+)\b/,
      /\bse hara exigible\b/,
      /\bexigible de inmediato\b/,
      /\bpago inmediato del saldo\b/,
    ],
    weakTriggers: [],
    needs: [],
    suppressedBy: [],
    escalate: [
      {
        test: /\bcualquier (incumplimiento|causa|obligacion)\b/,
        level: 'high',
        reason: 'el texto no distingue la gravedad del incumplimiento: aplica ante «cualquier» incumplimiento o causa.',
      },
      {
        test: /\bsin (necesidad de )?(previo )?(aviso|requerimiento|notificacion|declaracion)\b/,
        level: 'high',
        reason: 'el texto indica que podría activarse sin aviso previo.',
      },
      {
        test: /\ba su (libre )?(arbitrio|discrecion)\b/,
        level: 'high',
        reason: 'el texto deja la decisión a criterio de la institución.',
      },
    ],
    conditions: [
      { test: /\bcualquier (incumplimiento|causa|obligacion)\b/, label: 'Cualquier incumplimiento o causa, sin distinguir su gravedad.' },
      { test: /\b(falta|atraso|retraso|omision) (de|en el|en los|en) ?(pago|pagos)\b|\bdejar de pagar\b|\bno pagar\b|\bimpago\b/, label: 'Falta o atraso en el pago.' },
      { test: /\b(dos|tres|cuatro|\d+) (pagos|mensualidades|amortizaciones|exhibiciones)( consecutiv\w+| vencid\w+)?\b/, label: 'Un número de pagos incumplidos que el texto menciona (revisa cuántos).' },
      { test: /\binsolvencia\b|\bconcurso mercantil\b|\bquiebra\b|\bbancarrota\b/, label: 'Insolvencia, quiebra o concurso mercantil.' },
      { test: /\b(datos|informacion|declaraciones) (falsos?|falsas?|inexactos?|inexactas?)\b|\bfalsedad\b/, label: 'Información o declaraciones falsas o inexactas.' },
      { test: /\b(perdida|deterioro|disminucion) (de|del|de la) (la )?(garantia|bien)\b/, label: 'Pérdida o deterioro de la garantía.' },
      { test: /\bsin (necesidad de )?(previo )?(aviso|requerimiento|notificacion|declaracion)\b/, label: 'Puede activarse sin aviso previo.' },
      { test: /\bprevio aviso\b|\bprevia notificacion\b|\bplazo (para|de) (subsanar|regularizar|corregir)\b|\bdias (naturales|habiles) (siguientes|despues)\b/, label: 'El texto menciona un aviso o plazo previo para corregir (revisa sus detalles).' },
    ],
    conditionsEmpty: 'El fragmento no precisa en qué casos se activa. Pregunta cuáles son las causas exactas antes de firmar.',
    why: 'El texto describe que la institución podría exigir la liquidación total de la deuda de forma anticipada ante ciertas condiciones, normalmente un incumplimiento.',
    meaning:
      'Si ocurriera alguna de las condiciones descritas, podrían pedirte pagar todo el saldo de una sola vez en lugar de seguir con tus pagos pactados. Es una cláusula común en créditos; lo importante es qué condiciones la activan y si te avisan y te dan oportunidad de corregir. No es lo mismo que tu derecho a pagar antes de tiempo, que es una decisión tuya. El nivel de atención indica qué tan amplias parecen las condiciones en el texto, no si la cláusula es legal o abusiva.',
    ask: [
      '¿Cuáles son exactamente las causas que permiten exigir el pago total de la deuda?',
      '¿Cualquier incumplimiento la activa o solo uno grave o repetido (por ejemplo, varios pagos seguidos)?',
      '¿Me avisan por escrito antes y tengo un plazo para ponerme al corriente?',
      '¿Qué se me cobraría adicionalmente si exigen la deuda completa (intereses, penalizaciones, gastos de cobranza)?',
    ],
    terms: ['vencimiento_anticipado', 'saldo_insoluto', 'interes_moratorio'],
  },
  {
    id: 'guarantee',
    category: 'Garantías y terceros',
    title: 'Garantías del crédito',
    level: 'medium',
    triggers: [
      /\bgarantia(s)? (prendaria|hipotecaria|real|liquida|colateral)\b/,
      /\bhipotec/,
      /\bprenda\b/,
      /\bcolateral\b/,
      /\breserva de dominio\b/,
      /\bbienes? (dados? |otorgados? )?en garantia\b/,
      /\bdeposito en garantia\b/,
    ],
    weakTriggers: [/\bgarantia(s)?\b/, /\bgarantizar\b/],
    needs: [/\bprendari/, /\bhipotec/, /\binmueble\b/, /\bvehiculo\b/, /\bauto(movil)?\b/, /\bdeposit/, /\botorg/, /\bconstitu/, /\brespald/, /\bcumplimiento\b/, /\bpagare\b/, /\bcredito\b/],
    suppressedBy: [],
    escalate: [{ test: /\bembarg|\badjudic|\bremate\b|\bejecut(ar|ion|ara)\b.{0,30}\bgarantia\b|\bquedar(se|a)? con\b/, level: 'high' }],
    why: 'El texto menciona un bien o respaldo que asegura el pago del crédito.',
    meaning: 'Si dejas de pagar, el bien o depósito comprometido podría usarse para cubrir la deuda. Conviene entender qué se compromete y bajo qué condiciones.',
    ask: [
      '¿Qué bien o cantidad queda en garantía y cuál es su valor?',
      '¿Qué pasa con la garantía si me atraso o si termino de pagar?',
      '¿Cómo y cuándo se libera la garantía al liquidar?',
    ],
    terms: ['garantia'],
  },
  {
    id: 'third_party',
    category: 'Garantías y terceros',
    title: 'Obligaciones de terceros (aval, fiador, obligado solidario)',
    level: 'medium',
    triggers: [
      /\baval(es|ista|istas)?\b/,
      /\bfiador(es|a|as)?\b/,
      /\bfianza\b/,
      /\bobligad[oa]s? solidari[oa]s?\b/,
      /\bdeudor(es)? solidari[oa]s?\b/,
      /\bcoacreditad[oa]s?\b/,
      /\bcodeudor(es|a|as)?\b/,
      /\bresponsable solidari[oa]\b/,
    ],
    weakTriggers: [],
    needs: [],
    suppressedBy: [],
    escalate: [
      {
        test: /\brenunci\w* (expresamente )?al? beneficio\b|\bbeneficios? de orden\b|\bexcusion\b|\bhasta por la totalidad\b|\btotalidad de la deuda\b|\bbienes presentes y futuros\b|\bsin limite\b/,
        level: 'high',
      },
    ],
    why: 'Se menciona a otra persona que podría quedar obligada a pagar la deuda.',
    meaning: 'Un aval u obligado solidario puede ser reclamado por el total si el deudor principal no paga. Es una responsabilidad seria para esa persona.',
    ask: [
      '¿Hasta qué cantidad responde la otra persona y por cuánto tiempo?',
      '¿Puede reclamársele sin que antes me reclamen a mí?',
      '¿Se renuncian derechos como el beneficio de orden y excusión?',
    ],
    terms: ['aval', 'beneficio_orden_excusion'],
  },
  {
    id: 'mandatory_insurance',
    category: 'Comisiones y costos',
    title: 'Seguros asociados al crédito',
    level: 'info',
    triggers: [/\bseguros? obligatori[oa]s?\b/, /\bcontratar (un |el |los )?seguros?\b/],
    weakTriggers: [/\bseguros? de (vida|danos|desempleo|proteccion|credito|saldo deudor)\b/, /\bpoliza\b/, /\bprima (del )?seguro\b/, /\bseguro\b/],
    needs: [/\bobligatori/, /\brequisito\b/, /\bcondicion\b/, /\bdebera\b/, /\btendra que\b/, /\bcontrat/, /\bcargo\b/, /\bprima\b/, /\bincluid/, /\bfinancia/, /\bacreditado\b/, /\bcredito\b/],
    suppressedBy: [],
    escalate: [{ test: /\bobligatori|\brequisito\b|\bcondicion (para|del|de) (el )?(otorgamiento|credito|contrato)\b|\bdebera contratar\b|\btendra que contratar\b|\bcargo\b|\bprima\b|\bfinancia/, level: 'medium' }],
    why: 'El texto habla de un seguro relacionado con el crédito.',
    meaning: 'Un seguro puede aumentar el costo mensual o el monto financiado. Conviene saber si es obligatorio, quién lo cobra y si puedes elegir otra aseguradora.',
    ask: [
      '¿El seguro es obligatorio o puedo rechazarlo?',
      '¿Cuánto cuesta y se suma a mis pagos o al monto del préstamo?',
      '¿Quién es el beneficiario y puedo contratarlo con otra aseguradora?',
    ],
    terms: ['seguro', 'cat'],
  },
  {
    id: 'auto_renewal',
    category: 'Condiciones del contrato',
    title: 'Renovación automática',
    level: 'medium',
    triggers: [
      /\brenovacion (automatica|tacita)\b/,
      /\bse renovara (automatica|tacita)mente\b/,
      /\brenovara (automatica|tacita)mente\b/,
      /\bprorroga automatica\b/,
      /\bse prorrogara (automatica|tacita)mente\b/,
      /\brenovara por (periodos|plazos)\b/,
    ],
    weakTriggers: [],
    needs: [],
    suppressedBy: [],
    escalate: [{ test: /\bsin (previo )?(aviso|notificacion|consentimiento)\b/, level: 'high' }],
    why: 'Se describe que el contrato o servicio podría continuar por sí solo.',
    meaning: 'Si no avisas a tiempo que no quieres continuar, podrías seguir obligado y con cobros por otro periodo.',
    ask: [
      '¿Con cuántos días de anticipación debo avisar para no renovar?',
      '¿Cómo debo avisar (por escrito, app, sucursal)?',
      '¿Qué se cobra si no aviso a tiempo?',
    ],
    terms: ['renovacion_automatica'],
  },
  {
    id: 'unilateral_change',
    category: 'Condiciones del contrato',
    title: 'Modificaciones al contrato',
    level: 'medium',
    triggers: [
      /\bunilateral(es|mente)?\b/,
      /\bse reserva el derecho de (modificar|cambiar|ajustar|actualizar|variar)\b/,
      /\bpodra (modificar|cambiar|ajustar|actualizar|variar)\b/,
      /\bmodificar\b.{0,60}\b(sin (previo )?(aviso|consentimiento|notificacion)|en cualquier momento)\b/,
    ],
    weakTriggers: [],
    needs: [],
    suppressedBy: [],
    escalate: [{ test: /\bsin (previo )?(aviso|consentimiento|notificacion)\b|\bunilateral|\ba su (libre )?(arbitrio|discrecion)\b|\ben cualquier momento\b/, level: 'high' }],
    why: 'Se menciona que una de las partes podría cambiar condiciones del contrato.',
    meaning: 'Si pueden cambiar tasas, comisiones u otras condiciones sin tu acuerdo, el costo del crédito podría variar después de firmar.',
    ask: [
      '¿Qué condiciones pueden cambiar (tasa, comisiones, fechas)?',
      '¿Con cuánta anticipación y por qué medio me avisan?',
      '¿Puedo terminar el contrato sin costo si no acepto el cambio?',
    ],
    terms: ['modificacion_unilateral'],
  },
  {
    id: 'direct_debit',
    category: 'Condiciones del contrato',
    title: 'Domiciliación o cargos automáticos',
    level: 'info',
    triggers: [
      /\bdomicili/,
      /\bcargos? (automatic|recurrent)[oa]s?\b/,
      /\bdebito automatico\b/,
      /\bdescuentos? (automatic[oa]s?|via nomina|por nomina)\b/,
      /\bautoriz\w* (el |al )?cargo\b/,
      /\bcargar(se)? (a|en) (mi|la|su) (cuenta|tarjeta)\b/,
    ],
    weakTriggers: [],
    needs: [],
    suppressedBy: [],
    escalate: [{ test: /\birrevocable\b|\bcualquier cuenta\b|\btodas? (mis|sus|las) cuentas\b|\bsin limite\b|\bcualquier cantidad\b/, level: 'medium' }],
    why: 'Se menciona que los pagos podrían cobrarse automáticamente de tu cuenta o tarjeta.',
    meaning: 'Es cómodo, pero si no hay saldo suficiente podrían generarse cargos de tu banco o del acreedor. Conviene saber cómo cancelarlo.',
    ask: [
      '¿Qué cuenta o tarjeta se cargará y por cuánto?',
      '¿Puedo cancelar la domiciliación cuando quiera?',
      '¿Qué pasa si no hay saldo el día del cargo?',
    ],
    terms: ['domiciliacion'],
  },
  {
    id: 'cat',
    category: 'Costo total',
    title: 'Costo Anual Total (CAT)',
    level: 'info',
    triggers: [/\bcat\b/, /\bcosto anual total\b/],
    weakTriggers: [],
    needs: [],
    suppressedBy: [],
    escalate: [{ test: /\bno (incluye|considera|contempla)\b|\bsin (incluir|considerar)\b|\bexcluye\b/, level: 'medium' }],
    why: 'El texto menciona el CAT, el indicador que resume el costo anual de un crédito.',
    meaning: 'El CAT sirve para comparar ofertas. Si el texto indica qué cargos incluye o excluye, vale la pena entenderlo para comparar de forma justa.',
    ask: [
      '¿Cuál es el CAT y qué cargos incluye?',
      '¿Es un CAT promedio, informativo o el de mi caso concreto?',
      '¿Cómo se compara con el CAT de otras ofertas?',
    ],
    terms: ['cat'],
  },
  {
    id: 'extra_costs',
    category: 'Comisiones y costos',
    title: 'Costos o cargos adicionales',
    level: 'medium',
    triggers: [
      /\bgastos? (adicionales|extra|de cobranza|de ejecucion|de escrituracion|notariales|de investigacion|de avaluo)\b/,
      /\bcostos? (adicionales|accesorios|extra)\b/,
      /\bcargos? adicionales?\b/,
      /\bgastos y costas\b/,
      /\bcostas judiciales\b/,
      /\bgastos de cobranza\b/,
    ],
    weakTriggers: [],
    needs: [],
    suppressedBy: [],
    escalate: [],
    why: 'Se mencionan gastos que podrían sumarse además del pago normal del crédito.',
    meaning: 'Estos costos pueden no estar en tu pago mensual y aparecer después. Conviene saber cuáles son, cuándo se cobran y quién los fija.',
    ask: [
      '¿Qué gastos adicionales existen y cuánto cuestan?',
      '¿Cuáles son obligatorios y cuáles dependen de que algo ocurra?',
      '¿Aparecen todos en el CAT o en el estado de cuenta?',
    ],
    terms: ['comision', 'cat'],
  },
  {
    id: 'minimum_payment',
    category: 'Costo total',
    title: 'Pago mínimo',
    level: 'info',
    triggers: [/\bpagos? minimos?\b/, /\bsaldo revolvente\b/, /\bpago para no generar intereses\b/],
    weakTriggers: [],
    needs: [],
    suppressedBy: [],
    escalate: [{ test: /\bsolo (cubre|cubrir|se aplica)\b|\bunicamente (a )?(los )?intereses\b|\bno (reduce|disminuye|abona)\b/, level: 'medium' }],
    why: 'Se menciona un pago mínimo.',
    meaning: 'Pagar solo el mínimo suele alargar mucho la deuda y aumentar los intereses totales.',
    ask: [
      '¿Cuánto del pago mínimo va a intereses y cuánto a capital?',
      '¿En cuánto tiempo terminaría de pagar si solo cubro el mínimo?',
      '¿Cuál es el pago para no generar intereses?',
    ],
    terms: ['pago_minimo', 'interes_ordinario'],
  },
  {
    id: 'cancellation',
    category: 'Condiciones del contrato',
    title: 'Cancelación o pago anticipado',
    level: 'info',
    triggers: [
      /\bcancelacion (anticipada|del (contrato|credito|servicio))\b/,
      /\bcancelar (el|este|su) (contrato|credito|servicio)\b/,
      /\bterminacion anticipada\b/,
      /\bpagos? anticipad[oa]s?\b/,
      /\bprepagos?\b/,
      /\bliquidar anticipadamente\b/,
    ],
    weakTriggers: [],
    needs: [],
    suppressedBy: [],
    // Si la institución es quien exige toda la deuda, es vencimiento anticipado, no un derecho del cliente.
    skipIf: [
      /\bexig\w*\s+(de inmediato\s+)?(el\s+)?(pago|liquidacion|cumplimiento)\b/,
      /\bexig\w*\b.{0,50}\b(totalidad|saldo total|adeudo total)\b/,
      /\b(requerir|reclamar|demandar)\b.{0,50}\b(pago|liquidacion)\b/,
      /\bvencimiento anticipado\b/,
      /\b(dar|dara|declarar|declarara)\b.{0,20}\bvencid/,
      /\bexigible\b/,
    ],
    escalate: [{ test: /\bcomision\b|\bpenaliz|\bcargo\b|\bcosto\b|\bpena\b/, level: 'medium' }],
    why: 'El texto menciona cómo terminar el contrato o liquidar antes de tiempo por decisión del cliente.',
    meaning: 'Saber cómo salir del contrato y si cuesta algo es importante, sobre todo si más adelante quieres liquidar antes.',
    ask: [
      '¿Puedo pagar antes de tiempo y cobran algo por hacerlo?',
      '¿Cómo cancelo y en cuánto tiempo queda sin efecto?',
      '¿Recibo una constancia de que no debo nada?',
    ],
    terms: ['prepago'],
  },
  {
    id: 'default_clause',
    category: 'Incumplimiento y vencimiento',
    title: 'Cláusulas de incumplimiento',
    level: 'info',
    triggers: [/\bcausas? de (rescision|incumplimiento)\b/, /\brescision\b/, /\brescindir\b/],
    weakTriggers: [/\bincumplimiento\b/, /\bfalta de pago\b/, /\bdejar de pagar\b/, /\bimpago\b/, /\bno pagar\b/],
    needs: [/\brescind/, /\bvencid/, /\bexigible/, /\bembarg/, /\bcobranza\b/, /\bburo\b/, /\bejecut/, /\bpena\b/, /\bpenaliz/, /\bcargo\b/, /\bgarantia\b/, /\bdemanda\b/, /\bintereses?\b/],
    suppressedBy: ['early_maturity', 'moratory_interest'],
    escalate: [
      { test: /\bembarg|\bremate\b|\bejecucion de (la |las )?garantias?\b|\badjudic/, level: 'high' },
      { test: /\brescind|\bvencid|\bexigible|\bcobranza\b|\bburo\b|\bpena\b|\bpenaliz|\bcargo\b/, level: 'medium' },
    ],
    why: 'El texto describe qué ocurre si no se cumple una obligación.',
    meaning: 'Estas cláusulas definen las consecuencias de un atraso o incumplimiento. Es importante conocerlas antes de firmar, no después.',
    ask: [
      '¿Qué se considera incumplimiento: un atraso, varios o cualquier falta?',
      '¿Hay aviso previo y un plazo para corregirlo?',
      '¿Qué consecuencias concretas se aplican (cargos, cobranza, reporte, garantías)?',
    ],
    terms: ['rescision', 'vencimiento_anticipado'],
  },
]

/* ------------------------------------------------------------------ */
/* Utilidades internas                                                 */
/* ------------------------------------------------------------------ */

/**
 * Normaliza carácter por carácter (minúsculas y sin acentos) conservando la
 * longitud original, para que los índices de coincidencia sirvan sobre el texto original.
 */
export function normalizeForMatching(text) {
  let out = ''
  for (let i = 0; i < text.length; i += 1) {
    const ch = text[i]
    const folded = ch.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase()
    out += folded.length > 0 ? folded[0] : ' '
  }
  return out
}

/** Divide el texto en segmentos (oraciones o bloques cortos) con búsqueda lineal. */
function segmentText(text) {
  const segments = []
  let start = 0
  const push = (end) => {
    if (end > start && text.slice(start, end).trim().length > 0) segments.push({ start, end })
    start = end
  }
  for (let i = 0; i < text.length; i += 1) {
    const ch = text[i]
    const next = text[i + 1]
    const isBreak =
      ch === '\n' ||
      ch === ';' ||
      (ch === '.' && (next === undefined || /\s/.test(next)))
    if (isBreak) {
      push(i + 1)
    } else if (i - start >= MAX_SEGMENT && /\s/.test(ch)) {
      push(i + 1)
    }
  }
  push(text.length)
  return segments
}

function cleanFragment(raw) {
  const compact = trimEdges(raw.replace(/\s+/g, ' ').trim())
  if (compact.length <= MAX_FRAGMENT) return compact
  return `${compact.slice(0, MAX_FRAGMENT).trimEnd()}…`
}

function firstMatch(patterns, haystack) {
  for (const pattern of patterns) {
    const match = pattern.exec(haystack)
    if (match) return match
  }
  return null
}

function anyMatch(patterns, haystack) {
  return patterns.some((pattern) => pattern.test(haystack))
}

const PERCENT_RE = /\d+(?:[.,]\d+)?\s?%/g
const MONEY_RE = /\$\s?\d[\d,]*(?:\.\d+)?/g

function extractFigures(raw) {
  const found = []
  for (const re of [PERCENT_RE, MONEY_RE]) {
    const matches = raw.match(re)
    if (matches) for (const m of matches) if (!found.includes(m.trim())) found.push(m.trim())
  }
  return found.slice(0, 6)
}

/* ------------------------------------------------------------------ */
/* Delimitación precisa de fragmentos                                  */
/* ------------------------------------------------------------------ */

/** Separadores donde suele cambiar el tema dentro de una oración. */
const SEPARATOR_RE = /\s(?:y|e|asi como|mientras que|en tanto que|ademas|pero|por su parte|sin embargo)\s|[,;:.]/g

/** Patrones globales (se reinician antes de cada uso) de disparadores y anclas por regla. */
const ANCHOR_REGEXES = new Map(
  RULES.map((rule) => [rule.id, [...rule.triggers, ...(rule.anchors ?? [])].map((p) => new RegExp(p.source, 'g'))]),
)

function collectAnchors(norm, excludeRuleId) {
  const anchors = []
  for (const [ruleId, regexes] of ANCHOR_REGEXES) {
    if (ruleId === excludeRuleId) continue
    for (const re of regexes) {
      re.lastIndex = 0
      let m = re.exec(norm)
      let guard = 0
      while (m !== null && guard < 20) {
        if (m[0].length === 0) {
          re.lastIndex += 1
        } else {
          anchors.push({ start: m.index, end: m.index + m[0].length })
        }
        guard += 1
        m = re.exec(norm)
      }
    }
  }
  return anchors
}

/** Último separador dentro de [from, to): el más cercano al tema siguiente. */
function lastSeparator(norm, from, to) {
  SEPARATOR_RE.lastIndex = 0
  const slice = norm.slice(from, to)
  let last = null
  let m = SEPARATOR_RE.exec(slice)
  while (m !== null) {
    last = { start: from + m.index, end: from + m.index + m[0].length }
    m = SEPARATOR_RE.exec(slice)
  }
  return last
}

/** Si el hueco entre dos anclas es solo un conector corto (sin cifras), comparten frase. */
function isSharedGap(gap) {
  return !/[\d%]/.test(gap) && gap.trim().length < 25
}

/**
 * Recorta el contexto al tramo que habla de esta regla, cortando donde
 * comienza otro tema (otra regla). Devuelve índices dentro del contexto.
 */
function narrowSpan(norm, matchStart, matchEnd, anchors) {
  let left = 0
  let right = norm.length

  let before = null
  let after = null
  for (const a of anchors) {
    if (a.end <= matchStart && (before === null || a.end > before.end)) before = a
    if (a.start >= matchEnd && (after === null || a.start < after.start)) after = a
  }

  if (before && !isSharedGap(norm.slice(before.end, matchStart))) {
    const sep = lastSeparator(norm, before.end, matchStart)
    left = sep ? sep.end : matchStart
  }
  if (after && !isSharedGap(norm.slice(matchEnd, after.start))) {
    const sep = lastSeparator(norm, matchEnd, after.start)
    right = sep ? sep.start : after.start
  }
  return { left, right }
}

const EDGE_CHARS = ' ,;:.-–—'
function trimEdges(text) {
  let start = 0
  let end = text.length
  while (start < end && EDGE_CHARS.includes(text[start])) start += 1
  while (end > start && ' ,;:'.includes(text[end - 1])) end -= 1
  return text.slice(start, end)
}

/* ------------------------------------------------------------------ */
/* Análisis principal                                                  */
/* ------------------------------------------------------------------ */

/**
 * Analiza un texto y devuelve señales, resumen y glosario.
 * No aplica validación de consentimiento ni de longitud: eso se hace en analysisGate.js.
 *
 * @param {string} text
 * @returns {{
 *   status: 'empty' | 'ok',
 *   stats: { characters: number, segments: number },
 *   alerts: Array,
 *   noSignals: boolean,
 *   overallLevel: 'high' | 'medium' | 'info' | null,
 *   summary: { headline: string, counts: object, notes: string[] },
 *   glossary: Array,
 * }}
 */
export function analyzeText(text) {
  const raw = typeof text === 'string' ? text : ''
  if (raw.trim().length === 0) {
    return {
      status: 'empty',
      stats: { characters: 0, segments: 0 },
      alerts: [],
      noSignals: false,
      overallLevel: null,
      summary: { headline: 'No hay texto para analizar.', counts: { high: 0, medium: 0, info: 0 }, notes: [] },
      glossary: [],
    }
  }

  const normalized = normalizeForMatching(raw)
  const segments = segmentText(raw)
  const byRule = new Map()

  segments.forEach((segment, index) => {
    const segNorm = normalized.slice(segment.start, segment.end)
    const segRaw = raw.slice(segment.start, segment.end)

    // Contexto: si el segmento es corto (p. ej. un encabezado), se suma el siguiente.
    let contextNorm = segNorm
    let contextRaw = segRaw
    if (segRaw.trim().length < 90 && segments[index + 1]) {
      const nextSeg = segments[index + 1]
      contextNorm = `${segNorm} ${normalized.slice(nextSeg.start, nextSeg.end)}`
      contextRaw = `${segRaw} ${raw.slice(nextSeg.start, nextSeg.end)}`
    }

    // 1) Aciertos de cada regla en este segmento
    const hits = []
    for (const rule of RULES) {
      if (rule.skipIf && anyMatch(rule.skipIf, segNorm)) continue
      let match = firstMatch(rule.triggers, segNorm)
      let weak = false
      if (!match && rule.weakTriggers.length > 0) {
        const weakMatch = firstMatch(rule.weakTriggers, segNorm)
        if (weakMatch && anyMatch(rule.needs, contextNorm)) {
          match = weakMatch
          weak = true
        }
      }
      if (match) hits.push({ rule, match, weak })
    }

    // 2) Evitar duplicados equivalentes: los aciertos débiles ceden ante reglas específicas
    const hitIds = new Set(hits.map((h) => h.rule.id))
    const kept = hits.filter((h) => !(h.weak && h.rule.suppressedBy.some((id) => hitIds.has(id))))

    // 3) Registrar con fragmento específico y nivel (base o escalado)
    for (const { rule, match } of kept) {
      const matchStart = match.index
      const matchEnd = match.index + match[0].length

      // Fragmento: solo el tramo de esta cláusula, sin mezclar otros temas.
      const anchors = collectAnchors(contextNorm, rule.id).filter((a) => a.end <= matchStart || a.start >= matchEnd)
      const { left, right } = narrowSpan(contextNorm, matchStart, matchEnd, anchors)
      const fragmentRaw = contextRaw.slice(left, right)
      const fragmentNorm = contextNorm.slice(left, right)

      let level = rule.level
      const fired = []
      for (const rise of rule.escalate) {
        if (rise.test.test(fragmentNorm)) {
          if (LEVELS[rise.level].rank > LEVELS[level].rank) level = rise.level
          if (rise.reason) fired.push({ level: rise.level, reason: rise.reason })
        }
      }

      let entry = byRule.get(rule.id)
      if (!entry) {
        entry = { rule, level, fragments: [], seen: new Set(), fired: [], conditions: [] }
        byRule.set(rule.id, entry)
      }
      if (LEVELS[level].rank > LEVELS[entry.level].rank) entry.level = level
      entry.fired.push(...fired)

      if (rule.conditions) {
        for (const cond of rule.conditions) {
          if (cond.test.test(fragmentNorm) && !entry.conditions.includes(cond.label)) entry.conditions.push(cond.label)
        }
      }

      const fragment = cleanFragment(fragmentRaw)
      if (fragment.length > 0 && !entry.seen.has(fragment) && entry.fragments.length < MAX_FRAGMENTS_PER_ALERT) {
        entry.seen.add(fragment)
        const matched = contextRaw.slice(matchStart, matchEnd)
        entry.fragments.push({
          text: fragment,
          matched: matched.replace(/\s+/g, ' ').trim(),
          figures: extractFigures(fragmentRaw),
        })
      }
    }
  })

  const alerts = [...byRule.values()]
    .map(({ rule, level, fragments, fired, conditions }) => ({
      id: rule.id,
      category: rule.category,
      title: rule.title,
      level,
      levelLabel: LEVELS[level].label,
      why: rule.why,
      meaning: rule.meaning,
      ask: rule.ask,
      fragments,
      terms: rule.terms,
      // Solo las razones que justifican el nivel final (nunca inventadas: provienen del texto).
      levelReasons: [...new Set(fired.filter((f) => f.level === level).map((f) => f.reason))],
      // Condiciones mencionadas en el propio texto; null si la regla no maneja condiciones.
      conditions: rule.conditions ? conditions : null,
      conditionsEmpty: rule.conditions && conditions.length === 0 ? rule.conditionsEmpty : null,
    }))
    .sort((a, b) => LEVELS[b.level].rank - LEVELS[a.level].rank)

  const counts = { high: 0, medium: 0, info: 0 }
  alerts.forEach((a) => {
    counts[a.level] += 1
  })

  const overallLevel = alerts.length > 0 ? alerts[0].level : null
  const termIds = []
  alerts.forEach((a) => a.terms.forEach((t) => !termIds.includes(t) && termIds.push(t)))
  const glossary = termIds.map((id) => GLOSSARY[id]).filter(Boolean)

  return {
    status: 'ok',
    stats: { characters: raw.length, segments: segments.length },
    alerts,
    noSignals: alerts.length === 0,
    overallLevel,
    summary: buildSummary(alerts, counts),
    glossary,
  }
}

function buildSummary(alerts, counts) {
  if (alerts.length === 0) {
    return {
      headline: 'No se detectaron señales de las que ClaroFin busca en este texto.',
      counts,
      notes: [
        'Esto no significa que el contrato sea seguro o que no tenga costos: este análisis solo revisa palabras y expresiones frecuentes.',
        'Revisa el contrato completo, incluidos anexos, tablas de costos y hoja de resumen.',
      ],
    }
  }

  const parts = []
  if (counts.high > 0) parts.push(`${counts.high} de atención alta`)
  if (counts.medium > 0) parts.push(`${counts.medium} de atención media`)
  if (counts.info > 0) parts.push(`${counts.info} informativa${counts.info === 1 ? '' : 's'}`)
  const total = alerts.length
  const headline = `Se detectaron ${total} señal${total === 1 ? '' : 'es'} para revisar: ${parts.join(', ')}.`

  const ids = new Set(alerts.map((a) => a.id))
  const notes = []
  if ((ids.has('ordinary_interest') || ids.has('moratory_interest')) && !ids.has('cat')) {
    notes.push('En el texto pegado no se encontró mención del CAT. Puede estar en otra parte del contrato; pide verlo antes de firmar.')
  }
  const hasFees = ['opening_fee', 'admin_fee', 'generic_fee', 'late_fee', 'extra_costs'].some((id) => ids.has(id))
  if (hasFees) {
    notes.push('Hay menciones de comisiones o cargos. Una comisión no es necesariamente abusiva: revisa monto, frecuencia, condiciones y si está incluida en el CAT.')
  }
  notes.push('Las señales son puntos para revisar, no conclusiones legales. El texto completo puede cambiar su significado.')
  return { headline, counts, notes }
}
