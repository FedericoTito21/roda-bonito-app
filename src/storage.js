import { getStorage } from "firebase/storage";
import { app } from "./firebase";

// Firebase Storage va aparte: solo lo cargan las pantallas que suben fotos.
export const storage = getStorage(app);
