import React, { forwardRef } from 'react';
import { motion, useReducedMotion, type HTMLMotionProps } from 'framer-motion';

/** Shared opening/closing motion. Business gestures and loading animations live on children. */
type Props = HTMLMotionProps<'div'> & { as?: 'div' | 'section' | 'aside'; presentation?: 'panel' | 'collapse' | 'backdrop' };
export const StudentSurface = forwardRef<HTMLElement, Props>(
  function StudentSurface({ children, as = 'div', presentation = 'panel', ...props }, ref) {
    const reduced = useReducedMotion();
    const Surface = motion[as] as typeof motion.div;
    return <Surface {...props} ref={ref as React.Ref<HTMLDivElement>} data-student-surface
      initial={presentation === 'collapse' ? { opacity: 0, height: 0 } : reduced || presentation === 'backdrop' ? { opacity: 0 } : { opacity: 0, y: 14, filter: 'blur(8px)' }}
      animate={presentation === 'collapse' ? { opacity: 1, height: 'auto' } : { opacity: 1, y: 0, filter: 'blur(0px)' }}
      exit={presentation === 'collapse' ? { opacity: 0, height: 0, transition: { duration: reduced ? .01 : .18 } } : reduced || presentation === 'backdrop' ? { opacity: 0, transition: { duration: reduced ? .01 : .18 } } : { opacity: 0, y: 4, filter: 'blur(4px)', transition: { duration: .18 } }}
      transition={{ duration: reduced ? .01 : .55, ease: [.16, 1, .3, 1] }}>
      {children}
    </Surface>;
  },
);
