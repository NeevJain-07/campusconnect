require('dotenv').config({ path: '.env.local' });
const { initializeApp } = require('firebase/app');
const { getFirestore, collection, getDocs, query, limit } = require('firebase/firestore');
const { getAuth, signInWithEmailAndPassword } = require('firebase/auth');

const firebaseConfig = {
  apiKey: process.env.VITE_FIREBASE_API_KEY,
  authDomain: process.env.VITE_FIREBASE_AUTH_DOMAIN,
  projectId: process.env.VITE_FIREBASE_PROJECT_ID,
  storageBucket: process.env.VITE_FIREBASE_STORAGE_BUCKET,
  messagingSenderId: process.env.VITE_FIREBASE_MESSAGING_SENDER_ID,
  appId: process.env.VITE_FIREBASE_APP_ID,
};

(async () => {
  try {
    const app = initializeApp(firebaseConfig);
    const db = getFirestore(app);
    const auth = getAuth(app);

    // Sign in as a seeded demo user to allow reads under security rules
    try {
      await signInWithEmailAndPassword(auth, 'stu001@campus.local', 'password123');
      console.log('Signed in as stu001 for read checks');
    } catch (e) {
      console.warn('Could not sign in as stu001 for checks', e.message || e);
    }

    // Also attempt admin sign-in to compare permissions
    let adminSigned = false;
    try {
      await signInWithEmailAndPassword(auth, 'adm001@campus.local', 'admin123');
      console.log('Signed in as adm001 for read checks');
      adminSigned = true;
    } catch (e) {
      console.warn('Could not sign in as adm001 for checks', e.message || e);
    }

    const colNames = ['users','notices','assignments','resources','studentNotes','queries'];
    for (const name of colNames) {
      try {
        const col = collection(db, name);
        const snap = await getDocs(col);
        console.log(`${name}: ${snap.size} documents`);
        const q = query(col, limit(1));
        const sample = await getDocs(q);
        sample.forEach(d => console.log(`  sample ${name} doc id=${d.id}`, d.data()));
      } catch (colErr) {
        console.error(`Error reading collection ${name}:`, colErr.message || colErr);
        if (name === 'queries') {
          // try with admin sign-in if available
          if (!adminSigned) {
            try {
              await signInWithEmailAndPassword(auth, 'adm001@campus.local', 'admin123');
              console.log('Retrying queries read as adm001');
              const col = collection(db, 'queries');
              const snap = await getDocs(col);
              console.log(`queries (adm) : ${snap.size} documents`);
            } catch (admErr) {
              console.error('Admin read retry for queries failed:', admErr.message || admErr);
            }
          }
        }
      }
    }
  } catch (e) {
    console.error('check failed', e);
    process.exit(1);
  }
  process.exit(0);
})();
