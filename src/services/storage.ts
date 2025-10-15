import { storage } from '@/firebase';
import { ref, uploadBytesResumable, getDownloadURL } from 'firebase/storage';

export const uploadFile = (file: File, pathPrefix = 'uploads') => {
  return new Promise<string>((resolve, reject) => {
    try {
      const fileRef = ref(storage, `${pathPrefix}/${Date.now()}_${file.name}`);
      const uploadTask = uploadBytesResumable(fileRef, file as any);

      uploadTask.on('state_changed',
        () => {},
        (error) => reject(error),
        async () => {
          const url = await getDownloadURL(uploadTask.snapshot.ref);
          resolve(url);
        }
      );
    } catch (e) {
      reject(e);
    }
  });
};

export default {};
