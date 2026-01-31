import { useState, useEffect, useCallback } from "react";
import "@/App.css";
import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";
import axios from "axios";
import { Toaster, toast } from "sonner";
import { motion, AnimatePresence } from "framer-motion";
import LoginPage from "./pages/LoginPage";
import Dashboard from "./pages/Dashboard";
import EntratePage from "./pages/EntratePage";
import SpesePage from "./pages/SpesePage";
import RisparmioPage from "./pages/RisparmioPage";
import BudgetAnnualePage from "./pages/BudgetAnnualePage";
import BollettePage from "./pages/BollettePage";
import NotePage from "./pages/NotePage";
import CategoriePage from "./pages/CategoriePage";
import ExportPage from "./pages/ExportPage";
import Sidebar from "./components/Sidebar";

const BACKEND_URL = process.env.REACT_APP_BACKEND_URL;
const API = `${BACKEND_URL}/api`;

// Data context
export const useAppData = () => {
  const [data, setData] = useState({
    entrate: [],
    spese: [],
    risparmi: [],
    obiettivi: [],
    bollette: [],
    note: [],
    categorieEntrate: ["Stipendio", "Bonus", "Freelance", "Investimenti", "Rimborsi", "Altro"],
    categorieSpese: ["Alimentari", "Trasporti", "Bollette", "Abbonamenti", "Salute", "Svago", "Shopping", "Casa", "Altro"]
  });
  const [loading, setLoading] = useState(true);
  const [syncing, setSyncing] = useState(false);
  const [lastSync, setLastSync] = useState(null);

  // Download data from Google Sheets
  const downloadData = useCallback(async () => {
    try {
      setLoading(true);
      const response = await axios.get(`${API}/sync/download`);
      if (response.data.success && response.data.data?.data) {
        const cloudData = response.data.data.data;
        setData(prev => ({
          entrate: cloudData.entrate || prev.entrate,
          spese: cloudData.spese || prev.spese,
          risparmi: cloudData.risparmi || prev.risparmi,
          obiettivi: cloudData.obiettivi || prev.obiettivi,
          bollette: cloudData.bollette || prev.bollette,
          note: cloudData.note || prev.note,
          categorieEntrate: cloudData.categorieEntrate || prev.categorieEntrate,
          categorieSpese: cloudData.categorieSpese || prev.categorieSpese
        }));
        setLastSync(new Date());
        return true;
      }
      return false;
    } catch (error) {
      console.error("Download error:", error);
      return false;
    } finally {
      setLoading(false);
    }
  }, []);

  // Upload data to Google Sheets
  const uploadData = useCallback(async (newData) => {
    try {
      setSyncing(true);
      const payload = {
        timestamp: Date.now(),
        data: newData || data
      };
      await axios.post(`${API}/sync/upload`, payload);
      setLastSync(new Date());
      toast.success("Dati sincronizzati con Google Sheets");
      return true;
    } catch (error) {
      console.error("Upload error:", error);
      toast.error("Errore sincronizzazione");
      return false;
    } finally {
      setSyncing(false);
    }
  }, [data]);

  // Delete item and sync with Google Sheets
  const deleteItemAndSync = useCallback(async (itemType, itemId) => {
    try {
      setSyncing(true);
      await axios.post(`${API}/sync/delete-item`, {
        item_type: itemType,
        item_id: itemId
      });
      // Update local state
      setData(prev => ({
        ...prev,
        [itemType]: prev[itemType].filter(item => item.id !== itemId)
      }));
      setLastSync(new Date());
      toast.success("Elemento eliminato e sincronizzato");
      return true;
    } catch (error) {
      console.error("Delete error:", error);
      toast.error("Errore eliminazione");
      return false;
    } finally {
      setSyncing(false);
    }
  }, []);

  // Update data locally and sync
  const updateData = useCallback(async (newData) => {
    setData(newData);
    await uploadData(newData);
  }, [uploadData]);

  // Initial load
  useEffect(() => {
    downloadData();
  }, [downloadData]);

  // Auto sync every 5 minutes
  useEffect(() => {
    const interval = setInterval(() => {
      if (!syncing) {
        downloadData();
      }
    }, 5 * 60 * 1000);
    return () => clearInterval(interval);
  }, [downloadData, syncing]);

  return {
    data,
    setData,
    loading,
    syncing,
    lastSync,
    downloadData,
    uploadData,
    updateData,
    deleteItemAndSync
  };
};

