import { useContext } from 'react';
import { LocationContext } from '../providers/LocationProvider';

export function useLocation() {
  const context = useContext(LocationContext);
  if (context === undefined) {
    throw new Error('useLocation must be used within a LocationProvider');
  }
  return context;
}