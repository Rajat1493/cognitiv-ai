import { Dashboard, IbmWatsonStudio, Play, Light, Data_1, UserMilitary, Devices } from '@carbon/react/icons';
import { Role } from '@/lib/auth/types';
import type { NavItem } from './types';

export const navigationConfig: NavItem[] = [
  {
    id: 'home',
    labelKey: 'home',
    icon: Dashboard,
    href: '/dashboard',
    children: [
      {
        id: 'author-dashboard',
        labelKey: 'authorDashboard',
        icon: Dashboard,
        href: '/dashboard/author',
        roles: [Role.ADMIN, Role.AUTHOR],
      },
      {
        id: 'user-dashboard',
        labelKey: 'userDashboard',
        icon: Dashboard,
        href: '/dashboard/user',
        roles: [Role.ADMIN, Role.USER],
      },
      {
        id: 'reviewer-dashboard',
        labelKey: 'reviewerDashboard',
        icon: Dashboard,
        href: '/dashboard/reviewer',
        roles: [Role.ADMIN, Role.REVIEWER],
      },
      {
        id: 'qa-dashboard',
        labelKey: 'qaDashboard',
        icon: Dashboard,
        href: '/dashboard/qa',
        roles: [Role.ADMIN, Role.QUALITY_ASSURANCE],
      },
    ],
  },
  {
    id: 'blueprint',
    labelKey: 'blueprint',
    icon: IbmWatsonStudio,
    href: '/blueprint',
    roles: [Role.ADMIN, Role.AUTHOR],
    children: [
      {
        id: 'blueprint-library',
        labelKey: 'blueprintLibrary',
        icon: IbmWatsonStudio,
        href: '/blueprint',
        roles: [Role.ADMIN, Role.AUTHOR],
      },
      {
        id: 'smart-authoring',
        labelKey: 'smartAuthoring',
        icon: IbmWatsonStudio,
        href: '/smart-authoring',
        roles: [Role.ADMIN, Role.AUTHOR],
      },
      {
        id: 'blueprint-studio',
        labelKey: 'blueprintStudio',
        icon: IbmWatsonStudio,
        href: '/blueprint-studio',
        roles: [Role.ADMIN, Role.AUTHOR],
      },
      {
        id: 'governance',
        labelKey: 'governance',
        icon: IbmWatsonStudio,
        href: '/blueprint/governance',
        roles: [Role.ADMIN, Role.AUTHOR],
      },
    ],
  },
  {
    id: 'equipment-master',
    labelKey: 'equipmentMaster',
    icon: Devices,
    href: '/equipment-master',
    roles: [Role.ADMIN, Role.AUTHOR],
  },
  {
    id: 'material-master',
    labelKey: 'materialMaster',
    icon: Data_1,
    href: '/material-master',
    roles: [Role.ADMIN, Role.AUTHOR],
  },
  {
    id: 'operations',
    labelKey: 'operations',
    icon: Play,
    href: '/operations',
  },
  {
    id: 'intelligence',
    labelKey: 'intelligence',
    icon: Light,
    href: '/intelligence',
  },
  {
    id: 'data-x',
    labelKey: 'dataX',
    icon: Data_1,
    href: '/data-x',
  },
  {
    id: 'admin',
    labelKey: 'admin',
    icon: UserMilitary,
    href: '/admin',
    roles: [Role.ADMIN],
  },
];
