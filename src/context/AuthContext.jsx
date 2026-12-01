import { createContext, useContext, useEffect, useState } from "react";
import { onAuthStateChanged, signInWithEmailAndPassword, signOut } from "firebase/auth";
import { doc, onSnapshot, setDoc } from "firebase/firestore";
import { auth, db } from "../firebase";
import { esCapitan, esEntrenador } from "../utils/constants";

const ADMIN_EMAIL = "federicomathias@gmail.com";

// Cuentas dadas de baja: si vuelven a iniciar sesión no se les crea un usuario nuevo
// (también lo impiden las reglas de Firestore).
const UIDS_BAJA = new Set(["EouVNLs7kfTt6z0rnNUrZrQtWpu1"]);

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [perfil, setPerfil] = useState(null);
  const [authLoading, setAuthLoading] = useState(true);
  const [perfilLoading, setPerfilLoading] = useState(true);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (u) => {
      setUser(u);
      setAuthLoading(false);
      if (!u) {
        setPerfil(null);
        setPerfilLoading(false);
      }
    });
    return unsubscribe;
  }, []);

  useEffect(() => {
    if (!user) return;
    setPerfilLoading(true);
    const ref = doc(db, "usuarios", user.uid);
    const unsubscribe = onSnapshot(ref, (snap) => {
      if (!snap.exists()) {
        if (UIDS_BAJA.has(user.uid)) {
          setPerfil(null);
          setPerfilLoading(false);
          return;
        }
        const esAdmin = user.email === ADMIN_EMAIL;
        setDoc(ref, {
          email: user.email,
          role: esAdmin ? "admin" : "jugador",
          isPlayer: true,
          nombre: "",
          apellidos: "",
          posicionPrincipal: "",
          posicionesSecundarias: [],
          altura: null,
          peso: null,
          perfilCompleto: false,
        }).catch(() => {});
        return;
      }
      setPerfil({ id: snap.id, ...snap.data() });
      setPerfilLoading(false);
    });
    return unsubscribe;
  }, [user]);

  const login = (email, password) => signInWithEmailAndPassword(auth, email, password);
  const logout = () => signOut(auth);

  const role = perfil?.role || null;
  const isPlayer = !!perfil?.isPlayer;
  const isStaff = role === "admin" || esEntrenador(role) || esCapitan(role);
  const perfilIncompleto = isPlayer && perfil && perfil.perfilCompleto === false;
  const loading = authLoading || (!!user && perfilLoading);

  return (
    <AuthContext.Provider
      value={{ user, perfil, role, isPlayer, isStaff, perfilIncompleto, loading, login, logout }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  return useContext(AuthContext);
}
