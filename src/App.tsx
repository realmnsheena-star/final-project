import { useEffect } from 'react';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import Layout from '@/components/Layout';
import Dashboard from '@/pages/Dashboard';
import AiTutor from '@/pages/AiTutor';
import StudyMaterials from '@/pages/StudyMaterials';
import AiNotes from '@/pages/AiNotes';
import QuizGenerator from '@/pages/QuizGenerator';
import AccuracyReviewer from '@/pages/AccuracyReviewer';
import LearningProgress from '@/pages/LearningProgress';
import SettingsPage from '@/pages/Settings';
import { appStore } from '@/lib/store';

export default function App() {
  useEffect(() => {
    appStore.checkHealth();
  }, []);

  return (
    <BrowserRouter>
      <Layout>
        <Routes>
          <Route path="/" element={<Dashboard />} />
          <Route path="/tutor" element={<AiTutor />} />
          <Route path="/materials" element={<StudyMaterials />} />
          <Route path="/notes" element={<AiNotes />} />
          <Route path="/quiz" element={<QuizGenerator />} />
          <Route path="/review" element={<AccuracyReviewer />} />
          <Route path="/progress" element={<LearningProgress />} />
          <Route path="/settings" element={<SettingsPage />} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </Layout>
    </BrowserRouter>
  );
}
