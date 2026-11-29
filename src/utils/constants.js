export const POSICIONES = [
  "Portero",
  "Defensa",
  "Lateral",
  "Centrocampista",
  "Extremo",
  "Delantero",
  "Pívot",
  "Ala",
];

export const TIPO_LABEL = {
  oficial: "Liga",
  copa: "Copa",
  amistoso: "Amistoso",
  entrenamiento: "Entrenamiento",
};

export const ROLE_LABEL = {
  admin: "Admin",
  entrenador: "Entrenador",
  capitan: "Capitán",
  capitan_entrenador: "Capitán · Entrenador",
  jugador: "Jugador",
};

export const TIPO_BADGE = {
  oficial: "bg-danger",
  copa: "bg-copa",
  amistoso: "bg-success",
  entrenamiento: "bg-secondary",
};

export const ROLE_BADGE = {
  admin: "bg-dark",
  entrenador: "bg-success",
  capitan: "bg-danger",
  capitan_entrenador: "bg-danger",
  jugador: "bg-secondary",
};

// "capitan_entrenador" (jugador que además es capitán y entrenador) tiene los permisos de ambos.
export const esEntrenador = (role) => role === "entrenador" || role === "capitan_entrenador";
export const esCapitan = (role) => role === "capitan" || role === "capitan_entrenador";

export function puedeCrear(tipo, role) {
  if (role === "admin") return true;
  if (tipo === "entrenamiento") return esEntrenador(role);
  if (tipo === "oficial" || tipo === "copa") return esCapitan(role);
  if (tipo === "amistoso") return esCapitan(role) || role === "jugador";
  return false;
}
