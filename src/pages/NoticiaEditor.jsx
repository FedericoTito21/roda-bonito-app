import { useEffect, useMemo, useState } from "react";
import { Navigate, useNavigate, useParams } from "react-router-dom";
import { addDoc, collection, deleteDoc, deleteField, doc, getDoc, onSnapshot, orderBy, query, serverTimestamp, updateDoc } from "firebase/firestore";
import { deleteObject, getDownloadURL, ref, uploadBytes } from "firebase/storage";
import { db } from "../firebase";
import { storage } from "../storage";
import { useAuth } from "../context/AuthContext";
import PageHeader from "../components/PageHeader";
import EscudoEquipo from "../components/EscudoEquipo";
import { esPropio, nombreEquipo } from "../utils/liga";
import { esPartido, tituloEvento } from "../utils/partido";
import { NOTICIA_VACIA, TIPOS_NOTICIA } from "../utils/noticias";

const MAX_FOTO = 8 * 1024 * 1024;
const EQUIPO_PROPIO_NOMBRE = "Roda Bonito FC";

export default function NoticiaEditor() {
  const { id } = useParams();
  const nueva = !id;
  const navigate = useNavigate();
  const { user, role, loading: authLoading } = useAuth();
  const [form, setForm] = useState(nueva ? NOTICIA_VACIA : null);
  const [original, setOriginal] = useState(null);
  const [eventos, setEventos] = useState([]);
  const [equiposFed, setEquiposFed] = useState([]);
  const [guardando, setGuardando] = useState(false);
  const [subiendo, setSubiendo] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    if (nueva || role !== "admin") return;
    getDoc(doc(db, "noticias", id)).then((snap) => {
      if (!snap.exists()) return setError("Esta noticia no existe.");
      const data = { ...NOTICIA_VACIA, ...snap.data() };
      setOriginal(data);
      setForm(data);
    });
  }, [id, nueva, role]);

  useEffect(() => {
    if (role !== "admin") return;
    const unsubEv = onSnapshot(query(collection(db, "eventos"), orderBy("fecha", "desc")), (snap) =>
      setEventos(snap.docs.map((d) => ({ id: d.id, ...d.data() })).filter(esPartido))
    );
    const unsubComp = onSnapshot(collection(db, "competiciones"), (snap) => {
      const vistos = new Map();
      for (const d of snap.docs) {
        for (const f of d.data().clasificacion || []) {
          if (!vistos.has(f.equipo.toUpperCase())) vistos.set(f.equipo.toUpperCase(), { nombre: f.equipo, escudo: f.escudo || null });
        }
      }
      setEquiposFed([...vistos.values()].sort((a, b) => (esPropio(a.nombre) ? -1 : esPropio(b.nombre) ? 1 : a.nombre.localeCompare(b.nombre))));
    });
    return () => {
      unsubEv();
      unsubComp();
    };
  }, [role]);

  const equipos = useMemo(
    () => (equiposFed.some((e) => esPropio(e.nombre)) ? equiposFed : [{ nombre: EQUIPO_PROPIO_NOMBRE, escudo: null }, ...equiposFed]),
    [equiposFed]
  );

  if (authLoading) return <div className="page">Cargando…</div>;
  if (!user || role !== "admin") return <Navigate to="/noticies" replace />;
  if (!form) return <div className="page">{error || "Cargando…"}</div>;

  const set = (campo, valor) => setForm((f) => ({ ...f, [campo]: valor }));
  const marcado = (nombre) => form.equipos.some((e) => e.nombre === nombre);
  const toggleEquipo = (eq) =>
    set("equipos", marcado(eq.nombre) ? form.equipos.filter((e) => e.nombre !== eq.nombre) : [...form.equipos, eq]);

  function elegirPartido(eventoId) {
    set("eventoId", eventoId || null);
    const ev = eventos.find((e) => e.id === eventoId);
    if (!ev || form.equipos.length) return;
    // Al vincular un partido, marca los dos equipos si todavía no hay ninguno.
    const rival = equipos.find((e) => e.nombre.toUpperCase() === (ev.rival || "").toUpperCase()) || { nombre: ev.rival, escudo: null };
    const propio = equipos.find((e) => esPropio(e.nombre));
    set("equipos", ev.local ? [propio, rival] : [rival, propio]);
  }

  async function subirFoto(e) {
    const file = e.target.files[0];
    e.target.value = "";
    if (!file) return;
    if (!file.type.startsWith("image/")) return setError("La foto tiene que ser una imagen.");
    if (file.size > MAX_FOTO) return setError("La foto no puede superar los 8 MB.");
    setError("");
    setSubiendo(true);
    try {
      const path = `noticias/${Date.now()}_${file.name.replace(/[^\w.-]+/g, "_")}`;
      const fileRef = ref(storage, path);
      await uploadBytes(fileRef, file, { contentType: file.type });
      const url = await getDownloadURL(fileRef);
      setForm((f) => ({ ...f, fotoURL: url, fotoPath: path }));
    } catch (err) {
      setError("No se pudo subir la foto: " + err.message);
    } finally {
      setSubiendo(false);
    }
  }

  async function borrarFotoSubida(path) {
    if (!path || path === original?.fotoPath) return;
    try {
      await deleteObject(ref(storage, path));
    } catch {
      // Si ya no existe, no pasa nada.
    }
  }

  async function guardar(estado) {
    if (!form.titulo.trim()) return setError("Falta el título.");
    setGuardando(true);
    setError("");
    const data = {
      tipo: form.tipo,
      titulo: form.titulo.trim(),
      entradilla: form.entradilla.trim(),
      cuerpo: form.cuerpo.trim(),
      equipos: form.equipos.filter(Boolean),
      eventoId: form.eventoId || null,
      fotoURL: form.fotoURL || "",
      fotoPath: form.fotoPath || "",
      fotoPie: form.fotoPie.trim(),
      estado,
      actualizadaEn: serverTimestamp(),
    };
    try {
      // Un borrador que ya trae fecha (p. ej. importado con fecha pasada) la conserva al publicarse.
      if (estado === "publicada" && original?.estado !== "publicada" && !original?.publicadaEn) data.publicadaEn = serverTimestamp();
      if (estado === "borrador" && original?.estado === "publicada") data.publicadaEn = deleteField();
      if (nueva) {
        const nuevaRef = await addDoc(collection(db, "noticias"), { ...data, creadaEn: serverTimestamp(), autorUid: user.uid });
        navigate(`/noticies/${nuevaRef.id}`, { replace: true });
      } else {
        await updateDoc(doc(db, "noticias", id), data);
        if (original?.fotoPath && original.fotoPath !== data.fotoPath) {
          await deleteObject(ref(storage, original.fotoPath)).catch(() => {});
        }
        navigate(`/noticies/${id}`);
      }
    } catch (err) {
      setError("No se pudo guardar: " + err.message);
      setGuardando(false);
    }
  }

  async function borrar() {
    if (!window.confirm("¿Borrar esta noticia? No se puede deshacer.")) return;
    setGuardando(true);
    try {
      await deleteDoc(doc(db, "noticias", id));
      if (original?.fotoPath) await deleteObject(ref(storage, original.fotoPath)).catch(() => {});
      navigate("/noticies", { replace: true });
    } catch (err) {
      setError("No se pudo borrar: " + err.message);
      setGuardando(false);
    }
  }

  const publicada = original?.estado === "publicada";

  return (
    <div className="page page-mid">
      <PageHeader eyebrow="Notícies" title={nueva ? "Nueva noticia" : "Editar noticia"} subtitle={publicada ? "Publicada: los cambios se ven al guardar." : "Borrador: solo vos lo ves hasta publicarlo."} />

      <section className="panel">
        <div className="mb-3">
          <span className="form-label d-block small text-muted">Tipo</span>
          <div className="filter-bar">
            {Object.entries(TIPOS_NOTICIA).map(([valor, t]) => (
              <button type="button" key={valor} className={`filter-chip ${form.tipo === valor ? "active" : ""}`} onClick={() => set("tipo", valor)}>
                <i className={`bi ${t.icon} me-1`} />{t.label}
              </button>
            ))}
          </div>
        </div>

        <div className="mb-3">
          <label className="form-label small text-muted" htmlFor="n-titulo">Titular</label>
          <input id="n-titulo" className="form-control form-control-lg" value={form.titulo} onChange={(e) => set("titulo", e.target.value)} placeholder="El Roda Bonito trenca la mala ratxa a l'Annex 1" />
        </div>

        <div className="mb-3">
          <label className="form-label small text-muted" htmlFor="n-entradilla">Entradeta</label>
          <textarea id="n-entradilla" className="form-control" rows={2} value={form.entradilla} onChange={(e) => set("entradilla", e.target.value)} placeholder="Resum en una o dues frases." />
        </div>

        <div className="mb-3">
          <label className="form-label small text-muted" htmlFor="n-cuerpo">Cuerpo <span className="fw-normal">(separá los párrafos con una línea en blanco)</span></label>
          <textarea id="n-cuerpo" className="form-control" rows={12} value={form.cuerpo} onChange={(e) => set("cuerpo", e.target.value)} />
        </div>

        <div className="mb-3">
          <label className="form-label small text-muted" htmlFor="n-partido">Partido vinculado <span className="fw-normal">(opcional)</span></label>
          <select id="n-partido" className="form-select" value={form.eventoId || ""} onChange={(e) => elegirPartido(e.target.value)}>
            <option value="">Ninguno</option>
            {eventos.map((e) => <option key={e.id} value={e.id}>{e.fecha} · {tituloEvento(e)}</option>)}
          </select>
        </div>

        <div className="mb-3">
          <span className="form-label d-block small text-muted">Equipos <span className="fw-normal">(salen sus escudos)</span></span>
          <div className="noticia-equipos-picker">
            {equipos.map((eq) => (
              <button type="button" key={eq.nombre} className={`tag-pill ${marcado(eq.nombre) ? "elegido" : ""}`} onClick={() => toggleEquipo(eq)} aria-pressed={marcado(eq.nombre)}>
                <EscudoEquipo nombre={eq.nombre} src={eq.escudo} />
                {nombreEquipo(eq.nombre)}
              </button>
            ))}
          </div>
        </div>

        <div className="mb-3">
          <span className="form-label d-block small text-muted">Foto <span className="fw-normal">(opcional, máx. 8 MB)</span></span>
          {form.fotoURL && (
            <div className="noticia-foto-preview mb-2">
              <img src={form.fotoURL} alt="" />
              <button
                type="button"
                className="btn btn-sm btn-dark"
                onClick={() => {
                  borrarFotoSubida(form.fotoPath);
                  setForm((f) => ({ ...f, fotoURL: "", fotoPath: "" }));
                }}
              >
                <i className="bi bi-x-lg me-1" />Quitar
              </button>
            </div>
          )}
          <label className="btn btn-outline-danger btn-sm" style={{ cursor: "pointer" }}>
            <i className="bi bi-camera-fill me-1" />
            {subiendo ? "Subiendo…" : form.fotoURL ? "Cambiar foto" : "Subir foto"}
            <input type="file" accept="image/*" onChange={subirFoto} disabled={subiendo} hidden />
          </label>
          {form.fotoURL && (
            <input className="form-control form-control-sm mt-2" value={form.fotoPie} onChange={(e) => set("fotoPie", e.target.value)} placeholder="Peu de foto (opcional)" aria-label="Pie de foto" />
          )}
        </div>

        {error && <p className="text-danger small">{error}</p>}

        <div className="d-flex flex-wrap gap-2 justify-content-end">
          {!nueva && (
            <button type="button" className="btn btn-outline-secondary me-auto" onClick={borrar} disabled={guardando}>
              <i className="bi bi-trash3 me-1" />Borrar
            </button>
          )}
          <button type="button" className="btn btn-outline-dark" onClick={() => guardar("borrador")} disabled={guardando || subiendo}>
            {publicada ? "Pasar a borrador" : "Guardar borrador"}
          </button>
          <button type="button" className="btn btn-primary" onClick={() => guardar("publicada")} disabled={guardando || subiendo}>
            <i className="bi bi-send-fill me-1" />{publicada ? "Guardar cambios" : "Publicar"}
          </button>
        </div>
      </section>
    </div>
  );
}
