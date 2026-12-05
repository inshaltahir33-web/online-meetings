import { Calendar, CheckSquare, Image, Bell, Users, type LucideIcon } from 'lucide-react';

export interface AppRoute {
  path: string;
  title: string;
  icon: LucideIcon;
  section: 'Meetings' | 'Additional';
}

export const APP_ROUTES: AppRoute[] = [
  { path: '/join', title: 'Join Meetings', icon: Users, section: 'Meetings' },
  { path: '/backgrounds', title: 'Backgrounds', icon: Image, section: 'Meetings' },
  { path: '/calendar', title: 'Calendar', icon: Calendar, section: 'Additional' },
  { path: '/todo', title: 'To do', icon: CheckSquare, section: 'Additional' },
  { path: '/reminders', title: 'Reminders', icon: Bell, section: 'Additional' },
];
