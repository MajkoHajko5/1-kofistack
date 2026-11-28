import { Routes, Route, Navigate } from 'react-router-dom';
import Landing from './pages/Landing.jsx';
import Login from './pages/Login.jsx';
import Register from './pages/Register.jsx';
import Dashboard from './pages/Dashboard.jsx';
import ModePage from './pages/ModePage.jsx';

export default function App() {
    return (
        <Routes>
            <Route path="/" element={<Landing />} />
            <Route path="/prihlasenie" element={<Login />} />
            <Route path="/registracia" element={<Register />} />
            <Route path="/app" element={<Dashboard />} />
            <Route path="/app/predmet/:subjectId/:modeId" element={<ModePage />} />
            <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
    );
}
