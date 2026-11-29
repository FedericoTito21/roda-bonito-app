import { Link } from "react-router-dom";
import Escudo from "./Escudo";
import { rutaEquipo } from "../utils/liga";
import { equipos, marcador } from "../utils/partido";

// Con `enlaces`, los nombres llevan al perfil de cada equipo (no usar dentro de otro <Link>).
export default function Matchup({ evento, size = 64, enlaces = false }) {
  const [a, b] = equipos(evento);
  const m = marcador(evento);
  return (
    <div className="matchup">
      <div className="matchup-team">
        <Escudo nombre={a} size={size} />
        <Nombre nombre={a} enlace={enlaces} />
      </div>
      <div className="matchup-center">
        {m ? (
          <span className="matchup-score">
            {m.izq}<span className="matchup-sep">-</span>{m.der}
          </span>
        ) : (
          <span className="matchup-vs">VS</span>
        )}
      </div>
      <div className="matchup-team">
        <Escudo nombre={b} size={size} />
        <Nombre nombre={b} enlace={enlaces} />
      </div>
    </div>
  );
}

function Nombre({ nombre, enlace }) {
  if (!enlace) return <span className="matchup-name">{nombre}</span>;
  return <Link to={rutaEquipo(nombre)} className="matchup-name text-reset">{nombre}</Link>;
}
