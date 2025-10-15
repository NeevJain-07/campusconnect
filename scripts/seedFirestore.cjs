require('dotenv').config({ path: '.env.local' });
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

  // Ensure we are authenticated for Firestore writes. For each demo user, sign in (or create+sign-in)
  for (const d of demos) {
    const email = `${d.sapid.toLowerCase()}@campus.local`;
    try {
      // Try to sign in first (covers already-existing users)
      await signInWithEmailAndPassword(auth, email, d.password);
      const current = auth.currentUser;
      if (current) {
        const uid = current.uid;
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
        console.log('Signed in and updated profile for', d.sapid);
      }
    } catch (signInErr) {
      // If sign-in fails because user doesn't exist, create then sign-in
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
      } catch (createErr) {
        console.warn('User create/sign-in failed for', d.sapid, createErr.message || createErr);
      }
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

  // Seed assignments
  const assignmentsRef = collection(db, 'assignments');
  const sampleAssignments = [
    {
      title: 'Data Structures Project',
      description: 'Implement a binary search tree with insertion, deletion, and traversal operations.',
      subject: 'Computer Science',
      dueDate: '2024-09-15T23:59:59Z',
      author: 'Dr. Sarah Faculty',
      authorRole: 'faculty',
      timestamp: new Date().toISOString(),
      attachments: [],
      classTargets: ['Computer Science-2024-A']
    },
    {
      title: 'Algorithm Analysis Report',
      description: 'Analyze the time complexity of sorting algorithms and write a comprehensive report.',
      subject: 'Computer Science',
      dueDate: '2024-09-10T23:59:59Z',
      author: 'Dr. Sarah Faculty',
      authorRole: 'faculty',
      timestamp: new Date().toISOString(),
      attachments: [],
      classTargets: ['Computer Science-2024-A']
    },
    {
      title: 'Database Design Project',
      description: 'Design and implement a complete database system for a library management system.',
      subject: 'Database Management',
      dueDate: '2024-09-20T23:59:59Z',
      author: 'Dr. Michael Chen',
      authorRole: 'faculty',
      timestamp: new Date().toISOString(),
      attachments: [],
      classTargets: ['Computer Science-2024-B']
    },
    {
      title: 'Operating Systems Lab',
      description: 'Complete the process scheduling simulation lab assignment.',
      subject: 'Operating Systems',
      dueDate: '2024-09-12T23:59:59Z',
      author: 'Dr. Michael Chen',
      authorRole: 'faculty',
      timestamp: new Date().toISOString(),
      attachments: [],
      classTargets: ['Computer Science-2024-A', 'Computer Science-2024-B']
    }
  ];

  for (const a of sampleAssignments) {
    try { await addDoc(assignmentsRef, a); } catch (e) { console.error('seed assignment failed', e); }
  }

  // Seed resources
  const resourcesRef = collection(db, 'resources');
  const sampleResources = [
    {
      title: 'Introduction to Algorithms PDF',
      description: 'Comprehensive guide to algorithms and data structures',
      type: 'pdf',
      subject: 'Computer Science',
      uploadedBy: 'Dr. Sarah Faculty',
      uploadDate: new Date().toISOString(),
      size: '2.5 MB',
      downloads: 45,
      likes: 12,
      tags: ['algorithms', 'data-structures', 'programming'],
      favorited: false,
      classTargets: ['Computer Science-2024-A']
    },
    {
      title: 'Database Design Tutorial',
      description: 'Step-by-step tutorial on database design principles',
      type: 'video',
      subject: 'Computer Science',
      uploadedBy: 'Dr. Sarah Faculty',
      uploadDate: new Date().toISOString(),
      size: '150 MB',
      downloads: 28,
      likes: 8,
      tags: ['database', 'sql', 'design'],
      favorited: false,
      classTargets: []
    },
    {
      title: 'Operating Systems Concepts',
      description: 'Complete notes on operating system fundamentals and concepts',
      type: 'pdf',
      subject: 'Operating Systems',
      uploadedBy: 'Dr. Michael Chen',
      uploadDate: new Date().toISOString(),
      size: '3.2 MB',
      downloads: 62,
      likes: 18,
      tags: ['os', 'processes', 'memory-management'],
      favorited: false,
      classTargets: ['Computer Science-2024-B']
    },
    {
      title: 'Data Structures Implementation Guide',
      description: 'Code examples and implementations of common data structures',
      type: 'doc',
      subject: 'Data Structures',
      uploadedBy: 'Dr. Sarah Faculty',
      uploadDate: new Date().toISOString(),
      size: '1.8 MB',
      downloads: 39,
      likes: 15,
      tags: ['data-structures', 'implementation', 'code'],
      favorited: false,
      classTargets: ['Computer Science-2024-A', 'Computer Science-2024-B']
    }
  ];

  for (const r of sampleResources) {
    try { await addDoc(resourcesRef, r); } catch (e) { console.error('seed resource failed', e); }
  }

  // Seed student notes
  const notesRef2 = collection(db, 'studentNotes');
  const sampleStudentNotes = [
    { studentId: 'STU001', note: 'Student shows excellent progress in data structures concepts.', author: 'Dr. Sarah Faculty', timestamp: new Date().toISOString() }
  ];
  for (const s of sampleStudentNotes) {
    try { await addDoc(notesRef2, s); } catch (e) { console.error('seed student note failed', e); }
  }

  // Seed queries (query forum)
  try {
    const queriesRef = collection(db, 'queries');
    const sampleQueries = [
      {
        title: 'How to approach binary tree traversals?',
        content: 'I am confused about inorder vs preorder vs postorder traversal. Examples would help.',
        author: 'John Student',
        authorClass: 'A',
        subject: 'Data Structures',
        replies: 1,
        likes: 2,
        solved: false,
        timestamp: new Date().toISOString(),
        answers: [
          { id: 'a1', content: 'Start by thinking about root-left-right for preorder.', author: 'Dr. Sarah Faculty', authorRole: 'faculty', timestamp: new Date().toISOString(), isAccepted: false }
        ],
        likedBy: []
      },
      {
        title: 'Difference between INNER and LEFT JOIN',
        content: 'Can someone explain with examples when to use INNER vs LEFT JOIN?',
        author: 'Emma Wilson',
        authorClass: 'B',
        subject: 'Database Management',
        replies: 1,
        likes: 5,
        solved: true,
        timestamp: new Date().toISOString(),
        answers: [
          { id: 'a2', content: 'INNER JOIN returns only matching rows, LEFT JOIN returns all left rows and matching right rows.', author: 'Dr. Sarah Faculty', authorRole: 'faculty', timestamp: new Date().toISOString(), isAccepted: true }
        ],
        likedBy: []
      }
    ];

    for (const q of sampleQueries) {
      try { await addDoc(queriesRef, q); } catch (e) { console.error('seed query failed', e); }
    }
  } catch (e) {
    console.error('queries seeding block failed', e);
  }

  console.log('Seeding finished');
  process.exit(0);
})();
