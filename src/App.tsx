import { useAuth } from './contexts/AuthContext';
import { Auth } from './components/Auth';
import { PDFLibrary } from './components/PDFLibrary';

function App() {
  const { user, loading } = useAuth();

  if (loading) {
    return (
      <div className="min-h-screen bg-slate-100 flex items-center justify-center">
        <div className="text-slate-600 text-lg">Loading...</div>
      </div>
    );
  }

  return user ? <PDFLibrary /> : <Auth />;
}

export default App;
