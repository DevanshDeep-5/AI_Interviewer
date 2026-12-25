
import { initializeApp } from "firebase/app";
import {getAuth, GoogleAuthProvider} from "firebase/auth"
const firebaseConfig = {
  apiKey: import.meta.env.VITE_FIREBASE_APIKEY,
  authDomain: "fir-interview-4e0c6.firebaseapp.com",
  projectId: "fir-interview-4e0c6",
  storageBucket: "fir-interview-4e0c6.firebasestorage.app",
  messagingSenderId: "333036782956",
  appId: "1:333036782956:web:93d2ed18b6a4da9f0b5f49"
};


const app = initializeApp(firebaseConfig);

const auth = getAuth(app)

const provider = new GoogleAuthProvider()

export {auth , provider}