function MainLayout({ children, isAuthenticated, onLogout }) {
  if (!isAuthenticated) {
    return <Navigate to="/login" />;
  }

  return (
    <div className="flex min-h-screen bg-[#0F1717]">
      <Sidebar onLogout={onLogout} />
      <main className="flex-1 lg:ml-64 p-4 md:p-6 lg:p-8 overflow-x-hidden">
        <AnimatePresence mode="wait">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -20 }}
            transition={{ duration: 0.3 }}
          >
            {children}
          </motion.div>
        </AnimatePresence>
      </main>
    </div>
  );
}

function App() {
  const [isAuthenticated, setIsAuthenticated] = useState(() => {
    return localStorage.getItem("bilancio_auth") === "true";
  });

  const handleLogin = () => {
    localStorage.setItem("bilancio_auth", "true");
    setIsAuthenticated(true);
  };

  const handleLogout = () => {
    localStorage.removeItem("bilancio_auth");
    setIsAuthenticated(false);
  };

  const appDataHook = useAppData();

  return (
    <div className="App">
      <Toaster 
        position="top-right" 
        richColors 
        theme="dark"
        toastOptions={{
          style: {
            background: '#1A2626',
            border: '1px solid rgba(255, 215, 0, 0.2)',
            color: '#F8FAFC'
          }
        }}
      />
      <BrowserRouter>
        <Routes>
          <Route 
            path="/login" 
            element={
              isAuthenticated ? 
                <Navigate to="/" /> : 
                <LoginPage onLogin={handleLogin} />
            } 
          />
          <Route 
            path="/" 
            element={
              <MainLayout isAuthenticated={isAuthenticated} onLogout={handleLogout}>
                <Dashboard {...appDataHook} />
              </MainLayout>
            } 
          />
          <Route 
            path="/entrate" 
            element={
              <MainLayout isAuthenticated={isAuthenticated} onLogout={handleLogout}>
                <EntratePage {...appDataHook} />
              </MainLayout>
            } 
          />
          <Route 
            path="/spese" 
            element={
              <MainLayout isAuthenticated={isAuthenticated} onLogout={handleLogout}>
                <SpesePage {...appDataHook} />
              </MainLayout>
            } 
          />
          <Route 
            path="/risparmio" 
            element={
              <MainLayout isAuthenticated={isAuthenticated} onLogout={handleLogout}>
                <RisparmioPage {...appDataHook} />
              </MainLayout>
            } 
          />
          <Route 
            path="/budget-annuale" 
            element={
              <MainLayout isAuthenticated={isAuthenticated} onLogout={handleLogout}>
                <BudgetAnnualePage {...appDataHook} />
              </MainLayout>
            } 
          />
          <Route 
            path="/bollette" 
            element={
              <MainLayout isAuthenticated={isAuthenticated} onLogout={handleLogout}>
                <BollettePage {...appDataHook} />
              </MainLayout>
            } 
          />
          <Route 
            path="/note" 
            element={
              <MainLayout isAuthenticated={isAuthenticated} onLogout={handleLogout}>
                <NotePage {...appDataHook} />
              </MainLayout>
            } 
          />
          <Route 
            path="/categorie" 
            element={
              <MainLayout isAuthenticated={isAuthenticated} onLogout={handleLogout}>
                <CategoriePage {...appDataHook} />
              </MainLayout>
            } 
          />
          <Route 
            path="/export" 
            element={
              <MainLayout isAuthenticated={isAuthenticated} onLogout={handleLogout}>
                <ExportPage {...appDataHook} />
              </MainLayout>
            } 
          />
          <Route path="*" element={<Navigate to="/" />} />
        </Routes>
      </BrowserRouter>
    </div>
  );
}

export default App;
