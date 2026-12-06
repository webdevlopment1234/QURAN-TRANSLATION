import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { BrowserRouter, Link, Navigate, Route, Routes, useLocation, useSearchParams } from 'react-router-dom';
import { MotionContext, useMotionPreference, useRouteLifecycle } from './app.js';
import { Dashboard, Landing, Login } from './site-pages.jsx';
import { Directory } from './quran-lists.jsx';
import { QuranReader } from './quran-reader.jsx';
import './styles.css';

const pages = [
  { path: '/', element: <Landing /> },
  { path: '/login', element: <Login /> },
  { path: '/dashboard', element: <Dashboard /> },
  { path: '/surahs', element: <Directory kind="surah" /> },
  { path: '/surah', element: <QuranReader kind="surah" /> },
  { path: '/juz', element: <Juz /> }
];

function Juz() {
  const [search] = useSearchParams();
  return search.has('n') ? <QuranReader kind="juz" /> : <Directory kind="juz" />;
}

function LegacyRedirect({ pathname }) {
  const { search, hash } = useLocation();
  return <Navigate replace to={{ pathname, search, hash }} />;
}

function App() {
  const motion = useMotionPreference();
  useRouteLifecycle(motion.staticLayout);

  return (
    <MotionContext value={motion}>
      <Routes>
        {pages.map(({ path, element }) => (
          <Route key={path} path={path} element={element} />
        ))}
        {pages.map(({ path }) => (
          <Route
            key={path + '.html'}
            path={path === '/' ? '/index.html' : path + '.html'}
            element={<LegacyRedirect pathname={path} />}
          />
        ))}
        <Route path="/al-fatiha.html" element={<Navigate replace to="/surah?n=1" />} />
        <Route path="*" element={
          <main className="mx-auto max-w-lg p-8">
            <h1 className="mb-4 text-2xl font-bold">Page not found</h1>
            <Link className="action" to="/">Go to Quran Tarjuma</Link>
          </main>
        } />
      </Routes>
    </MotionContext>
  );
}

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <BrowserRouter>
      <App />
    </BrowserRouter>
  </StrictMode>
);

