import { initializeApp } from "firebase/app";
import { getAuth } from "firebase/auth";
import { getFirestore } from "firebase/firestore";

const firebaseConfig = {
  apiKey: "AIzaSyC_CuFnd0BvRBKb23bDJTvOVCfa80epJZ0",
  authDomain: "ice-team-awards.firebaseapp.com",
  projectId: "ice-team-awards",
  storageBucket: "ice-team-awards.firebasestorage.app",
  messagingSenderId: "602468905650",
  appId: "1:602468905650:web:742d795e97e19942f20fab"
};

const app = initializeApp(firebaseConfig);
export const auth = getAuth(app);
export const db = getFirestore(app);