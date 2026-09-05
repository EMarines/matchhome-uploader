import { initializeApp } from 'firebase/app';
import { getFirestore, collection, getDocs, doc, setDoc } from 'firebase/firestore';

const devConfig = {
  apiKey: "AIzaSyCkuw82zTqtiPDp3eS2qwGr8UUQFDBBglM",
  authDomain: "curso-svelte-58c5d.firebaseapp.com",
  projectId: "curso-svelte-58c5d",
  storageBucket: "curso-svelte-58c5d.appspot.com",
  messagingSenderId: "1067367490239",
  appId: "1:1067367490239:web:8a8aeae384fa8319515c0a"
};

async function testDev() {
  console.log("Probando lectura en curso-svelte-58c5d...");
  const devApp = initializeApp(devConfig, 'test-dev');
  const devDb = getFirestore(devApp);
  const snap = await getDocs(collection(devDb, 'properties'));
  console.log(`✅ Conexión exitosa a curso-svelte-58c5d: ${snap.size} propiedades encontradas.`);
  
  console.log("Probando escritura de test doc...");
  await setDoc(doc(devDb, 'properties', '_test_ping'), { ping: true, time: new Date().toISOString() });
  console.log("✅ Escritura exitosa en curso-svelte-58c5d!");
  process.exit(0);
}

testDev().catch(err => {
  console.error("❌ Error en curso-svelte-58c5d:", err);
  process.exit(1);
});
