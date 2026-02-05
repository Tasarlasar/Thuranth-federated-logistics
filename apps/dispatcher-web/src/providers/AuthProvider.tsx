import React, { createContext, useContext, useState, useEffect, ReactNode } from 'react';
import { firebaseAuthService, ThuranThUser } from '../services/firebaseAuth';

interface AuthContextType {
  user: ThuranThUser | null;
  isAuthenticated: boolean;
  isLoading: boolean;
  login: (email: string, password: string) => Promise<void>;
  loginWithGoogle: () => Promise<void>;
  register: (email: string, password: string, displayName: string, role?: 'dispatcher' | 'admin' | 'manager') => Promise<void>;
  logout: () => Promise<void>;
  resetPassword: (email: string) => Promise<void>;
  hasPermission: (permission: string) => boolean;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export function useAuth() {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
}

interface AuthProviderProps {
  children: ReactNode;
}

export function AuthProvider({ children }: AuthProviderProps) {
  const [user, setUser] = useState<ThuranThUser | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  // Demo mode - bypass authentication for production
  const isDemoMode = import.meta.env.PROD && window.location.hostname.includes('vercel.app');

  useEffect(() => {
    console.log('🔥 Firebase Auth: Initializing auth state listener');
    
    if (isDemoMode) {
      console.log('🎭 Demo Mode: Bypassing Firebase Auth');
      // Create a demo user
      const demoUser: ThuranThUser = {
        uid: 'demo-user-123',
        email: 'demo@thuranth.com',
        displayName: 'Demo User',
        role: 'dispatcher',
        permissions: ['read:dashboard', 'read:vehicles', 'read:parcels', 'write:parcels'],
        createdAt: new Date(),
        lastLogin: new Date()
      };
      setUser(demoUser);
      setIsLoading(false);
      return;
    }
    
    // Listen to auth state changes
    const unsubscribe = firebaseAuthService.onAuthStateChange((user) => {
      console.log('🔥 Firebase Auth: Auth state changed', user ? `User: ${user.email}` : 'No user');
      setUser(user);
      setIsLoading(false);
    });

    return () => {
      console.log('🔥 Firebase Auth: Cleaning up auth state listener');
      unsubscribe();
    };
  }, [isDemoMode]);

  const login = async (email: string, password: string): Promise<void> => {
    if (isDemoMode) {
      console.log('🎭 Demo Mode: Simulating login');
      return;
    }

    try {
      setIsLoading(true);
      console.log('🔥 Firebase Auth: Attempting login for', email);
      const user = await firebaseAuthService.signInWithEmail(email, password);
      setUser(user);
      console.log('✅ Firebase Auth: Login successful');
    } catch (error: any) {
      console.error('❌ Firebase Auth: Login failed', error);
      throw error;
    } finally {
      setIsLoading(false);
    }
  };

  const loginWithGoogle = async (): Promise<void> => {
    if (isDemoMode) {
      console.log('🎭 Demo Mode: Simulating Google login');
      return;
    }

    try {
      setIsLoading(true);
      console.log('🔥 Firebase Auth: Attempting Google login');
      const user = await firebaseAuthService.signInWithGoogle();
      setUser(user);
      console.log('✅ Firebase Auth: Google login successful');
    } catch (error: any) {
      console.error('❌ Firebase Auth: Google login failed', error);
      throw error;
    } finally {
      setIsLoading(false);
    }
  };

  const register = async (email: string, password: string, displayName: string, role: 'dispatcher' | 'admin' | 'manager' = 'dispatcher'): Promise<void> => {
    if (isDemoMode) {
      console.log('🎭 Demo Mode: Simulating registration');
      return;
    }

    try {
      setIsLoading(true);
      console.log('🔥 Firebase Auth: Attempting registration for', email);
      const user = await firebaseAuthService.createAccount(email, password, displayName, role);
      setUser(user);
      console.log('✅ Firebase Auth: Registration successful');
    } catch (error: any) {
      console.error('❌ Firebase Auth: Registration failed', error);
      throw error;
    } finally {
      setIsLoading(false);
    }
  };

  const logout = async (): Promise<void> => {
    if (isDemoMode) {
      console.log('🎭 Demo Mode: Simulating logout');
      setUser(null);
      return;
    }

    try {
      setIsLoading(true);
      console.log('🔥 Firebase Auth: Attempting logout');
      await firebaseAuthService.signOut();
      setUser(null);
      console.log('✅ Firebase Auth: Logout successful');
    } catch (error: any) {
      console.error('❌ Firebase Auth: Logout failed', error);
      throw error;
    } finally {
      setIsLoading(false);
    }
  };

  const resetPassword = async (email: string): Promise<void> => {
    try {
      console.log('🔥 Firebase Auth: Sending password reset for', email);
      await firebaseAuthService.resetPassword(email);
      console.log('✅ Firebase Auth: Password reset email sent');
    } catch (error: any) {
      console.error('❌ Firebase Auth: Password reset failed', error);
      throw error;
    }
  };

  const hasPermission = (permission: string): boolean => {
    return user?.permissions.includes(permission) || false;
  };

  const value: AuthContextType = {
    user,
    isAuthenticated: !!user,
    isLoading,
    login,
    loginWithGoogle,
    register,
    logout,
    resetPassword,
    hasPermission
  };

  return (
    <AuthContext.Provider value={value}>
      {children}
    </AuthContext.Provider>
  );
}