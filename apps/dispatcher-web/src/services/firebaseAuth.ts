import { 
  signInWithEmailAndPassword, 
  createUserWithEmailAndPassword,
  signOut,
  onAuthStateChanged,
  User,
  updateProfile,
  sendPasswordResetEmail,
  GoogleAuthProvider,
  signInWithPopup
} from 'firebase/auth';
import { doc, setDoc, getDoc } from 'firebase/firestore';
import { auth, db } from '../config/firebase';

export interface ThuranThUser {
  uid: string;
  email: string;
  displayName: string;
  role: 'dispatcher' | 'admin' | 'manager';
  permissions: string[];
  createdAt: Date;
  lastLogin: Date;
}

class FirebaseAuthService {
  private googleProvider: GoogleAuthProvider;

  constructor() {
    this.googleProvider = new GoogleAuthProvider();
    this.googleProvider.setCustomParameters({
      prompt: 'select_account'
    });
  }

  // Sign in with email and password
  async signInWithEmail(email: string, password: string): Promise<ThuranThUser> {
    try {
      const userCredential = await signInWithEmailAndPassword(auth, email, password);
      const user = userCredential.user;
      
      // Update last login
      await this.updateUserLastLogin(user.uid);
      
      // Get user profile from Firestore
      const userProfile = await this.getUserProfile(user.uid);
      
      if (!userProfile) {
        throw new Error('Failed to get user profile');
      }
      
      console.log('✅ Firebase Auth: User signed in successfully');
      return userProfile;
    } catch (error: any) {
      console.error('❌ Firebase Auth: Sign in failed', error);
      throw new Error(this.getAuthErrorMessage(error.code));
    }
  }

  // Sign in with Google
  async signInWithGoogle(): Promise<ThuranThUser> {
    try {
      const result = await signInWithPopup(auth, this.googleProvider);
      const user = result.user;
      
      // Check if user exists in Firestore, if not create profile
      let userProfile = await this.getUserProfile(user.uid);
      if (!userProfile) {
        userProfile = await this.createUserProfile(user, 'dispatcher');
      }
      
      // Update last login
      await this.updateUserLastLogin(user.uid);
      
      console.log('✅ Firebase Auth: Google sign in successful');
      return userProfile;
    } catch (error: any) {
      console.error('❌ Firebase Auth: Google sign in failed', error);
      throw new Error(this.getAuthErrorMessage(error.code));
    }
  }

  // Create new user account
  async createAccount(email: string, password: string, displayName: string, role: 'dispatcher' | 'admin' | 'manager' = 'dispatcher'): Promise<ThuranThUser> {
    try {
      const userCredential = await createUserWithEmailAndPassword(auth, email, password);
      const user = userCredential.user;
      
      // Update display name
      await updateProfile(user, { displayName });
      
      // Create user profile in Firestore
      const userProfile = await this.createUserProfile(user, role);
      
      console.log('✅ Firebase Auth: Account created successfully');
      return userProfile;
    } catch (error: any) {
      console.error('❌ Firebase Auth: Account creation failed', error);
      throw new Error(this.getAuthErrorMessage(error.code));
    }
  }

  // Sign out
  async signOut(): Promise<void> {
    try {
      await signOut(auth);
      console.log('✅ Firebase Auth: User signed out');
    } catch (error: any) {
      console.error('❌ Firebase Auth: Sign out failed', error);
      throw new Error('Failed to sign out');
    }
  }

  // Send password reset email
  async resetPassword(email: string): Promise<void> {
    try {
      await sendPasswordResetEmail(auth, email);
      console.log('✅ Firebase Auth: Password reset email sent');
    } catch (error: any) {
      console.error('❌ Firebase Auth: Password reset failed', error);
      throw new Error(this.getAuthErrorMessage(error.code));
    }
  }

  // Listen to auth state changes
  onAuthStateChange(callback: (user: ThuranThUser | null) => void): () => void {
    return onAuthStateChanged(auth, async (firebaseUser: User | null) => {
      if (firebaseUser) {
        try {
          const userProfile = await this.getUserProfile(firebaseUser.uid);
          callback(userProfile);
        } catch (error) {
          console.error('❌ Firebase Auth: Failed to get user profile', error);
          callback(null);
        }
      } else {
        callback(null);
      }
    });
  }

