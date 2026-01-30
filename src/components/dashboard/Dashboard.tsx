import React from 'react';
import { Database, RefreshCcw, FileUp, Users, Calendar as CalendarIcon, Plane, ChefHat, Package } from 'lucide-react';

import { useData } from '../../context/DataContext';

const Dashboard: React.FC = () => {
    const {
        staffList,
        assignments,
        flights,
        recipes,
        resetDB,
        setShowImportWizard
    } = useData();

    const staffCount = staffList.length;
    const assignmentsCount = assignments.length;
    const flightsCount = flights.length;
    const recipesCount = recipes.length;
    return (
        <div className="space-y-8 animate-in fade-in duration-500">
            <div className="flex justify-between items-end border-b dark:border-slate-800 pb-6">
                <div>
                    <h2 className="text-4xl font-black text-slate-900 dark:text-white uppercase italic flex items-center gap-2">
                        <Database className="text-blue-500" /> Gestión de Datos
                    </h2>
                    <p className="text-slate-500 text-xs font-bold uppercase mt-1">Importación y reseteo de base de datos</p>
                </div>
                <div className="flex gap-2">
                    <button
                        onClick={resetDB}
                        className="bg-red-600 text-white px-6 py-2.5 rounded-lg font-black text-xs uppercase flex items-center gap-2 hover:bg-red-700"
                    >
                        <RefreshCcw className="w-4 h-4" /> RESET BD
                    </button>
                    <button
                        onClick={() => setShowImportWizard(true)}
                        className="bg-blue-600 text-white px-6 py-2.5 rounded-lg font-black text-xs uppercase flex items-center gap-2 hover:bg-blue-700"
                    >
                        <FileUp className="w-4 h-4" /> IMPORTAR CSV
                    </button>
                </div>
            </div>

            {/* Resumen de datos */}
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
                <div className="bg-white dark:bg-slate-900 p-6 rounded-xl border dark:border-slate-800">
                    <div className="flex items-center gap-3 mb-2">
                        <Users className="w-8 h-8 text-blue-500" />
                        <span className="text-4xl font-black dark:text-white">{staffCount}</span>
                    </div>
                    <p className="text-xs font-bold text-slate-500 uppercase">Personal Registrado</p>
                </div>
                <div className="bg-white dark:bg-slate-900 p-6 rounded-xl border dark:border-slate-800">
                    <div className="flex items-center gap-3 mb-2">
                        <CalendarIcon className="w-8 h-8 text-green-500" />
                        <span className="text-4xl font-black dark:text-white">{assignmentsCount}</span>
                    </div>
                    <p className="text-xs font-bold text-slate-500 uppercase">Asignaciones</p>
                </div>
                <div className="bg-white dark:bg-slate-900 p-6 rounded-xl border dark:border-slate-800">
                    <div className="flex items-center gap-3 mb-2">
                        <Plane className="w-8 h-8 text-purple-500" />
                        <span className="text-4xl font-black dark:text-white">{flightsCount}</span>
                    </div>
                    <p className="text-xs font-bold text-slate-500 uppercase">Vuelos Programados</p>
                </div>
                <div className="bg-white dark:bg-slate-900 p-6 rounded-xl border dark:border-slate-800">
                    <div className="flex items-center gap-3 mb-2">
                        <ChefHat className="w-8 h-8 text-orange-500" />
                        <span className="text-4xl font-black dark:text-white">{recipesCount}</span>
                    </div>
                    <p className="text-xs font-bold text-slate-500 uppercase">Recetas Cargadas</p>
                </div>
            </div>
        </div>
    );
};

export default Dashboard;
