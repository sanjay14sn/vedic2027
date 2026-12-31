import React from 'react';

export default function CircularLoader({ size = 'sm', className = '' }) {
  const sizeClasses = {
    xs: 'w-3.5 h-3.5 border-2',
    sm: 'w-4 h-4 border-2',
    md: 'w-6 h-6 border-[2.5px]',
    lg: 'w-9 h-9 border-[3px]'
  };

  return (
    <span
      role="status"
      aria-label="Loading"
      className={`inline-block rounded-full border-current border-t-transparent animate-spin shrink-0 ${
        sizeClasses[size] || sizeClasses.sm
      } ${className}`}
    />
  );
}

