import { initializeApp } from "firebase/app";
import { getAnalytics } from "firebase/analytics";
import { getAuth } from "firebase/auth";
import { getDatabase } from "firebase/database";
import { getFirestore } from "firebase/firestore";

// Your web app's Firebase configuration
const firebaseConfig = {
    apiKey: "AIzaSyDKIoalkc5zFpO7Jqwg35qs3fmUBYrvFMY",
    authDomain: "illusion-777.firebaseapp.com",
    projectId: "illusion-777",
    storageBucket: "illusion-777.firebasestorage.app",
    messagingSenderId: "859511435431",
    appId: "1:859511435431:web:2e64e4fdc4e937f2fbeb82",
    measurementId: "G-STFSY5MQ7N"
};

// Initialize Firebase
const app = initializeApp(firebaseConfig);
const analytics = getAnalytics(app);
const auth = getAuth(app);
const database = getDatabase(app);
const firestore = getFirestore(app);

export { app, analytics, auth, database, firestore };
