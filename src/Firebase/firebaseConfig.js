import { initializeApp } from "firebase/app";
import { getAuth, GoogleAuthProvider } from "firebase/auth";
import { getFirestore } from "firebase/firestore";

const firebaseConfig = {
    apiKey: "AIzaSyAbZbkOxBJ_3xF4ICABzu0Q5Oj5yRV6TV0",
    authDomain: "prestamo-chromebooks.firebaseapp.com",
    databaseURL: "https://prestamo-chromebooks-default-rtdb.firebaseio.com",
    projectId: "prestamo-chromebooks",
    storageBucket: "prestamo-chromebooks.firebasestorage.app",
    messagingSenderId: "183244816496",
    appId: "1:183244816496:web:6be75de88085590db674b5",
    measurementId: "G-GDY3NDBVKX"
};

const app = initializeApp(firebaseConfig);
export const auth = getAuth(app);
export const googleProvider = new GoogleAuthProvider();
export const db = getFirestore(app);

googleProvider.setCustomParameters({
  prompt: 'select_account'
});