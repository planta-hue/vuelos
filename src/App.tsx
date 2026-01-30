import React from 'react';
import { Loader2, Package, X } from 'lucide-react';
import logoDay from '../LOGO FONDO TRANSPARENTE.png';
import logoNight from '../flykitchen_darkmode_transparent.png';
import Navbar from './components/layout/Navbar';
import ProductionPanel from './components/production/ProductionPanel';
import FlightManager from './components/flights/FlightManager';
import StaffManager from './components/staff/StaffManager';
import StockManager from './components/stock/StockManager';
import RecipeBook from './components/recipes/RecipeBook';
import Dashboard from './components/dashboard/Dashboard';
import ImportWizard from './components/dashboard/ImportWizard';
import { DataProvider, useData } from './context/DataContext';
import { Toaster } from 'sonner';
import ErrorBoundary from './components/common/ErrorBoundary';

const AppContent: React.FC = () => {
  const {
    activeTab, setIsLoadingData,
    flights, setFlights,
    recipes, setRecipes,
    calendar, setCalendar,
    staffList, setStaffList,
    assignments, setAssignments,
    items, setItems,
    serverOnline,
    isLoadingData,
    selectedDate, setSelectedDate,
    showImportWizard, setShowImportWizard,
    showItemsModal, setShowItemsModal,
    darkMode, setDarkMode,
    saveToServer, reloadFromCSV, resetDB, setActiveTab
  } = useData();

  return (
    <div className="min-h-screen flex flex-col bg-slate-50 dark:bg-slate-950 transition-colors duration-300">
      <Toaster position="top-center" richColors />

      {/* LOADING SCREEN */}
      {isLoadingData && (
        <div className="fixed inset-0 z-[200] bg-slate-900 flex flex-col items-center justify-center">
          <img
            src={logoNight}
            alt="Fly Kitchen Logo"
            className="h-32 w-auto object-contain mb-8 animate-pulse"
          />
          <Loader2 className="w-12 h-12 text-blue-500 animate-spin mb-4" />
          <p className="text-white font-black text-xl uppercase tracking-widest">Cargando datos...</p>
          <p className="text-slate-400 text-sm mt-2">Sincronizando con archivos CSV</p>
        </div>
      )}

      {/* IMPORT MODAL */}
      <ImportWizard />

      {/* NAVBAR */}
      <Navbar />

      <main className="container mx-auto p-4 md:p-8 flex-1">
        {activeTab === 'production' && (
          <ProductionPanel />
        )}

        {activeTab === 'staff' && (
          <StaffManager />
        )}

        {activeTab === 'flights' && (
          <FlightManager />
        )}

        {activeTab === 'cookbook' && (
          <RecipeBook />
        )}

        {activeTab === 'recipes' && (
          <Dashboard />
        )}
      </main>

      {/* MODAL MAESTRO ITEMS */}
      {showItemsModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-sm">
          <div className="bg-white dark:bg-slate-900 w-full max-w-4xl rounded-2xl shadow-2xl overflow-hidden flex flex-col h-[80vh] animate-in fade-in zoom-in duration-200">
            <div className="p-6 border-b dark:border-slate-800 flex justify-between items-center bg-slate-50 dark:bg-slate-800/50">
              <h3 className="text-xl font-black text-slate-800 dark:text-white flex items-center gap-3">
                <Package className="w-6 h-6 text-purple-600" />
                Maestro de Ingredientes
              </h3>
              <button onClick={() => setShowItemsModal(false)} className="p-2 hover:bg-slate-200 dark:hover:bg-slate-700 rounded-full transition-colors text-slate-500"><X className="w-5 h-5" /></button>
            </div>
            <div className="p-6 overflow-hidden flex flex-col flex-1">
              <StockManager />
            </div>
          </div>
        </div>
      )}

      <footer className="bg-slate-900 text-slate-500 border-t border-slate-800 p-8 no-print">
        <div className="container mx-auto flex flex-col md:flex-row justify-between items-center gap-4">
          <div className="flex items-center gap-2 opacity-60">
            <img
              src={darkMode ? logoNight : logoDay}
              alt="Fly Kitchen Logo"
              className="h-16 w-auto object-contain"
            />
          </div>
          <div className="text-[10px] font-bold tracking-[0.3em] uppercase opacity-40 text-center md:text-right">
            INDUSTRIAL MRP SYSTEM ENGINE V3.0 <br />
            © 2024 SkyCater Professional Systems
          </div>
        </div>
      </footer>
    </div>
  );
};

const App: React.FC = () => {
  return (
    <ErrorBoundary>
      <DataProvider>
        <AppContent />
      </DataProvider>
    </ErrorBoundary>
  );
};

export default App;
