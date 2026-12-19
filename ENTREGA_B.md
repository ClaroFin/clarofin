# ClaroFin — Entrega B: análisis híbrido (local + Gemini)

El Traductor de Letras Chiquitas ahora ofrece dos modalidades:

| Modalidad | Dónde se procesa | ¿Sale el texto de tu dispositivo? |
|---|---|---|
| **Análisis local** (Entrega A, sin cambios) | En el navegador | No |
| **Análisis con IA** (nuevo) | Navegador → `/api/explain` (Vercel) → Gemini | Solo si el usuario lo autoriza y confirma cada envío |

El análisis local **no depende de Gemini** y sigue funcionando si Gemini o la API fallan.

---

## 1. Qué incluye este ZIP

Todas las rutas son relativas a la raíz del proyecto. **Solo se modificó 1 archivo existente.**

**Modificado (1)**
- `src/pages/ContractTranslator.jsx` — selector de modalidad, flujo de IA, vista previa, fallback. El flujo local quedó intacto.

**Nuevos — backend**
- `api/explain.js` — endpoint `POST /api/explain` (Vercel Function, Node.js).
- `api/_lib/handler.js` — validación de método/origen/tamaño, orquestación y manejo de errores.
- `api/_lib/validate.js` — validación estricta del cuerpo.
- `api/_lib/gemini.js` — llamada REST a Gemini (timeout, clasificación de errores).
- `api/_lib/prompt.js` — instrucciones de sistema, esquema de salida, delimitación del contrato.
- `api/_lib/result.js` — validación y normalización de la respuesta del modelo.
- `api/_lib/rateLimit.js` — control básico de abuso en memoria (ver limitaciones).
- `api/_lib/limits.js`, `api/_lib/messages.js` — constantes y mensajes.

**Nuevos — frontend**
- `src/utils/aiGate.js` — compuerta de consentimiento independiente + redacción previa.
- `src/utils/aiClient.js` — único módulo con red; solo llama a `/api/explain`.
- `src/components/ModeSelector.jsx`, `AiConsent.jsx`, `AiPreviewDialog.jsx`, `AiExplanation.jsx`.

**Nuevos — pruebas y configuración**
- `tests/ai-backend.test.js`, `tests/ai-frontend.test.js`, `tests/ai-security.test.js`.
- `.env.example` — referencia (sin valores).
- `ENTREGA_B.md` — este documento.

**No se agregaron dependencias** (`package.json` y `package-lock.json` no cambian) **ni `vercel.json`**.

---

## 2. Instalación (integrar el ZIP)

1. Respalda tu proyecto (o trabaja en una rama).
2. Descomprime el ZIP **encima** de la raíz del proyecto, conservando rutas. Solo sobrescribe `src/pages/ContractTranslator.jsx`.
3. Instala y verifica:
   ```bash
   npm install
   npm test
   npm run lint
   npm run build
   ```
   Resultado esperado: **100 pruebas aprobadas** (49 previas + 51 nuevas), build exitoso y **una** advertencia de lint (la previa de `src/hooks/useAnimatedNumber.js`).

---

## 3. Configuración

### Variable de entorno
- `GEMINI_API_KEY` — **ya existe en Vercel (Production)**. No hay que recrearla ni compartirla.
- `GEMINI_MODEL` — **opcional**. Si no existe, se usa `gemini-3.5-flash-lite`. Sirve para cambiar de modelo sin tocar el código (acepta solo nombres con letras minúsculas, números, puntos y guiones).

La clave solo se lee en `api/_lib/handler.js` desde `process.env`. Nunca está en el frontend, ni en variables `VITE_`, ni en el build (hay pruebas que lo verifican).

### Vercel
No hace falta configuración adicional: con el framework Vite, Vercel detecta la carpeta `api/` y despliega `api/explain.js` como función Node.js. Las carpetas/archivos que empiezan con `_` dentro de `api/` (`_lib`) no se publican como rutas.
- Hobby: duración máxima de función 300 s; el backend corta la espera a Gemini en 25 s.
- **Importante:** `GEMINI_API_KEY` está definida solo para *Production*. Las *Preview* deployments no tendrán clave y el análisis con IA mostrará el error genérico (el local seguirá funcionando).

---

## 4. Prueba local

**Sin clave ni red (recomendado primero):** `npm test` prueba el backend completo con un Gemini simulado y la lógica del frontend.

**Con la API real en tu máquina** (necesita tu propia clave; no la compartas con nadie):
1. Crea `.env.local` en la raíz (está ignorado por Git) con `GEMINI_API_KEY=tu_clave`.
2. Ejecuta `npx vercel dev` (pide iniciar sesión en Vercel la primera vez). `npm run dev` por sí solo **no** sirve `/api`.
3. Abre la URL que indica la consola → Letras Chiquitas → «Análisis con IA».
4. **Usa documentos ficticios o anonimizados.** Si usas una clave de cuota gratuita, Google puede usar y revisar lo que envíes (ver sección 5).

---

## 5. Privacidad y términos de Google (verificado en documentación oficial)

Según los *Gemini API Additional Terms of Service* de Google:
- **Cuota gratuita (Unpaid Services):** Google puede usar el contenido enviado y las respuestas para mejorar sus productos, y **revisores humanos pueden leerlos**, tras desvincularlos de la cuenta/clave. Google indica no enviar información sensible, confidencial o personal.
- **Cuota de pago (Paid Services):** Google indica que no usa los prompts ni las respuestas para mejorar sus productos.

