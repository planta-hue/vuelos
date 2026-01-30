import React, { createContext, useContext, useState, useEffect, ReactNode } from 'react';
import { Flight, Recipe, CalendarCycle, Staff, StaffAssignment, Item, SubRecipe } from '../types';
import { loadAllData } from '../dataLoader';
import { fetchFlights, saveFlights, startAutoSave, stopAutoSave, checkServerStatus, saveStaffData, saveRecipes, fetchItems, saveItems, fetchStaff, fetchRecipes, fetchSubRecipes, saveSubRecipes } from '../localApiService';
import { toast } from 'sonner';

interface DataContextType {
    flights: Flight[];
    setFlights: React.Dispatch<React.SetStateAction<Flight[]>>;
    recipes: Recipe[];
    setRecipes: React.Dispatch<React.SetStateAction<Recipe[]>>;
    subRecipes: SubRecipe[];
    setSubRecipes: React.Dispatch<React.SetStateAction<SubRecipe[]>>;
    calendar: CalendarCycle[];
    setCalendar: React.Dispatch<React.SetStateAction<CalendarCycle[]>>;
    staffList: Staff[];
    setStaffList: React.Dispatch<React.SetStateAction<Staff[]>>;
    assignments: StaffAssignment[];
    setAssignments: React.Dispatch<React.SetStateAction<StaffAssignment[]>>;
    items: Item[];
    setItems: React.Dispatch<React.SetStateAction<Item[]>>;

    serverOnline: boolean;
    isLoadingData: boolean;
    setIsLoadingData: React.Dispatch<React.SetStateAction<boolean>>;

    selectedDate: string;
    setSelectedDate: React.Dispatch<React.SetStateAction<string>>;

    darkMode: boolean;
    setDarkMode: React.Dispatch<React.SetStateAction<boolean>>;

    activeTab: 'flights' | 'recipes' | 'production' | 'staff' | 'cookbook';
    setActiveTab: React.Dispatch<React.SetStateAction<'flights' | 'recipes' | 'production' | 'staff' | 'cookbook'>>;

    showImportWizard: boolean;
    setShowImportWizard: React.Dispatch<React.SetStateAction<boolean>>;
    showItemsModal: boolean;
    setShowItemsModal: React.Dispatch<React.SetStateAction<boolean>>;

    saveToServer: () => Promise<void>;
    reloadFromCSV: () => Promise<void>;
    resetDB: () => void;
}

const DataContext = createContext<DataContextType | undefined>(undefined);

