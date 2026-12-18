import React from 'react';
import { UserStatus } from '../../constants/user.constants';
import { StatusBadge } from '../inputs/StatusBadge';
import type { StatusTone } from '../inputs/statusTone';

interface UserStatusBadgeProps {
  status: UserStatus;
  className?: string;
}

const TONE: Record<UserStatus, StatusTone> = {
  [UserStatus.ACTIVE]: 'progress',
  [UserStatus.INACTIVE]: 'neutral',
  [UserStatus.SUSPENDED]: 'failed',
};

export const UserStatusBadge: React.FC<UserStatusBadgeProps> = ({ status, className }) => (
  <StatusBadge status={status} tone={TONE[status] ?? 'neutral'} className={className} />
);
