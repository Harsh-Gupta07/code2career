import type { ReactNode } from 'react';

type ApplyButtonProps = {
  children?: ReactNode;
  size?: 'sm' | 'lg';
};

export function ApplyButton({ children = 'Apply for a seat', size = 'lg' }: ApplyButtonProps) {
  return (
    <a href="#apply" className={size === 'sm' ? 'btn btn-sm' : 'btn btn-lg'}>
      {children}
    </a>
  );
}
