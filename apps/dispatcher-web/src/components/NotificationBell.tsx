import { Bell } from 'lucide-react';

export function NotificationBell() {
  return (
    <button className="p-2 text-gray-400 hover:text-gray-500">
      <Bell className="h-6 w-6" />
    </button>
  );
}