const admin = require('firebase-admin');
const path = require('path');
const fs = require('fs');
const svcPath = process.env.SERVICE_ACCOUNT_PATH || path.join(__dirname, '..', 'serviceAccountKey.json');
if (!fs.existsSync(svcPath)) { console.error('service account not found at', svcPath); process.exit(1); }
const serviceAccount = require(svcPath);
admin.initializeApp({ credential: admin.credential.cert(serviceAccount) });
const db = admin.firestore();

(async () => {
  try {
    const snap = await db.collection('queries').get();
    console.log('queries count (admin):', snap.size);
    snap.forEach(d => console.log(d.id, d.data()));
  } catch (e) {
    console.error('admin read failed', e);
  }
})();
