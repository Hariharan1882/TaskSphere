import React from 'react';
import { avatarBg, getInitials } from '../../utils/helpers';

interface AvatarProps {
  name?: string;
  size?: 'xs' | 'sm' | 'md' | 'lg';
  className?: string;
}

const SIZES = {
  xs: 'h-6 w-6 text-[10px]',
  sm: 'h-7 w-7 text-[11px]',
  md: 'h-9 w-9 text-xs',
  lg: 'h-12 w-12 text-sm',
};

export const Avatar: React.FC<AvatarProps> = ({ name, size = 'sm', className = '' }) => {
  return (
    <span
      title={name}
      className={`inline-flex shrink-0 items-center justify-center rounded-full font-semibold text-white ring-2 ring-white dark:ring-slate-900 ${SIZES[size]} ${avatarBg(name || '?')} ${className}`}
    >
      {getInitials(name)}
    </span>
  );
};
