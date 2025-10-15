import { db } from "../firebase";
import { collection, addDoc, query, orderBy, onSnapshot, updateDoc, doc, deleteDoc } from "firebase/firestore";

const noticesRef = collection(db, "notices");

export const listenNotices = (callback: (data: any[]) => void) => {
  const q = query(noticesRef, orderBy("date", "desc"));
  const unsub = onSnapshot(q, (snapshot) => {
    const notices = snapshot.docs.map((d) => {
      const data = d.data() as any;
      // Normalize pinnedUntil to a Date object for consumers
      if (data.pinnedUntil) {
        try {
          data.pinnedUntil = new Date(data.pinnedUntil);
        } catch (e) {
          // if parsing fails, clear the field
          data.pinnedUntil = undefined;
        }
      }
      return { id: d.id, ...data };
    });
    callback(notices);
  });
  return unsub;
};

export const createNotice = async (notice: any) => {
  await addDoc(noticesRef, {
    ...notice,
    date: new Date().toISOString(),
    // ensure pinnedUntil is not accidentally stored as a Date object
    pinnedUntil: notice.pinnedUntil ? (typeof notice.pinnedUntil === 'string' ? notice.pinnedUntil : new Date(notice.pinnedUntil).toISOString()) : null,
    authorId: notice.authorId || null
  });
};

export const pinNotice = async (id: string, pinUntil: Date) => {
  const ref = doc(db, "notices", id);
  await updateDoc(ref, {
    pinned: true,
    // store as ISO string in Firestore
    pinnedUntil: pinUntil.toISOString(),
  });
};

export const unpinNotice = async (id: string) => {
  const ref = doc(db, "notices", id);
  await updateDoc(ref, {
    pinned: false,
    pinnedUntil: null,
  });
};

export const deleteNotice = async (id: string) => {
  const ref = doc(db, 'notices', id);
  await deleteDoc(ref);
};
