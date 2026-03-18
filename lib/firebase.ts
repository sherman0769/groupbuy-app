import { initializeApp } from "firebase/app";
import { getFirestore } from "firebase/firestore";

const firebaseConfig = {
  apiKey: "AIzaSyCfX8cQT9MG3jCBjMp6RPOKbPNy7CEffrk",
  authDomain: "jinyan-groupbuy.firebaseapp.com",
  projectId: "jinyan-groupbuy",
  storageBucket: "jinyan-groupbuy.firebasestorage.app",
  messagingSenderId: "183794213494",
  appId: "1:183794213494:web:0ba132920c702797b8f557",
};

const app = initializeApp(firebaseConfig);
export const db = getFirestore(app);