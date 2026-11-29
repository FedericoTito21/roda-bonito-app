import { useState } from "react";
import { escudoDe } from "../utils/liga";

// Escudo pequeño para listas de la federación: el nuestro si lo tenemos, si no el de gespic.
export default function EscudoEquipo({ nombre, src }) {
  const [roto, setRoto] = useState(false);
  const url = escudoDe(nombre) || src;
  if (!url || roto) return <span className="liga-escudo vacio"><i className="bi bi-shield-fill" /></span>;
  return <img className="liga-escudo" src={url} alt="" loading="lazy" onError={() => setRoto(true)} />;
}
