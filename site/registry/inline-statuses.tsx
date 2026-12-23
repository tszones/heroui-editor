import {
  Circle,
  CircleAlert,
  CircleCheck,
  CircleDotDashed,
  CircleEllipsis,
  type LucideIcon,
} from 'lucide-react';
import type { Tone } from './inline-colors';

export interface StatusOption {
  /** Saved in documents. Rename freely, but keep the id. */
  id: string;
  name: Record<string, string>;
  tone: Tone;
  icon: LucideIcon;
}

/** Your statuses. The first one is where a new status starts. */
export const statuses: readonly StatusOption[] = [
  {
    id: 'todo',
    name: { en: 'To do', 'zh-CN': '未开始' },
    tone: 'default',
    icon: Circle,
  },
  {
    id: 'doing',
    name: { en: 'In progress', 'zh-CN': '进行中' },
    tone: 'accent',
    icon: CircleDotDashed,
  },
  {
    id: 'review',
    name: { en: 'In review', 'zh-CN': '待确认' },
    tone: 'warning',
    icon: CircleEllipsis,
  },
  {
    id: 'blocked',
    name: { en: 'Blocked', 'zh-CN': '受阻' },
    tone: 'danger',
    icon: CircleAlert,
  },
  {
    id: 'done',
    name: { en: 'Done', 'zh-CN': '已完成' },
    tone: 'success',
    icon: CircleCheck,
  },
];

/** Whether writers may add statuses of their own. */
export const canAdd: boolean = true;
