import React, { useState } from 'react';
import { Database, X, FileUp, Loader2, ArrowRight } from 'lucide-react';
import { Flight, Staff, StaffAssignment, Item, Recipe } from '../../types';
import { calculateService } from '../../constants';
import { FlightRowSchema, FlightDataSchema, StaffRowSchema, StaffDataSchema } from '../../../src/schemas/csvSchemas'; // Correct relative path from src/components/dashboard to src/schemas? 
// path is src/components/dashboard/ImportWizard.tsx
// schemas is src/schemas/csvSchemas.ts
// ../../../src/schemas is wrong. ../../../ is src/. So ../../../schemas/csvSchemas is correct?
// No: 
// src/components/dashboard
// ../ is src/components
// ../../ is src
// So ../../schemas/csvSchemas is correct.

import { useData } from '../../context/DataContext';
import { toast } from 'sonner';

const ImportWizard: React.FC = () => {
    const {
        showImportWizard,
        setShowImportWizard,
        setFlights,
        setStaffList,
        setAssignments,
        selectedDate
    } = useData();

    const isOpen = showImportWizard;
    const onClose = () => setShowImportWizard(false);
    const [importFiles, setImportFiles] = useState<Record<string, File | null>>({
        programacion: null,
        recetas_eco: null,
        recetas_biz: null,
        recetas_crew: null,
        calendario: null,
        personal: null
    });
    const [isProcessing, setIsProcessing] = useState(false);

    const parseCSV = (text: string): string[][] => text.split('\n').map(line => line.split(',').map(cell => cell.trim().replace(/"/g, '')));

    const processImport = async () => {
        setIsProcessing(true);
        // Simulación de carga para feedback visual
        await new Promise(r => setTimeout(r, 1500));

        try {
            const newFlights: Flight[] = [];
            const newStaffList: Staff[] = [];
            const newAssignments: StaffAssignment[] = [];

            if (importFiles.programacion) {
                const rows = parseCSV(await importFiles.programacion.text());
                rows.slice(1).forEach((cols, idx) => {
                    const rowValidation = FlightRowSchema.safeParse(cols);
                    if (!rowValidation.success) return; // Skip invalid rows structure

                    // Map to object for data validation
                    const rawData = {
                        dia: cols[0],
                        fecha: cols[1]?.split(' ')[0], // Get YYYY-MM-DD
                        escala: cols[2],
                        iata: cols[3],
                        aerolinea: cols[4],
                        ruta: cols[5],
                        n_vuelo: cols[6],
                        hora: cols[7]?.substring(0, 5) // '07:25:00' -> '07:25'
                    };

                    const dataValidation = FlightDataSchema.safeParse(rawData);

                    if (!dataValidation.success) {
                        return;
                    }

                    const validData = dataValidation.data;

                    newFlights.push({
                        id: Date.now() + idx,
                        fecha: validData.fecha,
                        aerolinea: validData.aerolinea,
                        n_vuelo: validData.n_vuelo,
                        ruta: validData.ruta,
                        hora_salida: validData.hora,
                        servicio_calculado: calculateService(cols[7]),
                        pax_economy: 150,
                        pax_business: 12,
                        pax_crew: 6,
                        servicios_adicionales: []
                    });
                });
            }

            if (importFiles.personal) {
                const rows = parseCSV(await importFiles.personal.text());
                rows.slice(1).forEach((cols, idx) => {
                    const rowValidation = StaffRowSchema.safeParse(cols);
                    if (!rowValidation.success) return;

                    // Detección inteligente de columnas
                    const firstColHasDate = /[-/]/.test(cols[0]);
                    const rawData = {
                        nombre: firstColHasDate ? cols[1] : cols[0],
                        rol: firstColHasDate ? cols[2] : cols[1],
                        turno: firstColHasDate ? cols[3] : cols[2],
                        franco: firstColHasDate ? cols[4] : cols[3]
                    };

                    const dataValidation = StaffDataSchema.safeParse(rawData);
                    if (!dataValidation.success) return;

                    const validData = dataValidation.data;

                    const staffId = Date.now() + idx;
                    newStaffList.push({ id: staffId, nombre: validData.nombre, rol: validData.rol || 'S/D' });

                    const turnoNormalizado = (validData.turno || '').trim().toUpperCase();
                    const esFranco = turnoNormalizado === 'F' || (validData.franco ? (validData.franco.toUpperCase() === 'SI' || validData.franco === '1' || validData.franco.toUpperCase() === 'F') : false);

                    newAssignments.push({
                        id: `${staffId}_${selectedDate}`,
                        staffId,
                        fecha: selectedDate,
                        turno_raw: esFranco ? 'F' : (validData.turno || '06:00 - 14:00'),
                        es_franco: esFranco
                    });
                });
            }

            // Evitar duplicados: Si hay personal nuevo, reemplazamos el actual para esa fecha
            if (newStaffList.length > 0) {
                setStaffList(newStaffList);
                setAssignments(prev => [...prev.filter(a => a.fecha !== selectedDate), ...newAssignments]);
            }

            if (newFlights.length > 0) {
                setFlights(newFlights);
                toast.success(`Se han importado ${newFlights.length} vuelos correctamente. Revisa la fecha seleccionada.`);
            } else {
                if (importFiles.programacion) {
                    toast.warning("No se encontraron vuelos válidos en el archivo. Verifica el formato.");
                }
            }

            onClose();
            // Reset de estados de archivos
            setImportFiles({
                programacion: null, recetas_eco: null, recetas_biz: null, recetas_crew: null, calendario: null, personal: null
            });
        } catch (e) {
            console.error(e);
            toast.error("Error en el formato de los archivos. Revisa la consola para más detalles.");
        } finally {
            setIsProcessing(false);
        }
    };

    if (!isOpen) return null;

    return (
        <div className="fixed inset-0 z-[100] bg-slate-900/80 backdrop-blur-sm flex items-center justify-center p-4">
            <div className="bg-white dark:bg-slate-900 w-full max-w-4xl rounded-2xl shadow-2xl overflow-hidden flex flex-col max-h-[90vh]">
                <div className="bg-slate-900 p-6 flex justify-between items-center text-white">
                    <div className="flex items-center gap-3">
                        <Database className="w-8 h-8 text-blue-400" />
                        <h3 className="text-xl font-black uppercase italic tracking-tighter">Sincronización Master DB</h3>
                    </div>
                    <button onClick={onClose} className="text-slate-400 hover:text-white"><X /></button>
                </div>
                <div className="p-8 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 overflow-y-auto">
                    {['programacion', 'recetas_eco', 'recetas_biz', 'recetas_crew', 'calendario', 'personal'].map(k => (
                        <label key={k} className={`p-4 rounded-xl border-2 border-dashed flex flex-col gap-2 cursor-pointer ${importFiles[k] ? 'border-emerald-500 bg-emerald-50 dark:bg-emerald-900/10' : 'border-slate-200 dark:border-slate-800'}`}>
                            <input type="file" onChange={e => setImportFiles(p => ({ ...p, [k]: e.target.files?.[0] || null }))} className="hidden" />
                            <FileUp className={`w-8 h-8 ${importFiles[k] ? 'text-emerald-500' : 'text-slate-300'}`} />
                            <span className="font-black text-[10px] uppercase dark:text-white">{k.replace('_', ' ')}</span>
                            <span className="text-[8px] text-slate-500">{importFiles[k]?.name || 'Seleccionar archivo'}</span>
                        </label>
                    ))}
                </div>
                <div className="p-6 border-t dark:border-slate-800 flex justify-end gap-4 bg-slate-50 dark:bg-slate-800/20">
                    <button onClick={processImport} disabled={isProcessing} className="bg-blue-600 text-white px-8 py-3 rounded-xl font-black text-xs uppercase hover:bg-blue-700 flex items-center gap-2">
                        {isProcessing ? <Loader2 className="animate-spin w-4 h-4" /> : <ArrowRight className="w-4 h-4" />} PROCESAR DB
                    </button>
                </div>
            </div>
        </div>
    );
};

export default ImportWizard;
