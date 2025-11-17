import React, { createContext, useContext, useState, ReactNode, useEffect } from 'react';
import { useAuth } from './AuthContext';
import { listenNotices, createNotice as firebaseCreateNotice, pinNotice as firebasePinNotice, unpinNotice as firebaseUnpinNotice, deleteNotice as firebaseDeleteNotice } from '@/services/notices';
import { listenAssignments, createAssignment as firebaseCreateAssignment, deleteAssignment as firebaseDeleteAssignment } from '@/services/assignments';
import { listenResources, createResource as firebaseCreateResource, deleteResource as firebaseDeleteResource } from '@/services/resources';
import { listenStudentNotes, createStudentNote as firebaseCreateStudentNote } from '@/services/studentNotes';

export interface Assignment {
  id: string;
  title: string;
  description: string;
  subject: string;
  dueDate: string;
  author: string;
  authorRole: 'faculty' | 'admin';
  timestamp: string;
  attachments: string[];
  classTargets: string[];
}

export interface Notice {
  id: string;
  title: string;
  content: string;
  author: string;
  department: string;
  subject?: string;
  category: 'general' | 'exam' | 'urgent';
  date: string;
  pinned: boolean;
  pinnedUntil?: Date;
  authorId?: string | null;
  attachments: string[];
  classTargets: string[]; // Added class targeting for notices
}

export interface Resource {
  id: string;
  title: string;
  description: string;
  type: 'pdf' | 'ppt' | 'doc' | 'video' | 'image' | 'other';
  subject: string;
  uploadedBy: string;
  uploadDate: string;
  size: string;
  downloads: number;
  likes: number;
  tags: string[];
  favorited: boolean;
  classTargets: string[]; // Added class targeting for resources
}

export interface StudentNote {
  id: string;
  studentId: string;
  note: string;
  author: string;
  authorId?: string | null;
  timestamp: string;
}

interface AppContextType {
  assignments: Assignment[];
  notices: Notice[];
  resources: Resource[];
  studentNotes: StudentNote[];
  // Filtered data based on user role and class
  getFilteredAssignments: () => Assignment[];
  getFilteredNotices: () => Notice[];
  getFilteredResources: () => Resource[];
  addAssignment: (assignment: Omit<Assignment, 'id' | 'timestamp'>) => Promise<string>;
  addNotice: (notice: Omit<Notice, 'id' | 'date'>) => Promise<void>;
  toggleResourceFavorite: (resourceId: string) => void;
  addStudentNote: (note: Omit<StudentNote, 'id' | 'timestamp'>) => Promise<void>;
  getStudentNotes: (studentId: string, facultyName?: string) => StudentNote[];
  pinNotice: (noticeId: string, pinUntil: Date) => Promise<void>;
  unpinNotice: (noticeId: string) => Promise<void>;
  deleteAssignment: (assignmentId: string) => Promise<void>;
  deleteResource: (resourceId: string) => Promise<void>;
  deleteNotice: (noticeId: string) => Promise<void>;
}

const AppContext = createContext<AppContextType | undefined>(undefined);

export const useApp = () => {
  const context = useContext(AppContext);
  if (!context) {
    throw new Error('useApp must be used within an AppProvider');
  }
  return context;
};

