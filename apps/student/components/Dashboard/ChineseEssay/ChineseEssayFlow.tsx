import React from 'react';
import { AnimatePresence } from 'framer-motion';
import { StudentSurface } from '../../UI/StudentSurface';
import type { HomeworkScenario } from '../EssayShared/compositionScenario';
import { CompositionFlow } from '../EssayShared/CompositionFlow';
export function ChineseEssayFlow(props: { studentId: string; onBack: () => void; onScenarioChange: (scenario: HomeworkScenario) => void }) {
  return <AnimatePresence><StudentSurface key="chinese-composition" style={{position:'absolute',inset:0}}><CompositionFlow language="chinese" {...props}/></StudentSurface></AnimatePresence>;
}
