import React, { createContext, useContext, useState, ReactNode, useEffect } from 'react';
import { useAuth } from './AuthContext';
import { listenQueries, createQuery as firebaseCreateQuery, updateQuery as firebaseUpdateQuery, deleteQuery as firebaseDeleteQuery } from '@/services/queries';

export interface Answer {
  id: string;
  content: string;
  author: string;
  authorRole: 'student' | 'faculty' | 'admin';
  timestamp: string;
  isAccepted?: boolean;
}

export interface Query {
  id: string;
  title: string;
  content: string;
  author: string;
  authorClass: string;
  authorId?: string | null;
  subject: string;
  replies: number;
  likes: number;
  solved: boolean;
  timestamp: string;
  answers: Answer[];
  likedBy: string[];
}

interface QueryContextType {
  queries: Query[];
  filteredQueries: Query[];
  addQuery: (query: Omit<Query, 'id' | 'replies' | 'likes' | 'solved' | 'timestamp' | 'answers' | 'likedBy' | 'authorClass'>) => Promise<string | undefined>;
  addAnswer: (queryId: string, answer: Omit<Answer, 'id' | 'timestamp'>) => void;
  likeQuery: (queryId: string, userId: string) => void;
  markAnswerAsAccepted: (queryId: string, answerId: string) => void;
  deleteQuery: (queryId: string) => void;
}

const QueryContext = createContext<QueryContextType | undefined>(undefined);

export const useQuery = () => {
  const context = useContext(QueryContext);
  if (!context) {
    throw new Error('useQuery must be used within a QueryProvider');
  }
  return context;
};

export const QueryProvider: React.FC<{ children: ReactNode }> = ({ children }) => {
  const { user } = useAuth();
  const [queries, setQueries] = useState<Query[]>([]);

  // Subscribe to Firestore queries collection and re-subscribe when auth changes.
  useEffect(() => {
    // If not signed in, clear queries and don't attach listener (listener must be created with auth)
    if (!user) {
      setQueries([]);
      return;
    }

    const unsub = listenQueries((data) => {
      // map Firestore data to Query type safely
      const mapped = data.map((d: any) => ({
        ...d,
        answers: d.answers || [],
        likedBy: d.likedBy || [],
        replies: d.replies || (d.answers ? d.answers.length : 0),
      }));
      setQueries(mapped);
    });

    return () => {
      try { unsub(); } catch (e) {}
    };
  }, [user]);

  // Filter queries based on user's class
  const userClass = user ? `${user.department || ''}-${user.year || ''}-${user.section || ''}` : '';

  // If there's no authenticated user, return an empty list
  const filteredQueries = !user
    ? []
    : queries.filter(query => {
        // Faculty can see all queries
        if (user.role === 'faculty') return true;

        // Students and admins can only see queries from their own class.
        // Accept both legacy short-format authorClass (e.g. 'A') and new full-format (e.g. 'Computer Science-2024-A').
        if (user.role === 'student' || user.role === 'admin') {
          const section = user.section || '';
          const matchesSection = query.authorClass === section;
          const matchesFull = query.authorClass === userClass;
          const endsWithSection = typeof query.authorClass === 'string' && section && query.authorClass.endsWith(section);
          return matchesSection || matchesFull || endsWithSection;
        }

        return false;
      });

  const addQuery = async (newQuery: Omit<Query, 'id' | 'replies' | 'likes' | 'solved' | 'timestamp' | 'answers' | 'likedBy' | 'authorClass'>) => {
    const payload = {
      ...newQuery,
      authorClass: userClass || 'general',
      author: user?.name || newQuery.author,
    };
    try {
      const id = await firebaseCreateQuery(payload);
      // optimistic local update so UI reflects the newly posted query immediately
      const created: Query = {
        id,
        title: payload.title,
        content: payload.content,
        author: payload.author,
        authorClass: payload.authorClass,
        authorId: (payload as any).authorId || null,
        subject: payload.subject || '',
        replies: 0,
        likes: 0,
        solved: false,
        timestamp: new Date().toISOString(),
        answers: [],
        likedBy: []
      };
      setQueries(prev => [created, ...prev]);
      return id;
    } catch (e) {
      console.error('create query failed', e);
      throw e;
    }
  };

  const addAnswer = async (queryId: string, newAnswer: Omit<Answer, 'id' | 'timestamp'>) => {
    const answer: Answer = {
      ...newAnswer,
      id: Math.random().toString(36).substr(2, 9),
      timestamp: new Date().toISOString(),
      isAccepted: false
    };

    try {
      // append answer array and increment replies
      const target = queries.find(q => q.id === queryId);
      const updatedAnswers = [...(target?.answers || []), answer];
      await firebaseUpdateQuery(queryId, { answers: updatedAnswers, replies: (target?.replies || 0) + 1 });
    } catch (e) {
      console.error('add answer failed', e);
    }
  };

  const likeQuery = async (queryId: string, userId: string) => {
    try {
      const target = queries.find(q => q.id === queryId);
      if (!target) return;
      const hasLiked = (target.likedBy || []).includes(userId);
      const newLikedBy = hasLiked ? (target.likedBy || []).filter((id) => id !== userId) : [...(target.likedBy || []), userId];
      const newLikes = hasLiked ? (target.likes || 0) - 1 : (target.likes || 0) + 1;
      await firebaseUpdateQuery(queryId, { likedBy: newLikedBy, likes: newLikes });
    } catch (e) {
      console.error('like query failed', e);
    }
  };

  const markAnswerAsAccepted = async (queryId: string, answerId: string) => {
    try {
      const target = queries.find(q => q.id === queryId);
      if (!target) return;
      const updatedAnswers = (target.answers || []).map(answer => ({ ...answer, isAccepted: answer.id === answerId }));
      await firebaseUpdateQuery(queryId, { answers: updatedAnswers, solved: true });
    } catch (e) {
      console.error('accept answer failed', e);
    }
  };

  const deleteQuery = async (queryId: string) => {
    try {
      await firebaseDeleteQuery(queryId);
    } catch (e) {
      console.error('delete query failed', e);
    }
  };

  return (
    <QueryContext.Provider value={{
      queries,
      filteredQueries,
      addQuery,
      addAnswer,
      likeQuery,
      markAnswerAsAccepted,
      deleteQuery
    }}>
      {children}
    </QueryContext.Provider>
  );
};