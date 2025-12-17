import { initializeApp } from "firebase/app";
import { getAuth, GoogleAuthProvider } from "firebase/auth";
import { getFirestore } from "firebase/firestore";

const firebaseConfig = {
  apiKey: "AIzaSyCNBjATkNzohTTAvfKlNoiWhNvd9rMZRuY",
  authDomain: "ai-web-17bcc.firebaseapp.com",
  projectId: "ai-web-17bcc",
  storageBucket: "ai-web-17bcc.firebasestorage.app",
  messagingSenderId: "604208085316",
  appId: "1:604208085316:web:f2b47f5110906962db3f11",
  measurementId: "G-32GZHBHET3"
};

const app = initializeApp(firebaseConfig);

export const auth = getAuth(app);
export const googleProvider = new GoogleAuthProvider();
export const db = getFirestore(app);

