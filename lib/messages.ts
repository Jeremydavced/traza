/**
 * Traduce los errores crudos del servicio a frases que una persona entienda.
 * Nada de nombres de variables, tablas, políticas ni códigos en pantalla.
 */

interface Rule {
  match: RegExp;
  text: string;
}

const RULES: Rule[] = [
  {
    match: /invalid login credentials|invalid credentials/i,
    text: "El correo o la contraseña no coinciden. Revísalos e inténtalo otra vez.",
  },
  {
    match: /email not confirmed|not confirmed/i,
    text: "Falta confirmar tu correo. Abre el enlace que te enviamos y vuelve a entrar.",
  },
  {
    match: /already registered|already exists/i,
    text: "Ya hay una cuenta con ese correo. Inicia sesión en su lugar.",
  },
  {
    match: /password.*(6|least|short)/i,
    text: "La contraseña necesita al menos 6 caracteres.",
  },
  {
    match: /validate email|invalid format|invalid email/i,
    text: "Ese correo no parece válido. Revísalo e inténtalo otra vez.",
  },
  {
    match: /rate limit|for security purposes|too many/i,
    text: "Fueron muchos intentos seguidos. Espera un momento y vuelve a probar.",
  },
  {
    match: /provider is not enabled|unsupported provider|oauth/i,
    text: "El acceso con Google no está disponible por ahora. Entra con tu correo y contraseña.",
  },
  {
    match: /failed to fetch|networkerror|load failed|timeout/i,
    text: "No pudimos conectarnos. Revisa tu internet e inténtalo otra vez.",
  },
  {
    match: /row-level security|permission denied|not authorized|jwt|policy/i,
    text: "No pudimos guardar tu plano en tu cuenta. Vuelve a intentarlo.",
  },
  {
    match: /does not exist|schema|relation|column|duplicate key/i,
    text: "Guardar no está disponible por ahora. Tu plano sigue en este dispositivo.",
  },
];

function translate(raw: string, fallback: string): string {
  if (process.env.NODE_ENV !== "production") {
    console.error("[traza]", raw);
  }
  return RULES.find((rule) => rule.match.test(raw))?.text ?? fallback;
}

export function readableAuthError(raw: string): string {
  return translate(raw, "No pudimos entrar. Inténtalo otra vez en un momento.");
}

export function readableSaveError(raw: string): string {
  return translate(
    raw,
    "No pudimos guardar tu plano. Tu dibujo sigue aquí: vuelve a intentarlo.",
  );
}
