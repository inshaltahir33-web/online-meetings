import type { ComponentType } from 'react';
import {
  BellRinging,
  CalendarDots,
  Image,
  ListChecks,
  UsersThree,
  type Icon,
} from '@phosphor-icons/react';
import { Backgrounds } from '../screens/Backgrounds/Backgrounds';
import { Calendar } from '../screens/Calendar/Calendar';
import { JoinMeetings } from '../screens/JoinMeetings/JoinMeetings';
import { Reminders } from '../screens/Reminders/Reminders';
import { Todo } from '../screens/Todo/Todo';

export interface AppRoute {
  path: string;
  title: string;
  icon: Icon;
  section: 'Meetings' | 'Additional';
  screen: ComponentType;
}

export const APP_ROUTES: AppRoute[] = [
  {
    path: '/join',
    title: 'Join Meetings',
    icon: UsersThree,
    screen: JoinMeetings,
    section: 'Meetings',
  },
  {
    path: '/backgrounds',
    title: 'Backgrounds',
    icon: Image,
    screen: Backgrounds,
    section: 'Meetings',
  },
  {
    path: '/calendar',
    title: 'Calendar',
    icon: CalendarDots,
    screen: Calendar,
    section: 'Additional',
  },
  { path: '/todo', title: 'To do', icon: ListChecks, screen: Todo, section: 'Additional' },
  {
    path: '/reminders',
    title: 'Reminders',
    icon: BellRinging,
    screen: Reminders,
    section: 'Additional',
  },
];
