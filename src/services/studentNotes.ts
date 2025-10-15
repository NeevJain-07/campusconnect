import { db } from "../firebase";
import { collection, addDoc, query, orderBy, onSnapshot, doc, deleteDoc } from "firebase/firestore";

const notesRef = collection(db, "studentNotes");

export const listenStudentNotes = (callback: (data: any[]) => void) => {
  const q = query(notesRef, orderBy("timestamp", "desc"));
  const unsub = onSnapshot(q, (snapshot) => {
    const items = snapshot.docs.map((d) => ({ id: d.id, ...d.data() }));
    callback(items);
  });
  return unsub;
};

export const createStudentNote = async (note: any) => {
  await addDoc(notesRef, {
    ...note,
    timestamp: new Date().toISOString(),
    authorId: note.authorId || null
  });
};

export const deleteStudentNote = async (id: string) => {
  const ref = doc(db, "studentNotes", id);
  await deleteDoc(ref);
};

export default {};
