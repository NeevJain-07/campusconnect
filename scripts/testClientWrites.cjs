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

  const testUser = { email: 'fac001@campus.local', password: 'faculty123' };

  try {
    await signInWithEmailAndPassword(auth, testUser.email, testUser.password);
    console.log('Signed in as', testUser.email);
  } catch (e) {
    console.error('Sign-in failed', e.message || e);
    process.exit(1);
  }

  const attempts = [];

  // attempt notice create
  attempts.push((async () => {
    try {
      const noticesRef = collection(db, 'notices');
      const docRef = await addDoc(noticesRef, {
        title: 'Test notice from script',
        content: 'This is a test notice',
        author: 'Script Tester',
        department: 'Testing',
        category: 'general',
        date: new Date().toISOString(),
        pinned: false,
        attachments: [],
        classTargets: []
      });
      console.log('notice created', docRef.id);
    } catch (e) {
      console.error('notice create failed', e.code || e.message || e);
    }
  })());

  // attempt query create
  attempts.push((async () => {
    try {
      const queriesRef = collection(db, 'queries');
      const docRef = await addDoc(queriesRef, {
        title: 'Test query from script',
        content: 'Can I write queries from client script?',
        author: 'Script Tester',
        authorClass: 'A',
        subject: 'Testing',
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
  })());

  // attempt resource create
  attempts.push((async () => {
    try {
      const resourcesRef = collection(db, 'resources');
      const docRef = await addDoc(resourcesRef, {
        title: 'Script Resource',
        description: 'Uploaded by script',
        type: 'pdf',
        subject: 'Testing',
        uploadedBy: 'Script Tester',
        uploadDate: new Date().toISOString(),
        size: '0 KB',
        downloads: 0,
        likes: 0,
        tags: [],
        favorited: false,
        classTargets: []
      });
      console.log('resource created', docRef.id);
    } catch (e) {
      console.error('resource create failed', e.code || e.message || e);
    }
  })());

  await Promise.all(attempts);
  process.exit(0);
})();