**Decisiones de la implementación:**
- El aviso de consentimiento describe ambas condiciones **sin afirmar cuál aplica** (la UI no puede saber tu tipo de cuota) y no promete anonimización ni que Google no almacene datos.
- **Si tu proyecto de Google está en cuota gratuita**, recomiendo no promocionar la modalidad IA para contratos reales y mantener la recomendación de usar documentos ficticios. Si cambias a cuota de pago, revisa y actualiza el texto de `src/components/AiConsent.jsx`.
- Los términos cambian con el tiempo: revísalos en https://ai.google.dev/gemini-api/terms antes de publicar. Consulté la documentación el 18-dic-2026.
- ClaroFin no guarda contratos: no hay `localStorage`, `sessionStorage`, cookies, bases de datos ni logs con texto (el backend solo escribe categorías de error fijas).
- No activé ni requiero facturación.

---

## 6. Modelo, API y cuotas (verificado)

- **Modelo:** `gemini-3.5-flash-lite` — aparece en la documentación oficial como disponible y *generally available*; precio publicado: $0.30 / 1M tokens de entrada y $2.50 / 1M de salida.
- **API:** REST `generateContent` (v1beta), clave en el encabezado `x-goog-api-key`, salida JSON con `responseJsonSchema`. Sin SDK ni dependencias.
- **Parámetros:** no se envían `temperature`, `top_p` ni `top_k` (Google los marca como deprecados para estos modelos). El nivel de razonamiento queda en el valor por defecto del modelo (`minimal`).
- **Cuotas gratuitas:** Google ya no publica tablas fijas de límites; se consultan por proyecto en Google AI Studio (página *Rate limits*). Mediciones de terceros (no oficiales) reportan alrededor de 15 solicitudes/min y 500/día para este modelo. **Verifica tus límites reales en AI Studio.**
- Si el modelo cambiara o se retirara, basta definir `GEMINI_MODEL` en Vercel.

---

## 7. Seguridad implementada

- Solo `POST` (405 con `Allow`), `Content-Type: application/json` (415), mismo origen si el navegador envía `Origin` (403).
- Cuerpo con solo `text` y `aiConsent === true` (400 si falta, hay claves extra o tipos incorrectos).
- Texto: 40–30 000 caracteres (400 vacío/corto, 413 largo); cuerpo ≤ 150 KB (413).
- Timeout de 25 s hacia Gemini; `maxOutputTokens` 4096.
- Errores: 429 (cuota de Gemini o abuso, con `Retry-After`), 503 (Gemini caído/timeout), 502 (respuesta inválida), 422 (contenido bloqueado por Gemini), 500 (configuración, genérico: no revela detalles).
- El contrato se envía delimitado y declarado como **no confiable**; los delimitadores falsos dentro del texto se neutralizan; la salida es JSON con esquema y se valida otra vez en el servidor (longitudes, niveles, y se descartan citas que no aparecen literalmente en el contrato).
- La interfaz muestra todo como texto (React lo escapa); sin HTML crudo.

### Limitaciones que conviene conocer
- **El control de abuso NO es un rate limiting completo.** Es un contador en memoria por instancia de función (6 consultas / 10 min por cliente, 60 globales). Las instancias no comparten memoria y se reinician, así que no protege la cuota de Gemini de forma garantizada. Para protección real: Vercel Firewall / reglas de rate limit o un almacén compartido (KV/Redis).
- La redacción de datos personales es de mejor esfuerzo: no oculta nombres ni direcciones.
- La comprobación `aiConsent: true` en el servidor es una defensa adicional, no una prueba de que la persona consintió (la lógica real de consentimiento vive en la interfaz).

---

## 8. Experiencia de usuario

1. Selector «Análisis local / Análisis con IA» (el local es el predeterminado).
2. En modo IA aparece un consentimiento **propio** (casilla sin marcar) distinto del aviso local.
3. «Revisar y enviar a Gemini» abre una **vista previa** con el texto exacto que saldrá (con redacción activada por defecto y desactivable), y exige marcar una **confirmación en cada envío**. Se puede cancelar (botón, ✕ o Esc) y no se envía nada.
4. Indicador de carga con botón «Cancelar consulta».
5. Si falla: mensaje claro, «Tu texto sigue en el cuadro», y botones «Volver al análisis local» y «Reintentar con IA».

---

## 9. Verificación realizada

| Comprobación | Resultado |
|---|---|
| `npm test` | **100/100** (49 previas + 51 nuevas) |
| `npm run lint` | 0 errores, 1 advertencia (la previa de `useAnimatedNumber.js`) |
| `npm run build` | Exitoso |
| Prueba en navegador real (Chromium, build de producción, Gemini simulado) | 40/40 comprobaciones: consentimiento, vista previa, cancelar, Esc, foco, redacción, resultado, 503, 429, cancelar consulta, fallback local con texto conservado, teclado, móvil sin desbordamiento |
| SHA-256 de archivos protegidos antes/después | Idénticos (ver abajo) |

**No se pudo probar:** una llamada real a Gemini (el entorno de trabajo no tiene acceso a Google ni clave) ni un despliegue real en Vercel. Ambos se validaron con simulaciones del contrato de la API. Haz una primera prueba real con un texto ficticio.

### SHA-256 de archivos protegidos (antes = después)
```
ede4d5da51586fb3d6301320cff4f4dea4447d372e30ef2ec9a5186d56cc30c0  src/pages/LoanSimulator.jsx
443e6b0b06b8bd16769b66f434caae8cf0e64b3c8975d02628970424278ef365  src/utils/loanCalculations.js
0514f4f76fa8fb59bb81cad352156b59ba53fdc8cca4edf2d7e00f67484053e4  src/utils/currencyFormatter.js
```
Además, `tests/ai-security.test.js` vuelve a comprobar estos hashes en cada `npm test`.
(Si algún día los modificas a propósito, actualiza esa prueba.)

No se hizo commit, no se subió nada a GitHub, no se desplegó y no se tocaron variables de entorno.
