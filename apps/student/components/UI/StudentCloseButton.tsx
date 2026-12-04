import React, { forwardRef } from 'react';
import { X } from 'lucide-react';

export const StudentCloseButton = forwardRef<HTMLButtonElement, React.ButtonHTMLAttributes<HTMLButtonElement>>(
  function StudentCloseButton({ className = '', children: _children, type = 'button', 'aria-label': label, ...props }, ref) {
    return <button {...props} ref={ref} type={type} aria-label={label || '关闭弹窗'} className={`student-close ${className}`}>
      <X size={18} strokeWidth={1.7} aria-hidden="true"/>
    </button>;
  },
);
