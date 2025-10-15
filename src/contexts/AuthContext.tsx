import React, { createContext, useContext, useState, useEffect, ReactNode } from 'react';
import { User, AuthState, UserRole } from '../types/auth';
import { auth, db } from '@/firebase';
import { signInWithEmailAndPassword, createUserWithEmailAndPassword, onAuthStateChanged, signOut } from 'firebase/auth';
import { doc, getDoc, setDoc } from 'firebase/firestore';

interface AuthContextType extends AuthState {
  login: (sapid: string, password: string) => Promise<void>;
  logout: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};

// Map sapid to an email for Firebase Auth (client-side only)
const sapidToEmail = (sapid: string) => `${sapid.toLowerCase()}@campus.local`;

export const AuthProvider: React.FC<{ children: ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    // Listen for Firebase Auth state changes
    const unsub = onAuthStateChanged(auth, async (fbUser) => {
      if (!fbUser) {
        setUser(null);
        setLoading(false);
        return;
      }

      // Load profile from Firestore (users/{uid})
      try {
        const ref = doc(db, 'users', fbUser.uid);
        const snap = await getDoc(ref);
        if (snap.exists()) {
          setUser(snap.data() as User);
        } else {
          // If no profile exists, create a fallback profile using email as sapid
          const sapid = fbUser.email?.split('@')[0].toUpperCase() || fbUser.uid;
          const profile: User = {
            id: fbUser.uid,
            sapid,
            name: fbUser.displayName || sapid,
            role: 'student',
            createdAt: new Date().toISOString()
          } as User;
          await setDoc(ref, profile);
          setUser(profile);
        }
      } catch (e) {
        console.error('Failed to load user profile', e);
      }

      setLoading(false);
    });

    return () => unsub();
  }, []);

  const login = async (sapid: string, password: string) => {
    setLoading(true);
    setError(null);

    const email = sapidToEmail(sapid);

    try {
      // Try sign-in
      await signInWithEmailAndPassword(auth, email, password);
    } catch (err) {
      // If sign-in fails, attempt to create a demo account (only if credentials match demo list)
      const validCredentials = [
        { sapid: 'STU001', password: 'password123', name: 'John Student', role: 'student' as UserRole, department: 'Computer Science', year: '2024', section: 'A', rollNumber: 'CS24001' },
        { sapid: 'STU002', password: 'password123', name: 'Emma Wilson', role: 'student' as UserRole, department: 'Computer Science', year: '2024', section: 'B', rollNumber: 'CS24002' },
        { sapid: 'FAC001', password: 'faculty123', name: 'Dr. Sarah Faculty', role: 'faculty' as UserRole, department: 'Computer Science' },
        { sapid: 'FAC002', password: 'faculty123', name: 'Dr. Michael Chen', role: 'faculty' as UserRole, department: 'Computer Science' },
        { sapid: 'ADM001', password: 'admin123', name: 'Alex Admin', role: 'admin' as UserRole, department: 'Computer Science', year: '2024', section: 'A' },
        { sapid: 'ADM002', password: 'admin123', name: 'Sarah Admin', role: 'admin' as UserRole, department: 'Computer Science', year: '2024', section: 'B' }
      ];

      const credential = validCredentials.find(c => c.sapid === sapid && c.password === password);
      if (!credential) {
        const errorMessage = err instanceof Error ? err.message : 'Invalid credentials';
        setError(errorMessage);
        setLoading(false);
        throw err;
      }

      // Create Firebase account for the demo user
      try {
        const createResult = await createUserWithEmailAndPassword(auth, email, password);
        const fbUser = createResult.user;

        // Save profile to Firestore
        const profile: User = {
          id: fbUser.uid,
          sapid: credential.sapid,
          name: credential.name,
          role: credential.role,
          department: credential.department,
          year: credential.year,
          section: credential.section,
          rollNumber: credential.rollNumber,
          createdAt: new Date().toISOString()
        } as User;

        await setDoc(doc(db, 'users', fbUser.uid), profile);
        setUser(profile);
      } catch (e) {
        const errorMessage = e instanceof Error ? e.message : 'Failed to create demo user';
        setError(errorMessage);
        setLoading(false);
        throw e;
      }
    } finally {
      setLoading(false);
    }
  };

  const logout = async () => {
    await signOut(auth);
    setUser(null);
  };

  return (
    <AuthContext.Provider value={{
      user,
      loading,
      error,
      login,
      logout
    }}>
      {children}
    </AuthContext.Provider>
  );
};