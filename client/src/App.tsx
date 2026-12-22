import { Navigate, Route, Routes } from 'react-router-dom';
import Layout from './components/Layout.tsx';
import { useAuth } from './context/AuthContext.tsx';
import { Spinner } from './components/ui.tsx';
import Home from './pages/Home.tsx';
import Login from './pages/Login.tsx';
import Setup from './pages/Setup.tsx';
import Auction from './pages/Auction.tsx';
import Result from './pages/Result.tsx';
import Discoveries from './pages/Discoveries.tsx';
import History from './pages/History.tsx';
import Leaderboard from './pages/Leaderboard.tsx';
import HowTo from './pages/HowTo.tsx';
import Themes from './pages/Themes.tsx';
import Admin from './pages/Admin.tsx';
import type { ReactNode } from 'react';

function Guard({ role, children }: { role?: 'admin'; children: ReactNode }) {
  const { user, ready } = useAuth();
  if (!ready) return <Spinner />;
  if (!user) return <Navigate to="/giris" replace />;
  if (role && user.role !== role) return <Navigate to="/" replace />;
  return <>{children}</>;
}

export default function App() {
  const { ready } = useAuth();
  if (!ready) return <Spinner />;
  return (
    <Routes>
      <Route element={<Layout />}>
        <Route index element={<Home />} />
        <Route path="giris" element={<Login />} />
        <Route path="oyun/kur" element={<Setup />} />
        <Route path="oyun" element={<Auction />} />
        <Route path="sonuc/:id" element={<Result />} />
        <Route path="kesif" element={<Guard><Discoveries /></Guard>} />
        <Route path="gecmis" element={<Guard><History /></Guard>} />
        <Route path="liderlik" element={<Leaderboard />} />
        <Route path="nasil-oynanir" element={<HowTo />} />
        <Route path="temalar" element={<Themes />} />
        <Route path="admin" element={<Guard role="admin"><Admin /></Guard>} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Route>
    </Routes>
  );
}