export const DataProvider: React.FC<{ children: ReactNode }> = ({ children }) => {
    const [activeTab, setActiveTab] = useState<'flights' | 'recipes' | 'production' | 'staff' | 'cookbook'>('production');
    const [flights, setFlights] = useState<Flight[]>([]);
    const [recipes, setRecipes] = useState<Recipe[]>([]);
    const [subRecipes, setSubRecipes] = useState<SubRecipe[]>([]);
    const [calendar, setCalendar] = useState<CalendarCycle[]>([]);
    const [staffList, setStaffList] = useState<Staff[]>([]);
    const [assignments, setAssignments] = useState<StaffAssignment[]>([]);
    const [items, setItems] = useState<Item[]>([]);

    const [serverOnline, setServerOnline] = useState(false);
    const [isLoadingData, setIsLoadingData] = useState(true);

    const [selectedDate, setSelectedDate] = useState("2026-01-19");

    const [showImportWizard, setShowImportWizard] = useState(false);
    const [showItemsModal, setShowItemsModal] = useState(false);

    const [darkMode, setDarkMode] = useState(() => {
        if (typeof window !== 'undefined') {
            return localStorage.getItem('theme') === 'dark' ||
                (!localStorage.getItem('theme') && window.matchMedia('(prefers-color-scheme: dark)').matches);
        }
        return false;
    });

    useEffect(() => {
        if (darkMode) {
            document.documentElement.classList.add('dark');
            localStorage.setItem('theme', 'dark');
        } else {
            document.documentElement.classList.remove('dark');
            localStorage.setItem('theme', 'light');
        }
    }, [darkMode]);

    // Load Data Effect
    useEffect(() => {
        const loadData = async () => {
            setIsLoadingData(true);
            console.log('📚 Cargando datos desde archivos CSV...');
            const csvData = await loadAllData('ROSARIO');

            if (csvData.recipes.length > 0) setRecipes(csvData.recipes);
            if (csvData.subRecipes && csvData.subRecipes.length > 0) setSubRecipes(csvData.subRecipes);
            // Default items from sub-recipes if available
            if (csvData.items && csvData.items.length > 0) setItems(csvData.items);
            if (csvData.calendar.length > 0) setCalendar(csvData.calendar);

            try {
                const apiStaff = await fetchStaff();
                if (apiStaff.staffList.length > 0) {
                    setStaffList(apiStaff.staffList);
                    setAssignments(apiStaff.assignments);
                    localStorage.removeItem('skycater_staff_list');
                    localStorage.removeItem('skycater_assignments');
                } else if (csvData.staffList?.length > 0) {
                    setStaffList(csvData.staffList);
                    if (csvData.assignments) setAssignments(csvData.assignments);
                }
            } catch (e) {
                console.error("Error cargando personal API, usando fallback CSV", e);
                if (csvData.staffList) setStaffList(csvData.staffList);
                if (csvData.assignments) setAssignments(csvData.assignments);
            }

            const isServerUp = await checkServerStatus();
            setServerOnline(isServerUp);

            if (isServerUp) {
                console.log('🚀 Servidor local detectado, cargando vuelos desde API...');
                const serverFlights = await fetchFlights();
                if (serverFlights.length > 0) {
                    const rosarioFlights = serverFlights.filter((f: any) => {
                        const esc = (f._escala || '').toUpperCase().trim();
                        return esc === 'ROSARIO' || esc === 'ROS' || esc === 'SAAR';
                    });
                    setFlights(rosarioFlights.length > 0 ? rosarioFlights : serverFlights);
                }

                const serverItems = await fetchItems();
                if (serverItems.length > 0) setItems(serverItems);

                // Load recipes from SQLite
                const serverRecipes = await fetchRecipes();
                if (serverRecipes.length > 0) {
                    console.log(`📖 ${serverRecipes.length} recetas cargadas desde SQLite`);
                    setRecipes(serverRecipes);
                }

                // Load sub-recipes from SQLite
                const serverSubRecipes = await fetchSubRecipes();
                if (serverSubRecipes.length > 0) {
                    console.log(`🧩 ${serverSubRecipes.length} sub-recetas cargadas desde SQLite`);
                    setSubRecipes(serverSubRecipes);
                }

                startAutoSave(() => flights, 5);
            } else {
                console.log('⚠️ Servidor no disponible, cargando vuelos desde CSV...');
                if (csvData.flights.length > 0) setFlights(csvData.flights);
            }

            setIsLoadingData(false);
        };

        loadData();
        return () => stopAutoSave();
    }, []);

    const saveToServer = async () => {
        if (!serverOnline) {
            toast.error('Servidor no disponible. Inicia el servidor con: node server.js');
            return;
        }

        setIsLoadingData(true);
        const [resFlights, resStaff, resRecipes, resSubRecipes] = await Promise.all([
            saveFlights(flights),
            saveStaffData(assignments, staffList),
            saveRecipes(recipes),
            saveSubRecipes(subRecipes)
        ]);
        setIsLoadingData(false);

        const errors = [];
        if (!resFlights.success) errors.push(`Vuelos: ${resFlights.error}`);
        if (!resStaff.success) errors.push(`Personal: ${resStaff.error}`);
        if (!resRecipes.success) errors.push(`Recetas: ${resRecipes.error}`);
        if (!resSubRecipes.success) errors.push(`Sub-Recetas: ${resSubRecipes.error}`);

        if (errors.length === 0) {
            toast.success('¡Guardado COMPLETO exitoso!');
        } else {
            toast.warning(`Guardado parcial con errores:\n${errors.join('\n')}`);
        }
    };

    const reloadFromCSV = async () => {
        setIsLoadingData(true);
        const data = await loadAllData('ROSARIO');
        if (data.flights.length > 0) setFlights(data.flights);
        if (data.recipes.length > 0) setRecipes(data.recipes);
        if (data.calendar.length > 0) setCalendar(data.calendar);
        toast.info('Datos recargados desde archivos CSV');
        setIsLoadingData(false);
    };

    const resetDB = () => {
        if (confirm('¿Resetear todos los datos a la BD original? Se perderán los cambios.')) {
            localStorage.removeItem('skycater_flights');
            localStorage.removeItem('skycater_recipes');
            localStorage.removeItem('skycater_calendar');
            localStorage.removeItem('skycater_staff_list');
            localStorage.removeItem('skycater_assignments');
            window.location.reload();
        }
    };

    return (
        <DataContext.Provider value={{
            flights, setFlights,
            recipes, setRecipes,
            subRecipes, setSubRecipes,
            calendar, setCalendar,
            staffList, setStaffList,
            assignments, setAssignments,
            items, setItems,
            serverOnline,
            isLoadingData, setIsLoadingData,
            selectedDate, setSelectedDate,
            darkMode, setDarkMode,
            activeTab, setActiveTab,
            showImportWizard, setShowImportWizard,
            showItemsModal, setShowItemsModal,
            saveToServer,
            reloadFromCSV,
            resetDB
        }}>
            {children}
        </DataContext.Provider>
    );
};

export const useData = () => {
    const context = useContext(DataContext);
    if (context === undefined) {
        throw new Error('useData must be used within a DataProvider');
    }
    return context;
};
