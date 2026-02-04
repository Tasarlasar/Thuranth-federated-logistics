import { useContext } from 'react';
import { AuthProvider, useAuth as useAuthHook } from '../providers/AuthProvider';

export { AuthProvider };
export const useAuth = useAuthHook;

// Keep the old useAuthState for backward compatibility
export function useAuthState() {
  return useAuth();
}