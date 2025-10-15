/* Admin seeder using firebase-admin SDK

Usage:
  1. Place your service account JSON in the repo root as `serviceAccountKey.json` or set SERVICE_ACCOUNT_PATH env var.
  2. Run: npm i firebase-admin --save-dev
  3. Run: node scripts/seedFirestoreAdmin.cjs

This script will:
 - initialize firebase-admin with the service account
 - create/update user profiles in `users/`
 - set custom claims for demo users (role)
 - seed queries (and other collections if desired)
*/

const path = require('path');
const fs = require('fs');

// Attempt to load service account from env or default path
const svcPath = process.env.SERVICE_ACCOUNT_PATH || path.join(__dirname, '..', 'serviceAccountKey.json');
if (!fs.existsSync(svcPath)) {
  console.error('Service account file not found at', svcPath);
  console.error('Please place your service account JSON at the repo root named serviceAccountKey.json or set SERVICE_ACCOUNT_PATH');
  process.exit(1);
}

const admin = require('firebase-admin');

const serviceAccount = require(svcPath);

admin.initializeApp({
  credential: admin.credential.cert(serviceAccount)
});

const db = admin.firestore();

async function upsertUser(email, password, profile) {
  // Create or get user by email
  let uid;
  try {
    const userRecord = await admin.auth().getUserByEmail(email);
    uid = userRecord.uid;
    console.log('Found existing user', email, uid);
  } catch (e) {
    // create user
    const u = await admin.auth().createUser({ email, password });
    uid = u.uid;
    console.log('Created user', email, uid);
  }

  // Set custom claim (role)
  if (profile && profile.role) {
    await admin.auth().setCustomUserClaims(uid, { role: profile.role });
    console.log(`Set custom claim role=${profile.role} for ${email}`);
  }

  // Upsert profile document
  await db.collection('users').doc(uid).set({
    id: uid,
    sapid: profile.sapid,
    name: profile.name,
    role: profile.role,
    department: profile.department || null,
    year: profile.year || null,
    section: profile.section || null,
    rollNumber: profile.rollNumber || null,
    createdAt: new Date().toISOString()
  }, { merge: true });
  console.log('Upserted profile for', email);
  return uid;
}

(async () => {
  try {
    // demo accounts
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
        await upsertUser(email, d.password, d);
      } catch (e) {
        console.error('Failed to upsert user', email, e);
      }
    }

    // Seed queries collection (admin writes bypass rules)
    const queriesRef = db.collection('queries');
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
      await queriesRef.add(q);
      console.log('Seeded query:', q.title);
    }

    console.log('Admin seeding finished.');
    process.exit(0);
  } catch (e) {
    console.error('Admin seeder failed', e);
    process.exit(1);
  }
})();