export const AppProvider: React.FC<{ children: ReactNode }> = ({ children }) => {
  const { user } = useAuth();
  
  // Initialize empty state; will be filled from Firestore listeners
  const [assignments, setAssignments] = useState<Assignment[]>([]);

  const [notices, setNotices] = useState<Notice[]>([]);

  const [resources, setResources] = useState<Resource[]>([]);

  const [studentNotes, setStudentNotes] = useState<StudentNote[]>([]);

  // Subscribe to Firestore collections to keep app state in sync in real-time
  useEffect(() => {
    // Only subscribe when user is available (authenticated) to satisfy security rules
    if (!user) {
      // clear local state when logged out
      setNotices([]);
      setAssignments([]);
      setResources([]);
      setStudentNotes([]);
      return;
    }

    const unsubNotices = listenNotices((data) => setNotices(data as Notice[]));
    const unsubAssignments = listenAssignments((data) => setAssignments(data as Assignment[]));
    const unsubResources = listenResources((data) => setResources(data as Resource[]));
    const unsubNotes = listenStudentNotes((data) => setStudentNotes(data as StudentNote[]));

    return () => {
      try { unsubNotices(); } catch (e) {}
      try { unsubAssignments(); } catch (e) {}
      try { unsubResources(); } catch (e) {}
      try { unsubNotes(); } catch (e) {}
    };
  }, [user]);

  const addAssignment = (newAssignment: Omit<Assignment, 'id' | 'timestamp'>) => {
    // Persist to Firestore
    return firebaseCreateAssignment(newAssignment).catch((e) => {
      console.error('create assignment failed', e);
      throw e;
    });
  };

  const addNotice = (newNotice: Omit<Notice, 'id' | 'date'>) => {
    return firebaseCreateNotice(newNotice).catch((e) => {
      console.error('create notice failed', e);
      throw e;
    });
  };

  const toggleResourceFavorite = (resourceId: string) => {
    // Local toggle; persisting favorites per-user would require a separate Firestore collection.
    setResources(prev => prev.map(resource => 
      resource.id === resourceId 
        ? { ...resource, favorited: !resource.favorited }
        : resource
    ));
  };

  const addStudentNote = (newNote: Omit<StudentNote, 'id' | 'timestamp'>) => {
    return firebaseCreateStudentNote(newNote).catch((e) => {
      console.error('create student note failed', e);
      throw e;
    });
  };

  const getStudentNotes = (studentId: string, facultyName?: string) => {
    let notes = studentNotes.filter(note => note.studentId === studentId);
    if (facultyName) {
      notes = notes.filter(note => note.author === facultyName);
    }
    return notes;
  };

  const pinNotice = (noticeId: string, pinUntil: Date) => {
    return firebasePinNotice(noticeId, pinUntil).catch((e) => {
      console.error('pin notice failed', e);
      throw e;
    });
  };

  const unpinNotice = (noticeId: string) => {
    return firebaseUnpinNotice(noticeId).catch((e) => {
      console.error('unpin notice failed', e);
      throw e;
    });
  };

  const deleteAssignment = (assignmentId: string) => {
    return firebaseDeleteAssignment(assignmentId).catch((e) => {
      console.error('delete assignment failed', e);
      throw e;
    });
  };

  const deleteResource = (resourceId: string) => {
    return firebaseDeleteResource(resourceId).catch((e) => {
      console.error('delete resource failed', e);
      throw e;
    });
  };

  // deleteNotice already implemented above

  const deleteNotice = (noticeId: string) => {
    return firebaseDeleteNotice(noticeId).catch((e) => {
      console.error('delete notice failed', e);
      throw e;
    });
  };

  // Role-based filtering functions
  const getFilteredAssignments = () => {
    if (!user) return assignments;
    
    const userClass = `${user.department}-${user.year}-${user.section}`;
    
    if (user.role === 'student' || user.role === 'admin') {
      // Students and student admins see only assignments for their class + general ones
      return assignments.filter(assignment => 
        assignment.classTargets.includes(userClass) || 
        assignment.classTargets.length === 0 ||
        assignment.classTargets.some(target => target.includes('general'))
      );
    } else if (user.role === 'faculty') {
      // Faculty can see all assignments but prioritize ones they created
      return assignments;
    }
    
    return assignments;
  };

  const getFilteredNotices = () => {
    if (!user) return notices;
    
    const userClass = `${user.department}-${user.year}-${user.section}`;
    
    if (user.role === 'student' || user.role === 'admin') {
      // Students and student admins see general notices + their class-specific notices
      return notices.filter(notice => 
        notice.classTargets.length === 0 || // General notices (no class targeting)
        notice.classTargets.includes(userClass) // Their specific class
      );
    } else if (user.role === 'faculty') {
      // Faculty can see all notices
      return notices;
    }
    
    return notices;
  };

  const getFilteredResources = () => {
    if (!user) return resources;
    
    const userClass = `${user.department}-${user.year}-${user.section}`;
    
    if (user.role === 'student' || user.role === 'admin') {
      // Students and student admins see general resources + their class-specific resources
      return resources.filter(resource => 
        resource.classTargets.length === 0 || // General resources (no class targeting)
        resource.classTargets.includes(userClass) // Their specific class
      );
    } else if (user.role === 'faculty') {
      // Faculty can see all resources
      return resources;
    }
    
    return resources;
  };

  // Auto-unpin expired notices
  useEffect(() => {
    const checkExpiredPins = () => {
      const now = new Date();
      setNotices(prev => prev.map(notice => {
        if (notice.pinned && notice.pinnedUntil && now >= notice.pinnedUntil) {
          return { ...notice, pinned: false, pinnedUntil: undefined };
        }
        return notice;
      }));
    };

    const interval = setInterval(checkExpiredPins, 60000); // Check every minute
    return () => clearInterval(interval);
  }, []);


  return (
    <AppContext.Provider value={{
      assignments,
      notices,
      resources,
      studentNotes,
      getFilteredAssignments,
      getFilteredNotices,
      getFilteredResources,
      addAssignment,
      addNotice,
      toggleResourceFavorite,
      addStudentNote,
      getStudentNotes,
      pinNotice,
      unpinNotice,
  deleteAssignment,
  deleteResource,
  deleteNotice
    }}>
      {children}
    </AppContext.Provider>
  );
};