import React, { useState, useCallback } from 'react';
import { Item, Sector } from '../../types';
import { saveItems } from '../../localApiService';
import { Plus, Eye, EyeOff } from 'lucide-react';

import { useData } from '../../context/DataContext';

interface StockRowProps {
    item: Item;
    onToggleActive: (id: string | number) => void;
}

const StockRow = React.memo(({ item, onToggleActive }: StockRowProps) => (
    <tr className="hover:bg-slate-50 dark:hover:bg-slate-800/50 transition-colors">
        <td className="p-3 font-bold text-slate-700 dark:text-slate-200">{item.nombre}</td>
        <td className="p-3 text-center text-xs text-slate-500">{item.unidad}</td>
        <td className="p-3 text-center"><span className="text-[10px] px-2 py-1 rounded bg-slate-100 dark:bg-slate-800 font-medium">{item.sector}</span></td>
        <td className="p-3 text-center">
            <span className={`text-[10px] px-2 py-1 rounded-full font-bold ${item.activo ? 'bg-emerald-100 text-emerald-700 dark:bg-emerald-900/30 dark:text-emerald-400' : 'bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-400'}`}>
                {item.activo ? 'ACTIVO' : 'INACTIVO'}
            </span>
        </td>
        <td className="p-3 text-center">
            <button onClick={() => onToggleActive(item.id)} className="text-slate-400 hover:text-blue-500 p-1 rounded-full hover:bg-blue-50 dark:hover:bg-blue-900/20 transition-all" title={item.activo ? "Inhabilitar" : "Habilitar"}>
                {item.activo ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
            </button>
        </td>
    </tr>
));

const StockManager: React.FC = () => {
    const { items, setItems } = useData();
    const [search, setSearch] = useState('');
    const [newItem, setNewItem] = useState({ nombre: '', unidad: 'U', sector: Sector.CALIENTE });

    const handleAdd = async () => {
        if (!newItem.nombre) return;
        const item: Item = {
            id: Date.now(),
            nombre: newItem.nombre.toUpperCase(),
            unidad: newItem.unidad,
            sector: newItem.sector,
            activo: true
        };
        const updated = [...items, item];
        setItems(updated);
        setNewItem({ ...newItem, nombre: '' });

        await saveItems(updated);
    };

    const toggleActive = useCallback(async (id: string | number) => {
        const updated = items.map(i => i.id === id ? { ...i, activo: !i.activo } : i);
        setItems(updated);
        await saveItems(updated);
    }, [items, setItems]);

    const filtered = items.filter(i => i.nombre.toUpperCase().includes(search.toUpperCase()));

    return (
        <div className="flex flex-col h-full gap-4">
            <div className="flex gap-4 items-end bg-slate-100 dark:bg-slate-800/50 p-4 rounded-xl">
                <div className="flex-1">
                    <label className="text-[10px] uppercase font-bold text-slate-500 mb-1 block">Buscar</label>
                    <input
                        className="w-full p-2 rounded-lg border dark:border-slate-700 bg-white dark:bg-slate-900 font-bold text-sm"
                        placeholder="Buscar ingrediente..."
                        value={search}
                        onChange={e => setSearch(e.target.value)}
                    />
                </div>
                <div className="flex-[2] flex gap-2 items-end">
                    <div className="flex-1">
                        <label className="text-[10px] uppercase font-bold text-slate-500 mb-1 block">Nuevo Item</label>
                        <input
                            className="w-full p-2 rounded-lg border dark:border-slate-700 bg-white dark:bg-slate-900 font-bold uppercase text-sm"
                            placeholder="NOMBRE DEL INGREDIENTE"
                            value={newItem.nombre}
                            onChange={e => setNewItem({ ...newItem, nombre: e.target.value })}
                        />
                    </div>
                    <div>
                        <label className="text-[10px] uppercase font-bold text-slate-500 mb-1 block">UN</label>
                        <select
                            className="w-20 p-2 rounded-lg border dark:border-slate-700 bg-white dark:bg-slate-900 font-bold text-xs"
                            value={newItem.unidad}
                            onChange={e => setNewItem({ ...newItem, unidad: e.target.value })}
                        >
                            <option value="U">U</option>
                            <option value="item">ITEM</option>
                            <option value="KG">KG</option>
                            <option value="GR">GR</option>
                            <option value="LT">LT</option>
                            <option value="CC3">CC3</option>
                        </select>
                    </div>
                    <button onClick={handleAdd} className="bg-emerald-600 text-white p-2 rounded-lg hover:bg-emerald-700 transition-colors">
                        <Plus className="w-5 h-5" />
                    </button>
                </div>
            </div>

            <div className="flex-1 overflow-y-auto border border-slate-200 dark:border-slate-800 rounded-xl bg-white dark:bg-slate-900">
                <table className="w-full text-sm text-left">
                    <thead className="sticky top-0 bg-slate-50 dark:bg-slate-800 font-black text-slate-500 uppercase text-[10px] tracking-wider">
                        <tr>
                            <th className="p-3">Nombre</th>
                            <th className="p-3 text-center">Unidad</th>
                            <th className="p-3 text-center">Sector</th>
                            <th className="p-3 text-center">Estado</th>
                            <th className="p-3 text-center">Acción</th>
                        </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                        {filtered.map(item => (
                            <StockRow
                                key={item.id}
                                item={item}
                                onToggleActive={toggleActive}
                            />
                        ))}
                    </tbody>
                </table>
            </div>
        </div>
    );
};

export default StockManager;
