// Sección "Notícies": textos en catalán con tono de diario deportivo.

export const TIPOS_NOTICIA = {
  cronica: { label: "Crònica", icon: "bi-trophy-fill" },
  rivals: { label: "Rivals directes", icon: "bi-binoculars-fill" },
  actualitat: { label: "Actualitat", icon: "bi-megaphone-fill" },
};

export const NOTICIA_VACIA = {
  tipo: "cronica",
  titulo: "",
  entradilla: "",
  cuerpo: "",
  equipos: [],
  eventoId: null,
  fotoURL: "",
  fotoPath: "",
  fotoPie: "",
  estado: "borrador",
};

// Fecha de referencia de una noticia: la de publicación, o la de creación para borradores.
export function fechaNoticia(n) {
  const ts = n.publicadaEn || n.creadaEn;
  return ts?.toDate ? ts.toDate() : null;
}

export function formatFechaCa(fecha) {
  if (!fecha) return "";
  return fecha.toLocaleDateString("ca-ES", { day: "numeric", month: "long", year: "numeric" });
}

export const ordenarNoticias = (lista) =>
  [...lista].sort((a, b) => (fechaNoticia(b)?.getTime() || Infinity) - (fechaNoticia(a)?.getTime() || Infinity));

// Párrafos del cuerpo: separados por una línea en blanco.
export const parrafos = (texto) =>
  (texto || "")
    .split(/\n\s*\n/)
    .map((p) => p.trim())
    .filter(Boolean);
