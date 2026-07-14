'use client';

import * as React from 'react';
import './Button.scss';

export type ButtonVariant = 'primary' | 'tertiary' | 'ghost' | 'subtle' | 'danger';
export type ButtonSize = 'sm' | 'md' | 'lg';

type AnchorOnly = { as: 'a'; href: string; type?: never };
type ButtonOnly = { as?: 'button'; type?: 'button' | 'submit' | 'reset' };

type CommonProps = {
  children?: React.ReactNode;
  variant?: ButtonVariant;
  size?: ButtonSize;
  iconLeft?: React.ReactNode;
  iconRight?: React.ReactNode;
  className?: string;
  disabled?: boolean;
  onClick?: (e: React.MouseEvent) => void;
};

type Props = CommonProps & (AnchorOnly | ButtonOnly);

export default function Button(props: Props) {
  const {
    children,
    variant = 'primary',
    size = 'md',
    iconLeft,
    iconRight,
    className = '',
    disabled,
    onClick,
  } = props;

  const cls = `bo-btn bo-btn--${variant} bo-btn--${size}${disabled ? ' is-disabled' : ''} ${className}`.trim();

  const content = (
    <>
      {iconLeft}
      {children && <span>{children}</span>}
      {iconRight}
    </>
  );

  if (props.as === 'a') {
    return (
      <a
        href={disabled ? undefined : props.href}
        className={cls}
        onClick={disabled ? (e) => e.preventDefault() : onClick}
        aria-disabled={disabled || undefined}
      >
        {content}
      </a>
    );
  }

  return (
    <button
      type={(props as ButtonOnly).type || 'button'}
      onClick={onClick}
      disabled={disabled}
      className={cls}
    >
      {content}
    </button>
  );
}
