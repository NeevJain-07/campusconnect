/*
  Seed script for Firestore using the Firebase client SDK.
  Requirements:
  - Ensure .env.local contains VITE_FIREBASE_... config and FIREBASE_SEED_ADMIN_EMAIL (optional)
  - Enable Email/Password sign-in in Firebase Authentication
  Run: node scripts/seedFirestore.js
*/
require('dotenv').config();
const { initializeApp } = require('firebase/app');
const { getAuth, createUserWithEmailAndPassword, signInWithEmailAndPassword } = require('firebase/auth');
const { getFirestore, collection, addDoc, doc, setDoc } = require('firebase/firestore');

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

  const demos = [
    { sapid: 'STU001', password: 'password123', name: 'John Student', role: 'student', department: 'Computer Science', year: '2024', section: 'A', rollNumber: 'CS24001' },
    { sapid: 'STU002', password: 'password123', name: 'Emma Wilson', role: 'student', department: 'Computer Science', year: '2024', section: 'B', rollNumber: 'CS24002' },
    { sapid: 'FAC001', password: 'faculty123', name: 'Dr. Sarah Faculty', role: 'faculty', department: 'Computer Science' },
    { sapid: 'FAC002', password: 'faculty123', name: 'Dr. Michael Chen', role: 'faculty', department: 'Computer Science' },
    { sapid: 'ADM001', password: 'admin123', name: 'Alex Admin', role: 'admin', department: 'Computer Science', year: '2024', section: 'A' },
    { sapid: 'ADM002', password: 'admin123', name: 'Sarah Admin', role: 'admin', department: 'Computer Science', year: '2024', section: 'B' }
  ];

  for (const d of demos) {
    const email = `${d.sapid.toLowerCase()}@campus.local`;
    try {
      const userCred = await createUserWithEmailAndPassword(auth, email, d.password);
      const uid = userCred.user.uid;
      await setDoc(doc(db, 'users', uid), {
        id: uid,
        sapid: d.sapid,
        name: d.name,
        role: d.role,
        department: d.department || null,
        year: d.year || null,
        section: d.section || null,
        rollNumber: d.rollNumber || null,
        createdAt: new Date().toISOString()
      });
      console.log('Created user', d.sapid);
    } catch (e) {
      console.warn('User create failed (may exist):', d.sapid, e.message || e);
    }
  }

  // Seed notices collection
  const noticesRef = collection(db, 'notices');
  const sampleNotices = [
    { title: 'Welcome to New Semester', content: 'Welcome all students to the new academic semester. Please check your schedules and report any discrepancies.', author: 'Admin User', department: 'Administration', category: 'general', date: new Date().toISOString(), pinned: true, attachments: [], classTargets: [] },
    { title: 'Mid-term Examination Schedule', content: 'The mid-term examinations will begin from next Monday. Please prepare accordingly and check the timetable.', author: 'Dr. Sarah Faculty', department: 'Computer Science', category: 'exam', date: new Date().toISOString(), pinned: false, attachments: [], classTargets: [] }
  ];

  for (const n of sampleNotices) {
    try {
      await addDoc(noticesRef, n);
    } catch (e) { console.error('seed notice failed', e); }
  }

  // You can add more seeding for assignments/resources/notes similarly
  console.log('Seeding finished');
  process.exit(0);
})();
