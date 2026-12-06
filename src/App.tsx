import { BrowserRouter, Navigate, Route, Routes } from "react-router-dom";
import { AppProvider } from "./context/AppContext";
import { AppShell } from "./components/layout/AppShell";
import { HomePage } from "./pages/HomePage";
import { LibraryPage } from "./pages/LibraryPage";
import { CourseDetailPage } from "./pages/CourseDetailPage";
import { QuizzesPage } from "./pages/QuizzesPage";
import { TimetablePage } from "./pages/TimetablePage";
import { LearnPage } from "./pages/LearnPage";
import { AdminPage } from "./pages/AdminPage";

export function App() {
  return (
    <BrowserRouter>
      <AppProvider>
        <AppShell>
          <Routes>
            <Route path="/" element={<HomePage />} />
            <Route path="/library" element={<LibraryPage />} />
            <Route path="/library/:courseId" element={<CourseDetailPage />} />
            <Route path="/quizzes" element={<QuizzesPage />} />
            <Route path="/timetable" element={<TimetablePage />} />
            <Route path="/learn" element={<LearnPage />} />
            <Route path="/admin" element={<AdminPage />} />
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </AppShell>
      </AppProvider>
    </BrowserRouter>
  );
}

export default App;
