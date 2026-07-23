// src/firebase.ts
import { initializeApp } from "firebase/app";
import { getDatabase } from "firebase/database";

const firebaseConfig = {
  apiKey: "AIzaSyAtLtMOSxyAERrkrOkP8JyEnHbx1E5m4Z0",
  authDomain: "aaravam-2025.firebaseapp.com",
  projectId: "aaravam-2025",
  storageBucket: "aaravam-2025.firebasestorage.app",
  messagingSenderId: "467988999591",
  appId: "1:467988999591:web:27324cd4da8dc881c5da82"
};

const app = initializeApp(firebaseConfig);
export const db = getDatabase(app);
