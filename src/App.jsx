import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { ExpenseProvider } from './context/ExpenseContext';
import { Dashboard } from './pages/Dashboard';
import { SettingsPage } from './pages/SettingsPage';

function App() {
  return (
    <ExpenseProvider>
      <BrowserRouter>
        <Routes>
          <Route path="/" element={<Dashboard />} />
          <Route path="/settings" element={<SettingsPage />} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </BrowserRouter>
    </ExpenseProvider>
  );
}

export default App;
