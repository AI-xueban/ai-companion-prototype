import React from 'react';
import { AnimatePresence } from 'framer-motion';
import { StudentSurface } from '../../UI/StudentSurface';
import type { HomeworkScenario } from '../EssayShared/compositionScenario';
import { CompositionFlow } from '../EssayShared/CompositionFlow';
export function EnglishEssayFlow(props: { studentId: string; onBack: () => void; onScenarioChange: (scenario: HomeworkScenario) => void }) {
  return <AnimatePresence><StudentSurface key="english-composition" style={{position:'absolute',inset:0}}><CompositionFlow language="english" {...props}/></StudentSurface></AnimatePresence>;
}
