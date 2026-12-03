import React, { forwardRef } from 'react';
import { ArrowLeft } from 'lucide-react';

/** All navigation returns keep their caller's action, ref, disabled and focus behavior. */
export const StudentBackButton = forwardRef<HTMLButtonElement, React.ButtonHTMLAttributes<HTMLButtonElement>>(
  function StudentBackButton({ className = '', children: _children, type = 'button', 'aria-label': destination, title, ...props }, ref) {
    return <button {...props} ref={ref} type={type} className={`student-back ${className}`}
      aria-label={destination || title || '返回上一页'} title={title || destination || '返回上一页'} data-student-return>
      <ArrowLeft size={20} strokeWidth={1.7} aria-hidden="true"/>
    </button>;
  },
);
