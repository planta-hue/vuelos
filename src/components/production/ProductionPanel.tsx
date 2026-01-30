import React, { useState, useMemo } from 'react';
import { Package, ChevronLeft, ChevronRight, Printer, Plane } from 'lucide-react';
import { Flight, Recipe, CalendarCycle, Sector, ClassType } from '../../types';
import { SECTOR_COLORS, getSectorHeuristic } from '../../constants';
import { useData } from '../../context/DataContext';

const ProductionPanel: React.FC = () => {
    const { selectedDate, setSelectedDate, flights, calendar, recipes } = useData();
    const [productionTab, setProductionTab] = useState<Sector>(Sector.CALIENTE);
    const [productionFlightFilter, setProductionFlightFilter] = useState<'ALL' | number>('ALL');

    const productionSummary = useMemo(() => {
        const cycleForDate = calendar.find(c => c.fecha === selectedDate);
        if (!cycleForDate) return [];

        // Filtrar por vuelo específico o todos
        let flightsForDate = flights.filter(f => f.fecha === selectedDate);
        if (productionFlightFilter !== 'ALL') {
            flightsForDate = flightsForDate.filter(f => f.id === productionFlightFilter);
        }

        const summaryMap: Record<string, { total: number; unidad: string; sector: Sector }> = {};

        flightsForDate.forEach(f => {
            // Obtener todos los servicios a procesar (IDA + VUELTA)
            const servicesToProcess = [f.servicio_calculado, ...(f.servicios_adicionales || [])];

            servicesToProcess.forEach(servicio => {
                const relevantRecipes = recipes.filter(r => {
                    if (r.aerolinea !== f.aerolinea) return false;
                    if (r.servicio !== servicio) return false;
                    if (r.clase === ClassType.ECONOMY) return r.ciclo === cycleForDate.ciclo_economy;
                    if (r.clase === ClassType.BUSINESS) return r.ciclo === cycleForDate.ciclo_business;
                    if (r.clase === ClassType.CREW) return r.ciclo === cycleForDate.ciclo_crew;
                    return false;
                });

                relevantRecipes.forEach(r => {
                    let pax = f.pax_economy;
                    if (r.clase === ClassType.BUSINESS) pax = f.pax_business;
                    else if (r.clase === ClassType.CREW) pax = f.pax_crew;

                    // Aplicar porcentaje de carga si existe (para Crew)
                    const porcentaje = r.porcentaje_carga ?? 1;
                    const totalNeeded = r.cantidad * pax * porcentaje;

                    // Usar getSectorHeuristic para determinar el sector
                    const sector = getSectorHeuristic(r.item, r.categoria);
                    const key = `${r.item}-${r.unidad}-${sector}`;

                    if (!summaryMap[key]) summaryMap[key] = { total: 0, unidad: r.unidad, sector };
                    summaryMap[key].total += totalNeeded;
                });
            });
        });

        return Object.entries(summaryMap).map(([key, data]) => ({
            ingrediente: key.split('-')[0],
            ...data
        })).sort((a, b) => a.ingrediente.localeCompare(b.ingrediente));
    }, [selectedDate, flights, recipes, calendar, productionFlightFilter]);

    const filteredProduction = useMemo(() =>
        productionSummary.filter(item => item.sector === productionTab),
        [productionSummary, productionTab]
    );

    return (
        <div className="space-y-6 animate-in fade-in duration-500">
            {/* Header con título, fecha y acciones */}
            <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 border-b dark:border-slate-800 pb-6">
                <div>
                    <h2 className="text-4xl font-black text-slate-900 dark:text-white uppercase italic flex items-center gap-3">
                        <Package className="text-blue-500" /> Plan de Producción
                    </h2>
                    <p className="text-slate-500 text-sm font-bold uppercase mt-1">Motor MRP - Hoja de Producción Industrial</p>
                </div>
                <div className="flex items-center gap-3">
                    {/* Navegador de fechas */}
                    <div className="flex items-center gap-2">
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
                        <div className="flex items-center gap-2 bg-white dark:bg-slate-900 border dark:border-slate-800 rounded-lg px-4 py-2">
                            <CalendarIcon className="w-5 h-5 text-blue-500" />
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
                    <button onClick={() => window.print()} className="p-3 rounded-lg bg-slate-200 dark:bg-slate-800 hover:bg-slate-300 dark:hover:bg-slate-700">
                        <Printer className="w-5 h-5 dark:text-white" />
                    </button>
                </div>
            </div>

            {/* Selector de Vuelo */}
            <div className="bg-gradient-to-r from-blue-50 to-cyan-50 dark:from-blue-900/20 dark:to-cyan-900/20 border dark:border-slate-800 rounded-xl p-4 flex flex-wrap items-center gap-4">
                <div className="flex items-center gap-2">
                    <Plane className="w-5 h-5 text-blue-500" />
                    <span className="text-sm font-black text-slate-700 dark:text-slate-300 uppercase">Filtrar por Vuelo:</span>
                </div>
                <select
                    value={productionFlightFilter}
                    onChange={e => setProductionFlightFilter(e.target.value === 'ALL' ? 'ALL' : parseInt(e.target.value))}
                    className="flex-1 min-w-[200px] p-3 rounded-lg border dark:border-slate-700 bg-white dark:bg-slate-800 font-bold text-sm dark:text-white"
                >
                    <option value="ALL">📊 TODOS LOS VUELOS DEL DÍA</option>
                    {flights.filter(f => f.fecha === selectedDate && (f.ruta || '').includes('ROS')).map(f => (
                        <option key={f.id} value={f.id}>
                            ✈️ {f.aerolinea} {f.n_vuelo} | {f.ruta || 'N/A'} | {f.hora_salida} | {f.servicio_calculado}
                        </option>
                    ))}
                </select>
                {productionFlightFilter !== 'ALL' && (
                    <button
                        onClick={() => setProductionFlightFilter('ALL')}
                        className="px-4 py-2 bg-blue-600 text-white rounded-lg font-black text-xs uppercase hover:bg-blue-700"
                    >
                        Ver Todos
                    </button>
                )}
            </div>

            {/* Tabs de Sectores */}
            <div className="flex gap-2 flex-wrap">
                {Object.values(Sector).map(sector => (
                    <button
                        key={sector}
                        onClick={() => setProductionTab(sector)}
                        className={`px-5 py-3 rounded-lg font-black text-sm uppercase transition-all ${productionTab === sector
                            ? 'bg-slate-900 text-white dark:bg-blue-600 ring-2 ring-blue-500'
                            : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700'
                            }`}
                        style={{
                            borderBottom: productionTab === sector ? `4px solid ${SECTOR_COLORS[sector]}` : 'none'
                        }}
                    >
                        {sector.replace('COCINA_', '')}
                    </button>
                ))}
            </div>

            {/* Grid de Ingredientes - Industrial Layout */}
            <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
                {filteredProduction.length > 0 ? (
                    filteredProduction.map((item, i) => (
                        <div
                            key={i}
                            className="bg-white dark:bg-slate-900 rounded-xl shadow-sm border-l-4 border dark:border-slate-800 flex items-center justify-between p-3 hover:shadow-md transition-shadow"
                            style={{ borderLeftColor: SECTOR_COLORS[item.sector] }}
                        >
                            <div className="flex-1">
                                <h3 className="font-black text-sm uppercase italic dark:text-white tracking-tight leading-tight">{item.ingrediente}</h3>
                                <p className="text-[10px] font-bold uppercase tracking-widest mt-0.5" style={{ color: SECTOR_COLORS[item.sector] }}>
                                    {item.sector.replace('COCINA_', '')}
                                </p>
                            </div>
                            <div className="text-right pl-2">
                                <span className="block text-2xl font-black dark:text-white tabular-nums leading-none">{item.total.toLocaleString()}</span>
                                <span className="text-[10px] font-bold text-slate-500 uppercase">{item.unidad}</span>
                            </div>
                        </div>
                    ))
                ) : (
                    <div className="col-span-full text-center py-16 bg-slate-50 dark:bg-slate-900/50 rounded-xl border-2 border-dashed dark:border-slate-800">
                        <Package className="w-16 h-16 mx-auto mb-4 text-slate-300" />
                        <p className="font-black text-xl text-slate-400 uppercase">Sin producción para esta fecha</p>
                        <p className="text-sm text-slate-400 mt-2">Verifica que haya vuelos programados en la Torre de Control</p>
                    </div>
                )}
            </div>

            {/* Resumen de producción */}
            {filteredProduction.length > 0 && (
                <div className="bg-gradient-to-r from-slate-900 to-slate-800 text-white p-6 rounded-xl">
                    <div className="flex flex-wrap gap-8 justify-center items-center">
                        <div className="text-center">
                            <span className="text-4xl font-black">{filteredProduction.length}</span>
                            <p className="text-xs font-bold uppercase opacity-60">Ingredientes</p>
                        </div>
                        <div className="text-center">
                            <span className="text-4xl font-black">{flights.filter(f => f.fecha === selectedDate).length}</span>
                            <p className="text-xs font-bold uppercase opacity-60">Vuelos</p>
                        </div>
                        <div className="text-center">
                            <span className="text-4xl font-black">{flights.filter(f => f.fecha === selectedDate).reduce((a, f) => a + f.pax_economy + f.pax_business + f.pax_crew, 0)}</span>
                            <p className="text-xs font-bold uppercase opacity-60">PAX Total</p>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
};

function CalendarIcon(props: React.SVGProps<SVGSVGElement>) {
    return (
        <svg
            {...props}
            xmlns="http://www.w3.org/2000/svg"
            width="24"
            height="24"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
        >
            <rect width="18" height="18" x="3" y="4" rx="2" ry="2" />
            <line x1="16" x2="16" y1="2" y2="6" />
            <line x1="8" x2="8" y1="2" y2="6" />
            <line x1="3" x2="21" y1="10" y2="10" />
        </svg>
    )
}

export default ProductionPanel;
