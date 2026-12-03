import { lazy, Suspense } from "react";
import { BrowserRouter, Navigate, Route, Routes } from "react-router-dom";
import "./App.css";
import { AuthProvider } from "./context/AuthContext";
import PerfilGate from "./components/PerfilGate";
import Nav from "./components/Nav";
import Home from "./pages/Home";
import NoEncontrado from "./components/NoEncontrado";
import RedirigirDivision from "./components/RedirigirDivision";
import SincronizarSemillas from "./components/SincronizarSemillas";
import logo from "./assets/logo.webp";

// Cada sección se descarga al abrirla; Inicio va en el paquete principal.
const Calendario = lazy(() => import("./pages/Calendario"));
const CrearEvento = lazy(() => import("./pages/CrearEvento"));
const EventoDetalle = lazy(() => import("./pages/EventoDetalle"));
const Plantilla = lazy(() => import("./pages/Plantilla"));
const JugadorFicha = lazy(() => import("./pages/JugadorFicha"));
const CompletarPerfil = lazy(() => import("./pages/CompletarPerfil"));
const Estadisticas = lazy(() => import("./pages/Estadisticas"));
const Historia = lazy(() => import("./pages/Historia"));
const Login = lazy(() => import("./pages/Login"));
const Admin = lazy(() => import("./pages/Admin"));
const PizarraTacticaPagina = lazy(() => import("./pages/PizarraTactica"));
const EquipoRival = lazy(() => import("./pages/EquipoRival"));
const Noticias = lazy(() => import("./pages/Noticias"));
const NoticiaDetalle = lazy(() => import("./pages/NoticiaDetalle"));
const NoticiaEditor = lazy(() => import("./pages/NoticiaEditor"));
const Liga = lazy(() => import("./pages/Liga"));
const Copa = lazy(() => import("./pages/Liga").then((m) => ({ default: m.Copa })));

export default function App() {
  return (
    <AuthProvider>
      <SincronizarSemillas />
      <BrowserRouter>
        <Nav />
        <main>
          <PerfilGate>
            <Suspense fallback={<div className="page text-muted">Cargando…</div>}>
            <Routes>
              <Route path="/" element={<Home />} />
              <Route path="/calendario" element={<Calendario />} />
              <Route path="/crear-evento" element={<CrearEvento />} />
              <Route path="/evento/:id" element={<EventoDetalle />} />
              <Route path="/plantilla" element={<Plantilla />} />
              <Route path="/jugador/:uid" element={<JugadorFicha />} />
              <Route path="/completar-perfil" element={<CompletarPerfil />} />
              <Route path="/estadisticas" element={<Estadisticas />} />
              <Route path="/liga" element={<Liga />} />
              <Route path="/copa" element={<Copa />} />
              <Route path="/copa/:id" element={<Copa />} />
              <Route path="/liga/:id" element={<Liga />} />
              <Route path="/divisiones" element={<Navigate to="/liga" replace />} />
              <Route path="/divisiones/:id" element={<RedirigirDivision />} />
              <Route path="/equipo/:slug" element={<EquipoRival />} />
              <Route path="/anuncios" element={<Navigate to="/noticies" replace />} />
              <Route path="/noticies" element={<Noticias />} />
              <Route path="/noticies/nova" element={<NoticiaEditor key="nova" />} />
              <Route path="/noticies/:id" element={<NoticiaDetalle />} />
              <Route path="/noticies/:id/editar" element={<NoticiaEditor key="editar" />} />
              <Route path="/historia" element={<Historia />} />
              <Route path="/login" element={<Login />} />
              <Route path="/admin" element={<Admin />} />
              <Route path="/pizarra" element={<PizarraTacticaPagina />} />
              <Route path="/pizarra/alineaciones" element={<Navigate to="/pizarra" replace />} />
              <Route path="*" element={<NoEncontrado />} />
            </Routes>
            </Suspense>
          </PerfilGate>
        </main>
        <footer className="site-footer">
          <img src={logo} alt="" />
          <div>
            <strong>Roda Bonito</strong>
            <span>Fútbol 7 · Rojo y negro · © {new Date().getFullYear()}</span>
          </div>
        </footer>
      </BrowserRouter>
    </AuthProvider>
  );
}