  // Get current user
  getCurrentUser(): User | null {
    return auth.currentUser;
  }

  // Create user profile in Firestore
  private async createUserProfile(user: User, role: 'dispatcher' | 'admin' | 'manager'): Promise<ThuranThUser> {
    const permissions = this.getRolePermissions(role);
    
    const userProfile: ThuranThUser = {
      uid: user.uid,
      email: user.email!,
      displayName: user.displayName || user.email!.split('@')[0],
      role,
      permissions,
      createdAt: new Date(),
      lastLogin: new Date()
    };

    try {
      await setDoc(doc(db, 'users', user.uid), userProfile);
      console.log('✅ Firebase Auth: User profile created in Firestore');
    } catch (error) {
      console.error('❌ Firebase Auth: Failed to create user profile in Firestore, using local profile', error);
      // Continue with local profile even if Firestore fails
    }
    
    return userProfile;
  }

  // Get user profile from Firestore
  private async getUserProfile(uid: string): Promise<ThuranThUser | null> {
    try {
      const userDoc = await getDoc(doc(db, 'users', uid));
      if (userDoc.exists()) {
        const data = userDoc.data();
        return {
          ...data,
          createdAt: data.createdAt.toDate(),
          lastLogin: data.lastLogin.toDate()
        } as ThuranThUser;
      }
      return null;
    } catch (error) {
      console.error('❌ Firebase Auth: Failed to get user profile from Firestore, using fallback', error);
      
      // Fallback: create a basic user profile from Firebase Auth data
      const currentUser = auth.currentUser;
      if (currentUser && currentUser.uid === uid) {
        return {
          uid: currentUser.uid,
          email: currentUser.email!,
          displayName: currentUser.displayName || currentUser.email!.split('@')[0],
          role: 'dispatcher',
          permissions: this.getRolePermissions('dispatcher'),
          createdAt: new Date(),
          lastLogin: new Date()
        };
      }
      return null;
    }
  }

  // Update user last login
  private async updateUserLastLogin(uid: string): Promise<void> {
    try {
      await setDoc(doc(db, 'users', uid), { lastLogin: new Date() }, { merge: true });
      console.log('✅ Firebase Auth: Last login updated');
    } catch (error) {
      console.error('❌ Firebase Auth: Failed to update last login (Firestore unavailable)', error);
      // Don't throw error, just log it
    }
  }

  // Get role-based permissions
  private getRolePermissions(role: 'dispatcher' | 'admin' | 'manager'): string[] {
    const permissions = {
      dispatcher: ['view_dashboard', 'manage_decisions', 'view_analytics', 'manage_parcels'],
      manager: ['view_dashboard', 'manage_decisions', 'view_analytics', 'manage_parcels', 'view_reports', 'manage_drivers'],
      admin: ['view_dashboard', 'manage_decisions', 'view_analytics', 'manage_parcels', 'view_reports', 'manage_drivers', 'manage_users', 'system_config']
    };
    
    return permissions[role] || permissions.dispatcher;
  }

  // Get user-friendly error messages
  private getAuthErrorMessage(errorCode: string): string {
    const errorMessages: { [key: string]: string } = {
      'auth/user-not-found': 'No account found with this email address.',
      'auth/wrong-password': 'Incorrect password. Please try again.',
      'auth/email-already-in-use': 'An account with this email already exists.',
      'auth/weak-password': 'Password should be at least 6 characters long.',
      'auth/invalid-email': 'Please enter a valid email address.',
      'auth/too-many-requests': 'Too many failed attempts. Please try again later.',
      'auth/network-request-failed': 'Network error. Please check your connection.',
      'auth/popup-closed-by-user': 'Sign-in popup was closed before completion.',
      'auth/cancelled-popup-request': 'Sign-in was cancelled.',
    };

    return errorMessages[errorCode] || 'An unexpected error occurred. Please try again.';
  }
}

export const firebaseAuthService = new FirebaseAuthService();
export default firebaseAuthService;