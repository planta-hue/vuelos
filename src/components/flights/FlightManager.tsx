import React, { useState } from 'react';
import { Plane, ChevronLeft, ChevronRight, Edit3, Clock, X, Plus, Trash2, Save } from 'lucide-react';
import { Flight, ServiceType, ClassType } from '../../types';
import { calculateService } from '../../constants';
import { saveFlights } from '../../localApiService';

import { useData } from '../../context/DataContext';
import { toast } from 'sonner';

const FlightManager: React.FC = () => {
    const { flights, setFlights, selectedDate, setSelectedDate } = useData();
    const [editingFlight, setEditingFlight] = useState<Flight | null>(null);

    // Initial default flight state for creation
    const emptyFlight: Flight = {
        id: 0, // 0 indicates new
        fecha: selectedDate,
        aerolinea: '',
        n_vuelo: '',
        ruta: 'ROS - PTY',
        hora_salida: '00:00',
        servicio_calculado: ServiceType.DESAYUNO,
        pax_economy: 0,
        pax_business: 0,
        pax_crew: 0,
        servicios_adicionales: []
    };

    const handleCreateFlight = () => {
        setEditingFlight({ ...emptyFlight, fecha: selectedDate });
    };

    // Filter flights for the selected date and current station (assuming ROS or derived logic)
    const todaysFlights = flights.filter(f => f.fecha === selectedDate).sort((a, b) => a.hora_salida.localeCompare(b.hora_salida));

    const handleUpdateFlight = async () => {
        if (!editingFlight) return;

        let updatedFlights = [];
        if (editingFlight.id === 0) {
            // New Flight
            const newFlight = { ...editingFlight, id: Date.now() };
            updatedFlights = [...flights, newFlight];
        } else {
            // Update Existing
            updatedFlights = flights.map(f => f.id === editingFlight.id ? editingFlight : f);
        }

        setFlights(updatedFlights);

        // Persist changes
        const res = await saveFlights(updatedFlights);
        if (res.success) {
            console.log('✅ Vuelos guardados en CSV');
            toast.success('Vuelo actualizado correctamente');
        } else {
            console.error('Error guardando vuelos:', res.error);
            toast.error('Error al guardar cambios en disco');
        }

        setEditingFlight(null);
    };

    const handleDeleteFlight = async () => {
        if (!editingFlight) return;
        if (confirm('¿Está seguro de eliminar este vuelo? Esta acción no se puede deshacer.')) {
            const updatedFlights = flights.filter(f => f.id !== editingFlight.id);
            setFlights(updatedFlights);
            await saveFlights(updatedFlights);
            setEditingFlight(null);
        }
    };

    return (
        <div className="space-y-6 animate-in fade-in duration-500">
            {/* Header */}
            <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 border-b dark:border-slate-800 pb-6">
                <div>
                    <h2 className="text-4xl font-black text-slate-900 dark:text-white uppercase italic flex items-center gap-3">
                        <Plane className="text-blue-500" /> Programación de Vuelos
                    </h2>
                    <p className="text-slate-500 text-sm font-bold uppercase mt-1">Control de Salidas y Servicios</p>
                </div>
                <div className="flex items-center gap-3">
                    <div className="flex items-center gap-2">
                        <button
                            onClick={handleCreateFlight}
                            className="bg-emerald-600 text-white px-4 py-2 rounded-lg font-black text-[10px] uppercase hover:bg-emerald-700 shadow-lg flex items-center gap-2 mr-4"
                        >
                            <Plus className="w-4 h-4" /> Agregar Vuelo
                        </button>
                        <button
                            onClick={() => {
                                const d = new Date(selectedDate);
                                d.setDate(d.getDate() - 1);
                                setSelectedDate(d.toISOString().split('T')[0]);
                            }}
                            className="p-2 rounded-lg bg-slate-200 dark:bg-slate-800 hover:bg-slate-300 dark:hover:bg-slate-700 transition-colors"
                        >
                            <ChevronLeft className="w-5 h-5 dark:text-white" />
                        </button>
                        <div className="bg-white dark:bg-slate-900 border dark:border-slate-800 rounded-lg px-4 py-2">
                            <input
                                type="date"
                                value={selectedDate}
                                onChange={e => setSelectedDate(e.target.value)}
                                className="bg-transparent font-black text-lg dark:text-white border-none outline-none"
                            />
                        </div>
                        <button
                            onClick={() => {
                                const d = new Date(selectedDate);
                                d.setDate(d.getDate() + 1);
                                setSelectedDate(d.toISOString().split('T')[0]);
                            }}
                            className="p-2 rounded-lg bg-slate-200 dark:bg-slate-800 hover:bg-slate-300 dark:hover:bg-slate-700 transition-colors"
                        >
                            <ChevronRight className="w-5 h-5 dark:text-white" />
                        </button>
                    </div>
                </div>
            </div>

            {/* Tabla de Vuelos */}
            <div className="bg-white dark:bg-slate-900 rounded-xl shadow-sm border dark:border-slate-800 overflow-hidden">
                <div className="overflow-x-auto">
                    <table className="w-full">
                        <thead className="bg-slate-50 dark:bg-slate-800 text-slate-500 uppercase text-[10px] font-black tracking-wider">
                            <tr>
                                <th className="p-4 text-left">Aerolínea</th>
                                <th className="p-4 text-center">Vuelo</th>
                                <th className="p-4 text-center">Ruta</th>
                                <th className="p-4 text-center">PAX Total</th>
                                <th className="p-4 text-center">Configuración</th>
                                <th className="p-4 text-center">Servicios</th>
                                <th className="p-4 text-center">Hora</th>
                                <th className="p-4 text-center">Acciones</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                            {todaysFlights.length === 0 ? (
                                <tr>
                                    <td colSpan={8} className="p-12 text-center text-slate-400">
                                        <Plane className="w-12 h-12 mx-auto mb-3 opacity-30" />
                                        <p className="font-bold">No hay vuelos programados para esta fecha</p>
                                    </td>
                                </tr>
                            ) : (
                                todaysFlights.map(f => (
                                    <tr key={f.id} className="hover:bg-slate-50 dark:hover:bg-slate-800/50 transition-colors group">
                                        <td className="p-4">
                                            <div className="flex items-center gap-3">
                                                <div className={`w-1 h-8 rounded-full ${f.aerolinea.includes('AEROLINEAS') ? 'bg-blue-400' : 'bg-blue-900'}`}></div>
                                                <span className="font-black text-sm dark:text-white">{f.aerolinea}</span>
                                            </div>
                                        </td>
                                        <td className="p-4 text-center font-bold text-slate-600 dark:text-slate-300">{f.n_vuelo}</td>
                                        <td className="p-4 text-center text-xs font-bold bg-slate-100 dark:bg-slate-800 rounded text-slate-600 dark:text-slate-400 max-w-[80px] truncate mx-auto">
                                            {f.ruta || 'N/A'}
                                        </td>
                                        <td className="p-4 text-center">
                                            <span className="font-black text-lg dark:text-white">{f.pax_economy + f.pax_business + f.pax_crew}</span>
                                        </td>
                                        <td className="p-4">
                                            <div className="flex justify-center gap-1 text-[10px] font-bold">
                                                <span className="bg-green-100 text-green-700 px-2 py-1 rounded dark:bg-green-900/30 dark:text-green-400">Y {f.pax_economy}</span>
                                                <span className="bg-purple-100 text-purple-700 px-2 py-1 rounded dark:bg-purple-900/30 dark:text-purple-400">C {f.pax_business}</span>
                                                <span className="bg-orange-100 text-orange-700 px-2 py-1 rounded dark:bg-orange-900/30 dark:text-orange-400">T {f.pax_crew}</span>
                                            </div>
                                        </td>
                                        <td className="p-4 text-center">
                                            <div className="flex flex-col gap-1">
                                                <span className="text-[10px] font-black uppercase bg-blue-50 text-blue-600 px-2 py-0.5 rounded dark:bg-blue-900/30 dark:text-blue-400">{f.servicio_calculado}</span>
                                                {f.servicios_adicionales?.map((s, i) => (
                                                    <span key={i} className="text-[10px] font-black uppercase bg-cyan-50 text-cyan-600 px-2 py-0.5 rounded dark:bg-cyan-900/30 dark:text-cyan-400 flex items-center justify-center gap-1">
                                                        + {s}
                                                    </span>
                                                ))}
                                            </div>
                                        </td>
                                        <td className="p-4 text-center">
                                            <div className="flex items-center justify-center gap-1">
                                                <span className="font-bold dark:text-white">{f.hora_salida}</span>
                                                <Clock className="w-3 h-3 text-slate-400" />
                                            </div>
                                        </td>
                                        <td className="p-4 text-center">
                                            <button
                                                onClick={(e) => { e.stopPropagation(); setEditingFlight(f); }}
                                                className="p-2 text-blue-500 hover:bg-blue-100 dark:hover:bg-blue-900/30 rounded-lg transition-colors"
                                            >
                                                <Edit3 className="w-4 h-4" />
                                            </button>
                                        </td>
                                    </tr>
                                ))
                            )}
                        </tbody>
                    </table>
                </div>
            </div>

            {/* Modal Edición de Vuelo */}
            {editingFlight && (
                <div className="fixed inset-0 bg-black/70 z-50 flex items-center justify-center p-4 overflow-auto" onClick={() => setEditingFlight(null)}>
                    <div className="bg-white dark:bg-slate-900 rounded-2xl max-w-2xl w-full max-h-[90vh] overflow-auto shadow-2xl" onClick={e => e.stopPropagation()}>
                        {/* Header Modal */}
                        <div className="bg-gradient-to-r from-blue-600 to-cyan-600 p-6 text-white">
                            <div className="flex justify-between items-start">
                                <div>
                                    <h3 className="text-2xl font-black uppercase">Editar Vuelo</h3>
                                    <p className="text-sm opacity-80">{editingFlight.aerolinea} {editingFlight.n_vuelo} • {editingFlight.fecha}</p>
                                </div>
                                <button onClick={() => setEditingFlight(null)} className="p-2 hover:bg-white/20 rounded-lg">
                                    <X className="w-5 h-5" />
                                </button>
                            </div>
                        </div>

                        <div className="p-6 space-y-6">
                            {/* Info básica del vuelo */}
                            <div className="grid grid-cols-2 gap-4">
                                <div>
                                    <label className="text-xs font-black text-slate-500 uppercase block mb-1">Aerolínea</label>
                                    <input
                                        value={editingFlight.aerolinea}
                                        onChange={e => setEditingFlight({ ...editingFlight, aerolinea: e.target.value })}
                                        className="w-full p-2 border dark:border-slate-700 rounded-lg dark:bg-slate-800 dark:text-white font-bold"
                                    />
                                </div>
                                <div>
                                    <label className="text-xs font-black text-slate-500 uppercase block mb-1">Número de Vuelo</label>
                                    <input
                                        value={editingFlight.n_vuelo}
                                        onChange={e => setEditingFlight({ ...editingFlight, n_vuelo: e.target.value })}
                                        className="w-full p-2 border dark:border-slate-700 rounded-lg dark:bg-slate-800 dark:text-white font-bold"
                                    />
                                </div>
                                <div>
                                    <label className="text-xs font-black text-slate-500 uppercase block mb-1">Ruta</label>
                                    <input
                                        value={editingFlight.ruta}
                                        onChange={e => setEditingFlight({ ...editingFlight, ruta: e.target.value })}
                                        className="w-full p-2 border dark:border-slate-700 rounded-lg dark:bg-slate-800 dark:text-white font-bold"
                                    />
                                </div>
                                <div>
                                    <label className="text-xs font-black text-slate-500 uppercase block mb-1">Hora de Salida</label>
                                    <input
                                        type="time"
                                        value={editingFlight.hora_salida}
                                        onChange={e => setEditingFlight({ ...editingFlight, hora_salida: e.target.value, servicio_calculado: calculateService(e.target.value) })}
                                        className="w-full p-2 border dark:border-slate-700 rounded-lg dark:bg-slate-800 dark:text-white font-bold"
                                    />
                                </div>
                            </div>

                            {/* Servicios */}
                            <div className="border dark:border-slate-700 rounded-xl p-4">
                                <h4 className="text-xs font-black text-slate-500 uppercase mb-3">✈️ Servicios a Cargar</h4>
                                <div className="space-y-2">
                                    <div className="flex items-center gap-3">
                                        <span className="text-xs font-bold text-slate-400 w-16">IDA:</span>
                                        <select
                                            value={editingFlight.servicio_calculado}
                                            onChange={e => setEditingFlight({ ...editingFlight, servicio_calculado: e.target.value as ServiceType })}
                                            className="flex-1 p-2 border dark:border-slate-700 rounded-lg dark:bg-slate-800 dark:text-white font-bold"
                                        >
                                            <option value={ServiceType.DESAYUNO}>🌅 DESAYUNO</option>
                                            <option value={ServiceType.ALMUERZO}>☀️ ALMUERZO</option>
                                            <option value={ServiceType.SNACK}>🌙 SNACK</option>
                                        </select>
                                    </div>
                                    {editingFlight.servicios_adicionales?.map((srv, idx) => (
                                        <div key={idx} className="flex items-center gap-3">
                                            <span className="text-xs font-bold text-cyan-500 w-16">VUELTA:</span>
                                            <select
                                                value={srv}
                                                onChange={e => {
                                                    const newServicios = [...(editingFlight.servicios_adicionales || [])];
                                                    newServicios[idx] = e.target.value as ServiceType;
                                                    setEditingFlight({ ...editingFlight, servicios_adicionales: newServicios });
                                                }}
                                                className="flex-1 p-2 border dark:border-slate-700 rounded-lg dark:bg-slate-800 dark:text-white font-bold"
                                            >
                                                <option value={ServiceType.DESAYUNO}>🌅 DESAYUNO</option>
                                                <option value={ServiceType.ALMUERZO}>☀️ ALMUERZO</option>
                                                <option value={ServiceType.SNACK}>🌙 SNACK</option>
                                            </select>
                                            <button onClick={() => {
                                                const newServicios = (editingFlight.servicios_adicionales || []).filter((_, i) => i !== idx);
                                                setEditingFlight({ ...editingFlight, servicios_adicionales: newServicios.length > 0 ? newServicios : undefined });
                                            }} className="text-red-500 p-2"><X className="w-4 h-4" /></button>
                                        </div>
                                    ))}
                                    <button
                                        onClick={() => setEditingFlight({ ...editingFlight, servicios_adicionales: [...(editingFlight.servicios_adicionales || []), ServiceType.ALMUERZO] })}
                                        className="text-xs text-blue-500 font-bold flex items-center gap-1"
                                    >
                                        <Plus className="w-3 h-3" /> Agregar servicio VUELTA
                                    </button>
                                </div>
                            </div>

                            {/* Pasajeros por clase */}
                            <div className="border dark:border-slate-700 rounded-xl p-4">
                                <h4 className="text-xs font-black text-slate-500 uppercase mb-3">👥 Pasajeros por Clase</h4>
                                <div className="grid grid-cols-3 gap-4">
                                    <div className="bg-green-50 dark:bg-green-900/20 p-3 rounded-lg">
                                        <label className="text-xs font-black text-green-700 dark:text-green-300 uppercase block mb-1">Economy</label>
                                        <input
                                            type="number"
                                            value={editingFlight.pax_economy}
                                            onChange={e => setEditingFlight({ ...editingFlight, pax_economy: parseInt(e.target.value) || 0 })}
                                            className="w-full p-2 rounded border-none bg-white dark:bg-green-900/30 font-black text-xl text-center dark:text-white"
                                        />
                                    </div>
                                    <div className="bg-purple-50 dark:bg-purple-900/20 p-3 rounded-lg">
                                        <label className="text-xs font-black text-purple-700 dark:text-purple-300 uppercase block mb-1">Business</label>
                                        <input
                                            type="number"
                                            value={editingFlight.pax_business}
                                            onChange={e => setEditingFlight({ ...editingFlight, pax_business: parseInt(e.target.value) || 0 })}
                                            className="w-full p-2 rounded border-none bg-white dark:bg-purple-900/30 font-black text-xl text-center dark:text-white"
                                        />
                                    </div>
                                    <div className="bg-orange-50 dark:bg-orange-900/20 p-3 rounded-lg">
                                        <label className="text-xs font-black text-orange-700 dark:text-orange-300 uppercase block mb-1">Crew</label>
                                        <input
                                            type="number"
                                            value={editingFlight.pax_crew}
                                            onChange={e => setEditingFlight({ ...editingFlight, pax_crew: parseInt(e.target.value) || 0 })}
                                            className="w-full p-2 rounded border-none bg-white dark:bg-orange-900/30 font-black text-xl text-center dark:text-white"
                                        />
                                    </div>
                                </div>
                            </div>
                        </div>

                        {/* Footer con acciones */}
                        <div className="p-6 border-t dark:border-slate-700 flex justify-between items-center bg-slate-50 dark:bg-slate-800/50">
                            <button onClick={handleDeleteFlight} className="px-4 py-2 bg-red-600 text-white rounded-lg font-black text-xs uppercase flex items-center gap-2 hover:bg-red-700">
                                <Trash2 className="w-4 h-4" /> Eliminar Vuelo
                            </button>
                            <div className="flex gap-2">
                                <button onClick={() => setEditingFlight(null)} className="px-4 py-2 bg-slate-200 dark:bg-slate-700 text-slate-700 dark:text-white rounded-lg font-black text-xs uppercase">
                                    Cancelar
                                </button>
                                <button onClick={handleUpdateFlight} className="px-6 py-2 bg-blue-600 text-white rounded-lg font-black text-xs uppercase flex items-center gap-2 hover:bg-blue-700">
                                    <Save className="w-4 h-4" /> Guardar Cambios
                                </button>
                            </div>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
};

export default FlightManager;
