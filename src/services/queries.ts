import { db } from '@/firebase';
import { collection, addDoc, query, orderBy, onSnapshot, doc, updateDoc, deleteDoc } from 'firebase/firestore';

const queriesRef = collection(db, 'queries');

export const listenQueries = (callback: (data: any[]) => void) => {
  const q = query(queriesRef, orderBy('timestamp', 'desc'));
  const unsub = onSnapshot(q, (snapshot) => {
    const items = snapshot.docs.map(d => ({ id: d.id, ...d.data() }));
    callback(items);
  });
  return unsub;
};

export const createQuery = async (queryData: any) => {
  const ref = await addDoc(queriesRef, {
    ...queryData,
    timestamp: new Date().toISOString(),
    replies: 0,
    likes: 0,
    solved: false,
    answers: [],
    likedBy: [],
    authorId: queryData.authorId || null
  });
  return ref.id;
};

export const updateQuery = async (id: string, data: Partial<any>) => {
  const ref = doc(db, 'queries', id);
  await updateDoc(ref, data as any);
};

export const deleteQuery = async (id: string) => {
  const ref = doc(db, 'queries', id);
  await deleteDoc(ref);
};

export default {};
