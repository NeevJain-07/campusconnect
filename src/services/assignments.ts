import { db } from "../firebase";
import { collection, addDoc, query, orderBy, onSnapshot, doc, deleteDoc, updateDoc } from "firebase/firestore";

const assignmentsRef = collection(db, "assignments");

export const listenAssignments = (callback: (data: any[]) => void) => {
  const q = query(assignmentsRef, orderBy("timestamp", "desc"));
  const unsub = onSnapshot(q, (snapshot) => {
    const items = snapshot.docs.map((d) => ({ id: d.id, ...d.data() }));
    callback(items);
  });
  return unsub;
};

export const createAssignment = async (assignment: any) => {
  const ref = await addDoc(assignmentsRef, {
    ...assignment,
    timestamp: new Date().toISOString(),
    authorId: assignment.authorId || null
  });
  return ref.id;
};

export const deleteAssignment = async (id: string) => {
  const ref = doc(db, "assignments", id);
  await deleteDoc(ref);
};

export const updateAssignment = async (id: string, data: Partial<any>) => {
  const ref = doc(db, "assignments", id);
  await updateDoc(ref, data as any);
};

export default {};
