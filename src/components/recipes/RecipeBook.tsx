import React, { useState } from 'react';
import { Recipe, CalendarCycle, Item, ClassType, ServiceType } from '../../types';
import { saveRecipes, uploadImage, saveSubRecipes } from '../../localApiService';
import { Save, ChefHat, Eye, EyeOff, Package, Plus, ChevronLeft, Calendar as CalendarIcon, ChevronRight, Box, Upload, X, Check, Trash2 } from 'lucide-react';
import { toast } from 'sonner';

import { useData } from '../../context/DataContext';

type GroupedRecipe = { aerolinea: string, clase: ClassType, servicio: ServiceType, ciclo: number, opcion: string, items: Recipe[] };

const RecipeBook: React.FC = () => {
    const { recipes, setRecipes, subRecipes, items, calendar, setShowItemsModal } = useData();
    const [viewMode, setViewMode] = useState<'recipes' | 'subrecipes'>('recipes');
    const [recipeClassFilter, setRecipeClassFilter] = useState<ClassType | 'ALL'>('ALL');
    const [recipeServiceFilter, setRecipeServiceFilter] = useState<ServiceType | 'ALL'>('ALL');
    const [selectedRecipeDetail, setSelectedRecipeDetail] = useState<GroupedRecipe | null>(null);
    const [recipeDate, setRecipeDate] = useState("2026-01-19");
    const [showInactiveRecipes, setShowInactiveRecipes] = useState(false);
    const [showNewRecipeModal, setShowNewRecipeModal] = useState(false);

    const [newRecipe, setNewRecipe] = useState({
        aerolinea: 'COPA',
        clase: ClassType.ECONOMY,
        servicio: ServiceType.DESAYUNO,
        ciclo: 1,
        categoria: 'PLATO_PRINCIPAL',
        opcion: '1',
        items: [] as { item: string; cantidad: number; unidad: string }[]
    });

    const dayCycle = calendar.find(c => c.fecha === recipeDate) || { ciclo_economy: 1, ciclo_business: 1, ciclo_crew: 1 };

    const filteredRecipes = recipes.filter(r => {
        const matchClass = recipeClassFilter === 'ALL' || r.clase === recipeClassFilter;
        const matchService = recipeServiceFilter === 'ALL' || r.servicio === recipeServiceFilter;
        const expectedCycle = r.clase === ClassType.ECONOMY ? dayCycle.ciclo_economy :
            r.clase === ClassType.BUSINESS ? dayCycle.ciclo_business :
                dayCycle.ciclo_crew;
        const matchCycle = r.ciclo === expectedCycle;
        const matchActive = showInactiveRecipes ? true : (r.activo !== false);

        return matchClass && matchService && matchCycle && matchActive;
    });

    const groupedRecipes: Record<string, GroupedRecipe> = filteredRecipes.reduce((acc, r) => {
        const key = `${r.aerolinea}-${r.clase}-${r.servicio}-${r.opcion}`;
        if (!acc[key]) {
            acc[key] = { aerolinea: r.aerolinea, clase: r.clase, servicio: r.servicio, ciclo: r.ciclo, opcion: r.opcion, items: [] };
        }
        acc[key].items.push(r);
        return acc;
    }, {} as Record<string, GroupedRecipe>);

    return (
        <div className="space-y-6 animate-in fade-in duration-500">
            {/* Header */}
            <div className="flex justify-between items-center border-b dark:border-slate-800 pb-6">
                <div>
                    <h2 className="text-4xl font-black text-slate-900 dark:text-white uppercase italic flex items-center gap-2">
                        <ChefHat className="text-blue-500" /> {viewMode === 'recipes' ? 'Libro de Recetas' : 'Maestro de Sub-recetas'}
                    </h2>
                    <p className="text-slate-500 text-xs font-bold uppercase mt-1">
                        {viewMode === 'recipes' ? 'Recetas por ciclo, clase y servicio' : 'Desglose de ingredientes y costos'}
                    </p>
                </div>
                <div className="flex items-center gap-4">
                    {/* View Mode Toggle */}
                    <div className="bg-slate-100 dark:bg-slate-800 p-1 rounded-lg flex gap-1">
                        <button
                            onClick={() => setViewMode('recipes')}
                            className={`px-3 py-1.5 rounded-md text-[10px] uppercase font-black transition-all ${viewMode === 'recipes' ? 'bg-white dark:bg-slate-700 shadow text-blue-600' : 'text-slate-400'}`}
                        >
                            Armado
                        </button>
                        <button
                            onClick={() => setViewMode('subrecipes')}
                            className={`px-3 py-1.5 rounded-md text-[10px] uppercase font-black transition-all ${viewMode === 'subrecipes' ? 'bg-white dark:bg-slate-700 shadow text-blue-600' : 'text-slate-400'}`}
                        >
                            Sub-recetas
                        </button>
                    </div>

                    {/* Toggle Soft Deleted */}
                    <button
                        onClick={() => setShowInactiveRecipes(!showInactiveRecipes)}
                        className={`px-3 py-2 rounded-lg border font-bold text-xs flex items-center gap-2 ${showInactiveRecipes ? 'bg-amber-100 text-amber-700 border-amber-300' : 'bg-transparent text-slate-500 border-slate-300'}`}
                    >
                        {showInactiveRecipes ? <Eye className="w-4 h-4" /> : <EyeOff className="w-4 h-4" />}
                        {showInactiveRecipes ? 'Ocultar Inactivos' : 'Ver Inactivos'}
                    </button>

                    {/* Botón Nueva Receta */}
                    <button
                        onClick={() => setShowNewRecipeModal(true)}
                        className="bg-emerald-600 text-white px-4 py-2 rounded-xl font-black text-xs uppercase hover:bg-emerald-700 flex items-center gap-2 transition-all"
                    >
                        <Plus className="w-4 h-4" /> Nueva Receta
                    </button>

                    {/* Navegador de fechas con flechas */}
                    <div className="flex items-center gap-2">
                        <button
                            onClick={() => {
                                const d = new Date(recipeDate);
                                d.setDate(d.getDate() - 1);
                                setRecipeDate(d.toISOString().split('T')[0]);
                            }}
                            className="p-2 rounded-lg bg-slate-200 dark:bg-slate-800 hover:bg-slate-300 dark:hover:bg-slate-700 transition-colors"
                        >
                            <ChevronLeft className="w-5 h-5 dark:text-white" />
                        </button>
                        <div className="flex items-center gap-2 bg-white dark:bg-slate-900 border dark:border-slate-800 rounded-lg px-3 py-2">
                            <CalendarIcon className="w-4 h-4 text-blue-500" />
                            <input
                                type="date"
                                value={recipeDate}
                                onChange={e => setRecipeDate(e.target.value)}
                                className="bg-transparent font-bold text-sm dark:text-white border-none outline-none"
                            />
                        </div>
                        <button
                            onClick={() => {
                                const d = new Date(recipeDate);
                                d.setDate(d.getDate() + 1);
                                setRecipeDate(d.toISOString().split('T')[0]);
                            }}
                            className="p-2 rounded-lg bg-slate-200 dark:bg-slate-800 hover:bg-slate-300 dark:hover:bg-slate-700 transition-colors"
                        >
                            <ChevronRight className="w-5 h-5 dark:text-white" />
                        </button>
                    </div>
                </div>
            </div>

            {/* Info Ciclos del día */}
            <div className="bg-gradient-to-r from-blue-50 to-purple-50 dark:from-blue-900/20 dark:to-purple-900/20 border dark:border-slate-800 rounded-xl p-4">
                <p className="text-xs font-bold text-slate-600 dark:text-slate-300 uppercase">
                    🔄 Ciclos para {recipeDate}:
                    <span className="ml-2 px-2 py-1 bg-green-600 text-white rounded">ECONOMY: {dayCycle.ciclo_economy}</span>
                    <span className="ml-2 px-2 py-1 bg-purple-600 text-white rounded">BUSINESS: {dayCycle.ciclo_business}</span>
                    <span className="ml-2 px-2 py-1 bg-orange-600 text-white rounded">CREW: {dayCycle.ciclo_crew}</span>
                </p>
            </div>

            {/* Filtros */}
            <div className="flex flex-wrap gap-4">
                {/* Filtro por Clase */}
                <div className="flex gap-2">
                    <button onClick={() => setRecipeClassFilter('ALL')} className={`px-3 py-1.5 rounded-lg font-black text-[10px] uppercase transition-all ${recipeClassFilter === 'ALL' ? 'bg-slate-900 text-white ring-2 ring-blue-500' : 'bg-slate-200 dark:bg-slate-700 text-slate-600 dark:text-slate-300'}`}>TODAS</button>
                    {([ClassType.ECONOMY, ClassType.BUSINESS, ClassType.CREW] as const).map(clase => (
                        <button key={clase} onClick={() => setRecipeClassFilter(clase)} className={`px-3 py-1.5 rounded-lg font-black text-[10px] uppercase transition-all ${recipeClassFilter === clase ? 'ring-2 ring-blue-500' : 'opacity-70 hover:opacity-100'} ${clase === ClassType.ECONOMY ? 'bg-green-600 text-white' : clase === ClassType.BUSINESS ? 'bg-purple-600 text-white' : 'bg-orange-600 text-white'}`}>{clase}</button>
                    ))}
                </div>
                {/* Filtro por Servicio */}
                <div className="flex gap-2">
                    <button onClick={() => setRecipeServiceFilter('ALL')} className={`px-3 py-1.5 rounded-lg font-black text-[10px] uppercase transition-all ${recipeServiceFilter === 'ALL' ? 'bg-slate-900 text-white ring-2 ring-blue-500' : 'bg-slate-200 dark:bg-slate-700 text-slate-600 dark:text-slate-300'}`}>TODOS</button>
                    {([ServiceType.DESAYUNO, ServiceType.ALMUERZO, ServiceType.SNACK] as const).map(srv => (
                        <button key={srv} onClick={() => setRecipeServiceFilter(srv)} className={`px-3 py-1.5 rounded-lg font-black text-[10px] uppercase transition-all ${recipeServiceFilter === srv ? 'bg-blue-600 text-white ring-2 ring-blue-500' : 'bg-blue-100 dark:bg-blue-900/30 text-blue-800 dark:text-blue-200'}`}>{srv}</button>
                    ))}
                </div>
            </div>

            {/* Recetas Agrupadas */}
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                {Object.values(groupedRecipes).map((group, idx) => (
                    <div
                        key={idx}
                        onClick={() => setSelectedRecipeDetail(group)}
                        className={`bg-white dark:bg-slate-900 rounded-xl border-l-4 border dark:border-slate-800 p-4 cursor-pointer hover:shadow-lg transition-all ${group.clase === ClassType.ECONOMY ? 'border-l-green-500' :
                            group.clase === ClassType.BUSINESS ? 'border-l-purple-500' :
                                'border-l-orange-500'
                            }`}
                    >
                        <div className="flex flex-wrap gap-2 mb-2">
                            <span className="px-2 py-0.5 rounded text-[10px] font-black uppercase bg-indigo-50 text-indigo-700 dark:bg-indigo-900 dark:text-indigo-200 border border-indigo-200 dark:border-indigo-800">{group.aerolinea || 'AEROLÍNEA'}</span>
                            <span className={`px-2 py-0.5 rounded text-[10px] font-black uppercase ${group.clase === ClassType.ECONOMY ? 'bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-200' : group.clase === ClassType.BUSINESS ? 'bg-purple-100 text-purple-800 dark:bg-purple-900 dark:text-purple-200' : 'bg-orange-100 text-orange-800 dark:bg-orange-900 dark:text-orange-200'}`}>{group.clase}</span>
                            <span className="px-2 py-0.5 rounded text-[10px] font-black uppercase bg-blue-100 text-blue-800 dark:bg-blue-900 dark:text-blue-200">{group.servicio}</span>
                        </div>
                        <h3 className="font-black text-lg dark:text-white uppercase">Opción {group.opcion}</h3>
                        <p className="text-xs text-slate-500 font-bold">{group.items.length} ingrediente{group.items.length > 1 ? 's' : ''} • Ciclo {group.ciclo}</p>
                        <div className="mt-2 text-xs text-slate-400 italic truncate">
                            {group.items.slice(0, 2).map(i => i.item).join(', ')}{group.items.length > 2 ? '...' : ''}
                        </div>
                    </div>
                ))}
            </div>

            {filteredRecipes.length === 0 && (
                <div className="text-center py-12 text-slate-400">
                    <ChefHat className="w-16 h-16 mx-auto mb-4 opacity-30" />
                    <p className="font-bold text-lg">No hay recetas para estos filtros</p>
                    <p className="text-sm">Prueba cambiando la fecha o los filtros de clase/servicio</p>
                </div>
            )}

            {/* Modal de Detalle */}
            {selectedRecipeDetail && (() => {
                const detailRecipes = recipes.filter(r => r.aerolinea === selectedRecipeDetail.aerolinea && r.clase === selectedRecipeDetail.clase && r.servicio === selectedRecipeDetail.servicio && r.ciclo === selectedRecipeDetail.ciclo && r.opcion === selectedRecipeDetail.opcion);
                const mainRecipe = detailRecipes[0];
                const isInactive = mainRecipe?.activo === false;

                // Filter sub-recipes for this context
                const detailSubRecipes = subRecipes.filter(sr =>
                    sr.aerolinea === selectedRecipeDetail.aerolinea &&
                    sr.clase === selectedRecipeDetail.clase &&
                    sr.servicio === selectedRecipeDetail.servicio &&
                    sr.ciclo === selectedRecipeDetail.ciclo &&
                    sr.opcion === selectedRecipeDetail.opcion
                );

                return (
                    <div className="fixed inset-0 bg-black/60 z-50 flex items-center justify-center p-4 animate-in fade-in duration-200" onClick={() => setSelectedRecipeDetail(null)}>
                        <div className="bg-white dark:bg-slate-900 rounded-2xl max-w-5xl w-full max-h-[85vh] overflow-hidden shadow-2xl flex flex-col md:flex-row h-[600px]" onClick={e => e.stopPropagation()}>

                            {/* COLUMNA IMAGEN */}
                            <div className="w-full md:w-5/12 bg-slate-100 dark:bg-slate-950 p-6 flex flex-col justify-center items-center relative group border-b md:border-b-0 md:border-r dark:border-slate-800">
                                {mainRecipe?.imagen ? (
                                    <img src={mainRecipe.imagen} className="w-full h-full object-contain absolute inset-0" alt="Recipe" />
                                ) : (
                                    <div className="flex flex-col items-center justify-center text-slate-300 gap-4">
                                        <Package className="w-24 h-24 opacity-20" />
                                        <span className="font-bold uppercase text-xs tracking-widest opacity-50">Sin Foto de Armado</span>
                                    </div>
                                )}
                                <div className="absolute inset-0 bg-black/50 opacity-0 group-hover:opacity-100 flex items-center justify-center transition-opacity z-10">
                                    <label className="cursor-pointer bg-white text-slate-900 px-4 py-3 rounded-xl font-bold text-xs uppercase flex items-center gap-2 hover:scale-105 transition-transform shadow-xl">
                                        <Upload className="w-4 h-4" /> {mainRecipe?.imagen ? 'Cambiar Foto' : 'Subir Foto'}
                                        <input type="file" className="hidden" accept="image/*" onChange={async (e) => {
                                            if (e.target.files?.[0]) {
                                                const res = await uploadImage(e.target.files[0]);
                                                if (res.success && res.url) {
                                                    const updated = recipes.map(r =>
                                                        (r.clase === selectedRecipeDetail.clase && r.servicio === selectedRecipeDetail.servicio && r.ciclo === selectedRecipeDetail.ciclo && r.opcion === selectedRecipeDetail.opcion)
                                                            ? { ...r, imagen: res.url } : r
                                                    );
                                                    setRecipes(updated);
                                                    saveRecipes(updated);
                                                } else {
                                                    toast.error('Error al subir imagen');
                                                }
                                            }
                                        }} />
                                    </label>
                                </div>
                                {isInactive && (
                                    <div className="absolute top-4 left-4 bg-red-500 text-white px-3 py-1 rounded-full text-[10px] font-black uppercase shadow-lg z-20">
                                        RECETA INHABILITADA
                                    </div>
                                )}
                            </div>

                            {/* COLUMNA DETALLES */}
                            <div className="w-full md:w-7/12 flex flex-col bg-white dark:bg-slate-900 h-full">
                                <div className={`p-6 border-b dark:border-slate-800 ${selectedRecipeDetail.clase === ClassType.ECONOMY ? 'bg-green-50 dark:bg-green-900/10' :
                                    selectedRecipeDetail.clase === ClassType.BUSINESS ? 'bg-purple-50 dark:bg-purple-900/10' :
                                        'bg-orange-50 dark:bg-orange-900/10'
                                    }`}>
                                    <div className="flex justify-between items-start">
                                        <div>
                                            <div className="flex gap-2 mb-2">
                                                <span className="px-2 py-0.5 rounded text-[10px] font-black uppercase bg-indigo-600 text-white shadow-sm">{selectedRecipeDetail.aerolinea || 'AEROLÍNEA'}</span>
                                                <span className="px-2 py-0.5 rounded text-[10px] font-black uppercase bg-slate-900 text-white dark:bg-white dark:text-slate-900">{selectedRecipeDetail.clase}</span>
                                                <span className="px-2 py-0.5 rounded text-[10px] font-black uppercase bg-blue-600 text-white">{selectedRecipeDetail.servicio}</span>
                                                <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-slate-500/20 text-slate-600 dark:text-slate-400">CICLO {selectedRecipeDetail.ciclo}</span>
                                            </div>
                                            <h3 className="text-3xl font-black dark:text-white uppercase leading-none mt-2">Opción {selectedRecipeDetail.opcion}</h3>
                                        </div>
                                        <button onClick={() => setSelectedRecipeDetail(null)} className="p-2 hover:bg-slate-200 dark:hover:bg-slate-800 rounded-lg transition-colors">
                                            <X className="w-5 h-5 dark:text-white" />
                                        </button>
                                    </div>
                                </div>

                                <div className="p-6 overflow-y-auto flex-1">
                                    <h4 className="text-xs font-black text-slate-500 uppercase mb-4 flex items-center gap-2">
                                        <Box className="w-4 h-4" /> Composición e Ingredientes
                                    </h4>
                                    <div className="space-y-3">
                                        {detailRecipes.map(r => (
                                            <div key={r.id} className="flex justify-between items-center p-3 bg-slate-50 dark:bg-slate-800 rounded-lg group hover:bg-slate-100 dark:hover:bg-slate-750 transition-colors border dark:border-slate-700">
                                                <div>
                                                    <span className="font-bold dark:text-white text-sm block">{r.item}</span>
                                                    <span className="text-[10px] text-slate-400 uppercase font-bold tracking-wider">{r.categoria}</span>
                                                </div>
                                                <div className="text-right">
                                                    <span className="font-black text-lg dark:text-white block leading-none">{r.cantidad} <span className="text-xs text-slate-400 font-normal">{r.unidad}</span></span>
                                                </div>
                                            </div>
                                        ))}
                                    </div>
                                </div>

                                {(viewMode === 'subrecipes' || detailSubRecipes.length > 0) && (
                                    <div className="mt-8 pt-6 border-t dark:border-slate-800">
                                        <h4 className="text-xs font-black text-slate-500 uppercase mb-4 flex items-center gap-2">
                                            <Box className="w-4 h-4 text-emerald-500" /> Despiece de Ingredientes (Sub-receta)
                                        </h4>

                                        {detailSubRecipes.length > 0 ? (
                                            <div className="overflow-x-auto rounded-lg border dark:border-slate-700">
                                                <table className="w-full text-left text-[10px] uppercase">
                                                    <thead className="bg-slate-100 dark:bg-slate-800 font-black text-slate-500">
                                                        <tr>
                                                            <th className="p-2 w-8"></th>
                                                            <th className="p-2">Ingrediente</th>
                                                            <th className="p-2 text-center w-20">Cant. Bruta</th>
                                                            <th className="p-2 text-center w-20">Merma</th>
                                                            <th className="p-2 text-center w-20">Cant. Neta</th>
                                                            <th className="p-2 text-center w-20">Unidad</th>
                                                        </tr>
                                                    </thead>
                                                    <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                                                        {detailSubRecipes.map(sr => (
                                                            <tr key={sr.id} className="hover:bg-slate-50 dark:hover:bg-slate-800/50 group">
                                                                <td className="p-2 text-center">
                                                                    <button
                                                                        onClick={() => {
                                                                            if (confirm('¿Eliminar ingrediente?')) {
                                                                                const updated = subRecipes.filter(s => s.id !== sr.id);
                                                                                setSubRecipes(updated);
                                                                                saveSubRecipes(updated);
                                                                            }
                                                                        }}
                                                                        className="text-slate-300 hover:text-red-500 transition-colors"
                                                                    >
                                                                        <X className="w-3 h-3" />
                                                                    </button>
                                                                </td>
                                                                <td className="p-2 font-bold">
                                                                    <input
                                                                        list={`items-list-${sr.id}`}
                                                                        value={sr.item}
                                                                        onChange={e => {
                                                                            const newVal = e.target.value.toUpperCase();
                                                                            const updated = subRecipes.map(s => s.id === sr.id ? { ...s, item: newVal } : s);
                                                                            setSubRecipes(updated); // Optimistic update
                                                                        }}
                                                                        onBlur={() => saveSubRecipes(subRecipes)}
                                                                        className="w-full bg-transparent border-b border-transparent focus:border-emerald-500 outline-none transition-colors"
                                                                    />
                                                                    <datalist id={`items-list-${sr.id}`}>
                                                                        {items.map(i => <option key={i.id} value={i.nombre} />)}
                                                                    </datalist>
                                                                </td>
                                                                <td className="p-2 text-center">
                                                                    <input
                                                                        type="number"
                                                                        value={sr.cant_bruta}
                                                                        onChange={e => {
                                                                            const val = parseFloat(e.target.value) || 0;
                                                                            const updated = subRecipes.map(s => s.id === sr.id ? { ...s, cant_bruta: val, cant_neta: val * (s.merma || 1) } : s);
                                                                            setSubRecipes(updated);
                                                                        }}
                                                                        onBlur={() => saveSubRecipes(subRecipes)}
                                                                        className="w-full text-center bg-transparent outline-none"
                                                                    />
                                                                </td>
                                                                <td className="p-2 text-center">
                                                                    <input
                                                                        type="number"
                                                                        value={sr.merma}
                                                                        step="0.01"
                                                                        onChange={e => {
                                                                            const val = parseFloat(e.target.value) || 1;
                                                                            const updated = subRecipes.map(s => s.id === sr.id ? { ...s, merma: val, cant_neta: s.cant_bruta * val } : s);
                                                                            setSubRecipes(updated);
                                                                        }}
                                                                        onBlur={() => saveSubRecipes(subRecipes)}
                                                                        className="w-full text-center bg-transparent outline-none text-slate-500"
                                                                    />
                                                                </td>
                                                                <td className="p-2 text-center font-black">
                                                                    {(sr.cant_bruta * sr.merma).toFixed(2)}
                                                                </td>
                                                                <td className="p-2 text-center text-slate-400">
                                                                    <input
                                                                        value={sr.unidad}
                                                                        onChange={e => {
                                                                            const updated = subRecipes.map(s => s.id === sr.id ? { ...s, unidad: e.target.value.toUpperCase() } : s);
                                                                            setSubRecipes(updated);
                                                                        }}
                                                                        onBlur={() => saveSubRecipes(subRecipes)}
                                                                        className="w-full text-center bg-transparent outline-none uppercase"
                                                                    />
                                                                </td>
                                                            </tr>
                                                        ))}
                                                        <tr>
                                                            <td colSpan={6} className="p-2 text-center border-t dark:border-slate-700 border-dashed">
                                                                <button
                                                                    onClick={() => {
                                                                        const newSubRecipe: SubRecipe = {
                                                                            id: Date.now(),
                                                                            aerolinea: selectedRecipeDetail.aerolinea,
                                                                            iata: selectedRecipeDetail.iata || '',
                                                                            clase: selectedRecipeDetail.clase,
                                                                            servicio: selectedRecipeDetail.servicio,
                                                                            ciclo: selectedRecipeDetail.ciclo,
                                                                            categoria: selectedRecipeDetail.categoria,
                                                                            opcion: selectedRecipeDetail.opcion,
                                                                            item: '',
                                                                            cant_bruta: 0,
                                                                            merma: 1,
                                                                            cant_neta: 0,
                                                                            unidad: 'UN'
                                                                        };
                                                                        const updated = [...subRecipes, newSubRecipe];
                                                                        setSubRecipes(updated);
                                                                        saveSubRecipes(updated);
                                                                    }}
                                                                    className="text-emerald-500 font-bold hover:underline text-xs flex items-center justify-center gap-1"
                                                                >
                                                                    <Plus className="w-3 h-3" /> Agregar Ingrediente
                                                                </button>
                                                            </td>
                                                        </tr>
                                                    </tbody>
                                                </table>
                                            </div>
                                        ) : (
                                            <div className="flex flex-col items-center gap-3 p-4 bg-slate-50 dark:bg-slate-800/50 rounded-lg">
                                                <span className="text-slate-400 text-xs italic">No hay ingredientes definidos para esta receta.</span>
                                                <button
                                                    onClick={() => {
                                                        const newSubRecipe: SubRecipe = {
                                                            id: Date.now(),
                                                            aerolinea: selectedRecipeDetail.aerolinea,
                                                            iata: selectedRecipeDetail.iata || '',
                                                            clase: selectedRecipeDetail.clase,
                                                            servicio: selectedRecipeDetail.servicio,
                                                            ciclo: selectedRecipeDetail.ciclo,
                                                            categoria: selectedRecipeDetail.categoria,
                                                            opcion: selectedRecipeDetail.opcion,
                                                            item: '',
                                                            cant_bruta: 0,
                                                            merma: 1,
                                                            cant_neta: 0,
                                                            unidad: 'UN'
                                                        };
                                                        const updated = [...subRecipes, newSubRecipe];
                                                        setSubRecipes(updated);
                                                        saveSubRecipes(updated);
                                                    }}
                                                    className="bg-emerald-50 text-emerald-600 px-3 py-1.5 rounded-lg text-xs font-bold uppercase flex items-center gap-2 hover:bg-emerald-100 transition-colors"
                                                >
                                                    <Plus className="w-3 h-3" /> Crear Primer Ingrediente
                                                </button>
                                            </div>
                                        )}
                                    </div>
                                )}

                                <div className="p-6 border-t dark:border-slate-800 bg-slate-50 dark:bg-slate-800/50 flex justify-between items-center">
                                    {isInactive ? (
                                        <button
                                            onClick={async () => {
                                                if (confirm('¿Habilitar esta receta nuevamente?')) {
                                                    const updated = recipes.map(r =>
                                                        (r.aerolinea === selectedRecipeDetail.aerolinea && r.clase === selectedRecipeDetail.clase && r.servicio === selectedRecipeDetail.servicio && r.ciclo === selectedRecipeDetail.ciclo && r.opcion === selectedRecipeDetail.opcion)
                                                            ? { ...r, activo: true } : r
                                                    );
                                                    setRecipes(updated);
                                                    saveRecipes(updated);
                                                    setSelectedRecipeDetail(null);
                                                }
                                            }}
                                            className="text-emerald-600 hover:bg-emerald-50 dark:hover:bg-emerald-900/20 px-4 py-2 rounded-lg font-black text-xs uppercase flex items-center gap-2 transition-colors"
                                        >
                                            <Check className="w-4 h-4" /> Habilitar Receta
                                        </button>
                                    ) : (
                                        <span className="text-xs text-slate-400 font-bold">Receta Activa</span>
                                    )}

                                    <button
                                        onClick={async () => {
                                            const msg = isInactive ? '¿Eliminar DEFINITIVAMENTE esta receta?' : '¿Inhabilitar esta receta? (Podrás verla usando el filtro "Ver Inactivos")';
                                            if (confirm(msg)) {
                                                let updated;
                                                if (isInactive) {
                                                    // Hard Delete
                                                    updated = recipes.filter(r => !(r.aerolinea === selectedRecipeDetail.aerolinea && r.clase === selectedRecipeDetail.clase && r.servicio === selectedRecipeDetail.servicio && r.ciclo === selectedRecipeDetail.ciclo && r.opcion === selectedRecipeDetail.opcion));
                                                } else {
                                                    // Soft Delete
                                                    updated = recipes.map(r =>
                                                        (r.aerolinea === selectedRecipeDetail.aerolinea && r.clase === selectedRecipeDetail.clase && r.servicio === selectedRecipeDetail.servicio && r.ciclo === selectedRecipeDetail.ciclo && r.opcion === selectedRecipeDetail.opcion)
                                                            ? { ...r, activo: false } : r
                                                    );
                                                }

                                                setRecipes(updated);
                                                saveRecipes(updated);
                                                setSelectedRecipeDetail(null);
                                            }
                                        }}
                                        className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-slate-400 hover:text-red-600 hover:border-red-200 hover:bg-red-50 dark:hover:bg-red-900/20 px-4 py-2 rounded-lg font-black text-xs uppercase flex items-center gap-2 transition-colors"
                                    >
                                        <Trash2 className="w-4 h-4" /> {isInactive ? 'Eliminar Definitivamente' : 'Inhabilitar'}
                                    </button>
                                </div>
                            </div>
                        </div>

                    </div>
                );
            })()}

            {/* MODAL NUEVA RECETA */}
            {
                showNewRecipeModal && (
                    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-sm">
                        <div className="bg-white dark:bg-slate-900 w-full max-w-2xl rounded-2xl shadow-2xl overflow-hidden flex flex-col max-h-[90vh]">
                            <div className="bg-emerald-600 p-6 text-white flex justify-between items-center">
                                <h3 className="text-xl font-black uppercase flex items-center gap-2">
                                    <ChefHat className="w-6 h-6" /> Nueva Receta
                                </h3>
                                <button onClick={() => setShowNewRecipeModal(false)} className="p-2 hover:bg-emerald-700 rounded-lg"><X className="w-5 h-5" /></button>
                            </div>

                            <div className="p-6 overflow-y-auto space-y-6 flex-1">
                                {/* Cabecera Receta */}
                                <div className="grid grid-cols-2 gap-4">
                                    <div>
                                        <label className="text-xs font-black text-slate-500 uppercase block mb-1">Clase</label>
                                        <select
                                            value={newRecipe.clase}
                                            onChange={e => setNewRecipe({ ...newRecipe, clase: e.target.value as ClassType })}
                                            className="w-full p-2 border dark:border-slate-700 rounded-lg dark:bg-slate-800 font-bold"
                                        >
                                            <option value={ClassType.ECONOMY}>ECONOMY</option>
                                            <option value={ClassType.BUSINESS}>BUSINESS</option>
                                            <option value={ClassType.CREW}>CREW</option>
                                        </select>
                                    </div>
                                    <div>
                                        <label className="text-xs font-black text-slate-500 uppercase block mb-1">Servicio</label>
                                        <select
                                            value={newRecipe.servicio}
                                            onChange={e => setNewRecipe({ ...newRecipe, servicio: e.target.value as ServiceType })}
                                            className="w-full p-2 border dark:border-slate-700 rounded-lg dark:bg-slate-800 font-bold"
                                        >
                                            <option value={ServiceType.DESAYUNO}>DESAYUNO</option>
                                            <option value={ServiceType.ALMUERZO}>ALMUERZO</option>
                                            <option value={ServiceType.SNACK}>SNACK</option>
                                        </select>
                                    </div>
                                    <div>
                                        <label className="text-xs font-black text-slate-500 uppercase block mb-1">Ciclo</label>
                                        <input type="number" value={newRecipe.ciclo} onChange={e => setNewRecipe({ ...newRecipe, ciclo: parseInt(e.target.value) })} className="w-full p-2 border dark:border-slate-700 rounded-lg dark:bg-slate-800 font-bold" />
                                    </div>
                                    <div>
                                        <label className="text-xs font-black text-slate-500 uppercase block mb-1">Opción</label>
                                        <input value={newRecipe.opcion} onChange={e => setNewRecipe({ ...newRecipe, opcion: e.target.value })} className="w-full p-2 border dark:border-slate-700 rounded-lg dark:bg-slate-800 font-bold" placeholder="Ej: 1, COMUN" />
                                    </div>
                                </div>

                                {/* Ingredientes */}
                                <div className="border-t dark:border-slate-800 pt-4">
                                    <h4 className="text-sm font-black text-slate-500 uppercase mb-3 text-center">Ingredientes</h4>
                                    <div className="space-y-2">
                                        {newRecipe.items.map((ing, idx) => (
                                            <div key={idx} className="flex gap-2 items-center">
                                                <span className="text-xs font-bold text-slate-400 w-4">{idx + 1}.</span>
                                                <input
                                                    list="items-list"
                                                    placeholder="Ingrediente..."
                                                    value={ing.item}
                                                    onChange={e => {
                                                        const updated = [...newRecipe.items];
                                                        updated[idx].item = e.target.value.toUpperCase();
                                                        // Auto-detect unit if exists in master
                                                        const masterItem = items.find(i => i.nombre === e.target.value.toUpperCase());
                                                        if (masterItem) updated[idx].unidad = masterItem.unidad;
                                                        setNewRecipe({ ...newRecipe, items: updated });
                                                    }}
                                                    className="flex-1 p-2 border dark:border-slate-700 rounded-lg dark:bg-slate-800 font-bold text-sm uppercase"
                                                />
                                                <input
                                                    type="number"
                                                    placeholder="Cant"
                                                    value={ing.cantidad}
                                                    onChange={e => {
                                                        const updated = [...newRecipe.items];
                                                        updated[idx].cantidad = parseFloat(e.target.value);
                                                        setNewRecipe({ ...newRecipe, items: updated });
                                                    }}
                                                    className="w-20 p-2 border dark:border-slate-700 rounded-lg dark:bg-slate-800 font-bold text-sm text-center"
                                                />
                                                <input
                                                    placeholder="Un"
                                                    value={ing.unidad}
                                                    onChange={e => {
                                                        const updated = [...newRecipe.items];
                                                        updated[idx].unidad = e.target.value.toUpperCase();
                                                        setNewRecipe({ ...newRecipe, items: updated });
                                                    }}
                                                    className="w-16 p-2 border dark:border-slate-700 rounded-lg dark:bg-slate-800 font-bold text-sm text-center uppercase"
                                                />
                                                <button onClick={() => {
                                                    const updated = newRecipe.items.filter((_, i) => i !== idx);
                                                    setNewRecipe({ ...newRecipe, items: updated });
                                                }} className="text-red-500 p-2"><X className="w-4 h-4" /></button>
                                            </div>
                                        ))}
                                        <datalist id="items-list">
                                            {items.filter(i => i.activo).map(i => (
                                                <option key={i.id} value={i.nombre} />
                                            ))}
                                        </datalist>
                                    </div>
                                    <button
                                        onClick={() => setNewRecipe({ ...newRecipe, items: [...newRecipe.items, { item: '', cantidad: 0, unidad: 'GR' }] })}
                                        className="mt-4 w-full py-2 border-2 border-dashed border-slate-300 dark:border-slate-700 rounded-xl text-slate-500 font-bold text-xs uppercase hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors"
                                    >
                                        + Agregar Ingrediente
                                    </button>
                                </div>
                            </div>

                            <div className="p-6 bg-slate-50 dark:bg-slate-800/50 border-t dark:border-slate-800 flex justify-end gap-3">
                                <button onClick={() => setShowNewRecipeModal(false)} className="px-4 py-2 text-slate-500 font-bold uppercase text-xs">Cancelar</button>
                                <button
                                    onClick={async () => {
                                        // Construir Recipe objects
                                        const newRecipes: Recipe[] = newRecipe.items.map(ing => ({
                                            id: Date.now() + Math.random(),
                                            aerolinea: newRecipe.aerolinea,
                                            iata: newRecipe.aerolinea === 'AEROLINEAS ARGENTINAS' ? 'AR' : 'CM', // Simplificacion
                                            clase: newRecipe.clase,
                                            servicio: newRecipe.servicio,
                                            ciclo: newRecipe.ciclo,
                                            categoria: newRecipe.categoria,
                                            opcion: newRecipe.opcion,
                                            item: ing.item,
                                            cantidad: ing.cantidad,
                                            unidad: ing.unidad,
                                            activo: true
                                        }));

                                        const updated = [...recipes, ...newRecipes];
                                        setRecipes(updated);
                                        await saveRecipes(updated);
                                        setShowNewRecipeModal(false);
                                        setNewRecipe({ ...newRecipe, items: [] });
                                    }}
                                    className="bg-emerald-600 text-white px-6 py-2 rounded-xl font-black text-xs uppercase hover:bg-emerald-700 flex items-center gap-2"
                                >
                                    <Save className="w-4 h-4" /> Guardar Receta
                                </button>
                            </div>
                        </div>
                    </div>
                )
            }
        </div >
    );
};

export default RecipeBook;
