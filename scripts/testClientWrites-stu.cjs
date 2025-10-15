require('dotenv').config({ path: '.env.local' });
const { initializeApp } = require('firebase/app');
const { getAuth, signInWithEmailAndPassword } = require('firebase/auth');
const { getFirestore, collection, addDoc } = require('firebase/firestore');

const firebaseConfig = {
  apiKey: process.env.VITE_FIREBASE_API_KEY,
  authDomain: process.env.VITE_FIREBASE_AUTH_DOMAIN,
  projectId: process.env.VITE_FIREBASE_PROJECT_ID,
  storageBucket: process.env.VITE_FIREBASE_STORAGE_BUCKET,
  messagingSenderId: process.env.VITE_FIREBASE_MESSAGING_SENDER_ID,
  appId: process.env.VITE_FIREBASE_APP_ID,
};

(async () => {
  const app = initializeApp(firebaseConfig);
  const auth = getAuth(app);
  const db = getFirestore(app);

  const testUser = { email: 'STU001@campus.local'.toLowerCase(), password: 'password123' };

  try {
    await signInWithEmailAndPassword(auth, testUser.email, testUser.password);
    console.log('Signed in as', testUser.email);
  } catch (e) {
    console.error('Sign-in failed', e.message || e);
    process.exit(1);
  }

  try {
    const queriesRef = collection(db, 'queries');
    const docRef = await addDoc(queriesRef, {
      title: 'Student posted query',
      content: 'This query is posted by STU001 for testing',
      author: 'John Student',
      authorClass: 'Computer Science-2024-A',
      subject: 'Test Student Query',
      replies: 0,
      likes: 0,
      solved: false,
      timestamp: new Date().toISOString(),
      answers: [],
      likedBy: []
    });
    console.log('query created', docRef.id);
  } catch (e) {
    console.error('query create failed', e.code || e.message || e);
  }

  process.exit(0);
})();