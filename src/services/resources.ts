import { db } from "../firebase";
import { collection, addDoc, query, orderBy, onSnapshot, doc, deleteDoc, updateDoc } from "firebase/firestore";

const resourcesRef = collection(db, "resources");

export const listenResources = (callback: (data: any[]) => void) => {
  const q = query(resourcesRef, orderBy("uploadDate", "desc"));
  const unsub = onSnapshot(q, (snapshot) => {
    const items = snapshot.docs.map((d) => ({ id: d.id, ...d.data() }));
    callback(items);
  });
  return unsub;
};

export const createResource = async (resource: any) => {
  const ref = await addDoc(resourcesRef, {
    ...resource,
    uploadDate: new Date().toISOString(),
    authorId: resource.authorId || null
  });
  return ref.id;
};

export const deleteResource = async (id: string) => {
  const ref = doc(db, "resources", id);
  await deleteDoc(ref);
};

export const updateResource = async (id: string, data: Partial<any>) => {
  const ref = doc(db, "resources", id);
  await updateDoc(ref, data as any);
};

export default {};
