import React from 'react';
import {
    LayoutDashboard,
    Plane,
    Users,
    ChefHat,
    Database,
    RefreshCcw,
    Save,
    Moon,
    Sun,
    Loader2
} from 'lucide-react';

import logoDay from '../../../LOGO FONDO TRANSPARENTE.png';
import logoNight from '../../../flykitchen_darkmode_transparent.png';

import { useData } from '../../context/DataContext';

const Navbar: React.FC = () => {
    const {
        activeTab,
        setActiveTab,
        reloadFromCSV,
        isLoadingData,
        saveToServer,
        serverOnline,
        darkMode,
        setDarkMode
    } = useData();

    return (
        <nav className="bg-slate-900 text-white p-4 shadow-xl border-b-4 border-blue-500 sticky top-0 z-50 no-print">
            <div className="container mx-auto flex justify-between items-center">
                <div className="flex items-center gap-3">
                    <img
                        src={darkMode ? logoNight : logoDay}
                        alt="Fly Kitchen Logo"
                        className="h-24 w-auto object-contain"
                    />
                </div>
                <div className="hidden md:flex gap-6 text-[10px] font-black tracking-widest uppercase items-center">
                    <button onClick={() => setActiveTab('production')} className={`flex items-center gap-2 pb-1 border-b-2 ${activeTab === 'production' ? 'text-blue-400 border-blue-400' : 'text-slate-400 border-transparent'}`}><LayoutDashboard className="w-4 h-4" /> PRODUCCIÓN</button>
                    <button onClick={() => setActiveTab('flights')} className={`flex items-center gap-2 pb-1 border-b-2 ${activeTab === 'flights' ? 'text-blue-400 border-blue-400' : 'text-slate-400 border-transparent'}`}><Plane className="w-4 h-4" /> VUELOS</button>
                    <button onClick={() => setActiveTab('staff')} className={`flex items-center gap-2 pb-1 border-b-2 ${activeTab === 'staff' ? 'text-blue-400 border-blue-400' : 'text-slate-400 border-transparent'}`}><Users className="w-4 h-4" /> PERSONAL</button>
                    <button onClick={() => setActiveTab('cookbook')} className={`flex items-center gap-2 pb-1 border-b-2 ${activeTab === 'cookbook' ? 'text-blue-400 border-blue-400' : 'text-slate-400 border-transparent'}`}><ChefHat className="w-4 h-4" /> RECETAS</button>
                    <button onClick={() => setActiveTab('recipes')} className={`flex items-center gap-2 pb-1 border-b-2 ${activeTab === 'recipes' ? 'text-blue-400 border-blue-400' : 'text-slate-400 border-transparent'}`}><Database className="w-4 h-4" /> DATOS</button>
                    <button
                        onClick={reloadFromCSV}
                        disabled={isLoadingData}
                        className="ml-4 p-2 rounded-lg bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50"
                        title="Recargar datos"
                    >
                        {isLoadingData ? <Loader2 className="w-4 h-4 animate-spin" /> : <RefreshCcw className="w-4 h-4" />}
                    </button>
                    <button
                        onClick={saveToServer}
                        disabled={isLoadingData || !serverOnline}
                        className="p-2 rounded-lg bg-blue-600 hover:bg-blue-700 disabled:opacity-50"
                        title={serverOnline ? "Guardar cambios" : "Servidor no disponible"}
                    >
                        <Save className="w-4 h-4" />
                    </button>
                    <div
                        className={`p-2 rounded-lg ${serverOnline ? 'bg-green-600' : 'bg-red-600'}`}
                        title={serverOnline ? 'Servidor conectado' : 'Servidor desconectado - Ejecuta: node server.js'}
                    >
                        <Database className="w-4 h-4" />
                    </div>
                    <button onClick={() => setDarkMode(!darkMode)} className="p-2 rounded-lg bg-slate-800">{darkMode ? <Sun className="w-4 h-4 text-yellow-400" /> : <Moon className="w-4 h-4 text-blue-300" />}</button>
                </div>
            </div>
        </nav>
    );
};

export default Navbar;
