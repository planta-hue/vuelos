
import { Sector, ServiceType } from './types';

export const SECTOR_COLORS = {
  [Sector.CALIENTE]: '#ef4444',
  [Sector.FRIA]: '#3b82f6',
  [Sector.ARMADO]: '#10b981',
  [Sector.REVISAR]: '#f59e0b'
};

export const getSectorHeuristic = (itemName: string, category: string = ''): Sector => {
  const item = (itemName || '').toUpperCase();
  const cat = (category || '').toUpperCase();

  // 1. Lógica Forzada por Categoría
  if (cat.includes("TRAY_SETUP") || cat.includes("DESCARTABLE") || cat.includes("KIT")) return Sector.ARMADO;

  // 2. Cocina Caliente
  const keywordsCaliente = [
    "POLLO", "CARNE", "SALSA", "OMELETTE", "ARROZ", "PURE", "PURÉ",
    "VEGETALES ASADOS", "HOT", "GRILL", "ESTOFADO", "SOPA", "HUEVOS",
    "SALCHICHA", "PANCAKE", "TERNERA", "SPAGUETTI", "RAVIOLI", "CANELONES", "PROTEINA"
  ];
  if (keywordsCaliente.some(k => item.includes(k))) return Sector.CALIENTE;

  // 3. Cocina Fría
  const keywordsFria = [
    "ENSALADA", "LECHUGA", "TOMATE", "QUESO", "FIAMBRE", "FRUTA",
    "YOGUR", "SANDWICH", "POSTRE", "TRES LECHES", "BROWNIE", "CREMA",
    "JAMON", "PAVO", "CROISSANT", "MOZZARELLA", "MANGO", "PAPAYA"
  ];
  if (keywordsFria.some(k => item.includes(k))) return Sector.FRIA;

  // 4. Armado (Dry Goods / Panadería)
  const keywordsArmado = [
    "CUBIERTOS", "SAL", "PIMIENTA", "BANDEJA", "PAN", "MANTECA",
    "TRAY", "SERVILLETAS", "ALFAJOR", "GALLETA", "MIGNON", "VASO", "TAPA"
  ];
  if (keywordsArmado.some(k => item.includes(k))) return Sector.ARMADO;

  return Sector.REVISAR;
};

export const calculateService = (horaStr: string): ServiceType => {
  try {
    const hour = parseInt(horaStr.split(':')[0]);
    if (isNaN(hour)) return ServiceType.DESAYUNO;
    if (hour >= 0 && hour <= 10) return ServiceType.DESAYUNO;
    if (hour >= 11 && hour <= 17) return ServiceType.ALMUERZO;
    return ServiceType.SNACK;
  } catch {
    return ServiceType.DESAYUNO;
  }
};
