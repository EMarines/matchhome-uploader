import { initializeApp } from 'firebase/app';
import { getFirestore, collection, getDocs, doc, setDoc, deleteDoc } from 'firebase/firestore';

const prodConfig = {
  apiKey: "AIzaSyCPSB4ynujCJ7B8TFmJQFEiXSj3LpGzE9A",
  authDomain: "matchhome-crm-46de4.firebaseapp.com",
  projectId: "matchhome-crm-46de4",
  storageBucket: "matchhome-crm-46de4.firebasestorage.app",
  messagingSenderId: "73269189317",
  appId: "1:73269189317:web:f90e43bb2806b813ddaeac"
};

const devConfig = {
  apiKey: "AIzaSyCkuw82zTqtiPDp3eS2qwGr8UUQFDBBglM",
  authDomain: "curso-svelte-58c5d.firebaseapp.com",
  projectId: "curso-svelte-58c5d",
  storageBucket: "curso-svelte-58c5d.appspot.com",
  messagingSenderId: "1067367490239",
  appId: "1:1067367490239:web:8a8aeae384fa8319515c0a"
};

async function run() {
  console.log("==================================================");
  console.log("🔄 INICIANDO ESPEJO DE PROPIEDADES (PROD ➔ SANDBOX)");
  console.log("==================================================");
  console.log(`📡 Origen (PRODUCCIÓN): ${prodConfig.projectId}`);
  console.log(`📡 Destino (SANDBOX):    ${devConfig.projectId}\n`);

  const prodApp = initializeApp(prodConfig, 'prod');
  const devApp = initializeApp(devConfig, 'dev');

  const prodDb = getFirestore(prodApp);
  const devDb = getFirestore(devApp);

  console.log("📥 Leyendo propiedades desde Producción...");
  const prodSnap = await getDocs(collection(prodDb, 'properties'));
  console.log(`✅ Se encontraron ${prodSnap.size} propiedades en Producción.`);

  if (prodSnap.empty) {
    console.log("⚠️ No hay propiedades en Producción para clonar.");
    process.exit(0);
  }

  console.log("\n🚀 Copiando propiedades al Sandbox...");
  let copied = 0;
  let errors = 0;

  for (const d of prodSnap.docs) {
    const data = d.data();
    const docId = d.id;
    try {
      await setDoc(doc(devDb, 'properties', docId), data);
      copied++;
      if (copied % 10 === 0 || copied === prodSnap.size) {
        process.stdout.write(`   Copiadas: ${copied}/${prodSnap.size} (Última: ${data.clavePropiedad || data.public_id || docId})\r`);
      }
    } catch (err) {
      console.error(`\n❌ Error copiando doc ${docId}:`, err.message);
      errors++;
    }
  }

  console.log(`\n\n🎉 ¡ESPEJO COMPLETADO!`);
  console.log(`   Total copiadas: ${copied}`);
  console.log(`   Errores:        ${errors}`);
  console.log(`   Base Sandbox (${devConfig.projectId}) ahora tiene inventario idéntico a Producción.\n`);

  process.exit(0);
}

run().catch(err => {
  console.error("❌ Error fatal en el proceso de espejo:", err);
  process.exit(1);
});
