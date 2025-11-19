// Import the functions you need from the SDKs you need
import { initializeApp } from "firebase/app";
import { getAnalytics } from "firebase/analytics";
// TODO: Add SDKs for Firebase products that you want to use
// https://firebase.google.com/docs/web/setup#available-libraries

// Your web app's Firebase configuration
// For Firebase JS SDK v7.20.0 and later, measurementId is optional
const firebaseConfig = {
  apiKey: "AIzaSyBOql7cDWuxxV5jaQ4zznkvLKo6UIWbeBE",
  authDomain: "pokeapi-66e91.firebaseapp.com",
  projectId: "pokeapi-66e91",
  storageBucket: "pokeapi-66e91.firebasestorage.app",
  messagingSenderId: "430923728046",
  appId: "1:430923728046:web:1dbb26260a6bce947a193f",
  measurementId: "G-DJLCS6R1ZW"
};

// Initialize Firebase
const app = initializeApp(firebaseConfig);
const auth = getAuth(app);
const db = getFirestore(app);
export { auth, db };