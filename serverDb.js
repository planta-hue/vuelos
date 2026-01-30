// serverDb.js - Server using SQLite via Prisma instead of CSV files
import express from 'express';
import cors from 'cors';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { PrismaClient } from '@prisma/client';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const prisma = new PrismaClient();
const app = express();
const PORT = 3002;

app.use(cors());
app.use(express.json({ limit: '50mb' }));

// Static uploads directory
const UPLOADS_DIR = path.join(__dirname, 'uploads');
if (!fs.existsSync(UPLOADS_DIR)) fs.mkdirSync(UPLOADS_DIR);
app.use('/uploads', express.static(UPLOADS_DIR));

// ============================================
// ENDPOINTS - FLIGHTS (SQLite)
// ============================================

app.get('/api/flights', async (req, res) => {
    try {
        const flights = await prisma.flight.findMany({ orderBy: { fecha: 'asc' } });
        res.json({
            success: true,
            count: flights.length,
            flights: flights.map(f => ({
                id: f.id,
                dia: '',
                fecha: f.fecha,
                escala: 'ROSARIO',
                iata: '',
                aerolinea: f.aerolinea,
                ruta: f.ruta,
                n_vuelo: f.n_vuelo,
                hora: f.std_time || ''
            }))
        });
    } catch (error) {
        console.error('Error fetching flights:', error);
        res.status(500).json({ error: error.message });
    }
});

app.post('/api/flights', async (req, res) => {
    try {
        const { flights } = req.body;
        if (!flights || !Array.isArray(flights)) {
            return res.status(400).json({ error: 'Datos inválidos' });
        }

        // Clear existing and recreate
        await prisma.flight.deleteMany();

        await prisma.flight.createMany({
            data: flights.map(f => ({
                fecha: f.fecha,
                n_vuelo: f.n_vuelo || '-',
                aerolinea: f.aerolinea || '',
                ruta: f.ruta || '',
                std_time: f.hora || null,
                matricula: f.matricula || null,
                estado: 'PROGRAMADO'
            }))
        });

        console.log(`✅ Guardados ${flights.length} vuelos en SQLite`);
        res.json({ success: true, count: flights.length });
    } catch (error) {
        console.error('Error saving flights:', error);
        res.status(500).json({ error: error.message });
    }
});

// ============================================
// ENDPOINTS - STAFF (SQLite)
// ============================================

app.get('/api/staff', async (req, res) => {
    try {
        const staff = await prisma.staff.findMany({
            where: { activo: true },
            include: { assignments: true }
        });

        const staffList = staff.map(s => ({
            id: s.id,
            nombre: s.nombre,
            rol: s.rol,
            legajo: s.legajo,
            dni: s.dni || ''
        }));

        const assignments = staff.flatMap(s => s.assignments.map(a => ({
            id: `${a.staffId}_${a.fecha}`,
            staffId: a.staffId,
            fecha: a.fecha,
            turno_raw: a.turno_raw || '',
            es_franco: a.es_franco,
            tipo_ausencia: a.tipo_ausencia,
            comentario: a.comentario
        })));

        res.json({ success: true, staffList, assignments });
    } catch (error) {
        console.error('Error fetching staff:', error);
        res.status(500).json({ success: false, error: error.message });
    }
});

app.post('/api/staff', async (req, res) => {
    try {
        const { assignments, staffList } = req.body;

        if (!assignments || !Array.isArray(assignments) || !staffList || !Array.isArray(staffList)) {
            return res.status(400).json({ error: 'Datos de personal inválidos' });
        }

        // Upsert Staff
        for (const staff of staffList) {
            await prisma.staff.upsert({
                where: { id: staff.id },
                update: { nombre: staff.nombre, rol: staff.rol },
                create: {
                    legajo: staff.legajo || `L${Date.now()}`,
                    nombre: staff.nombre,
                    rol: staff.rol,
                    activo: true
                }
            });
        }

        // Delete and recreate assignments for these staff IDs
        const staffIds = staffList.map(s => s.id);
        await prisma.staffAssignment.deleteMany({ where: { staffId: { in: staffIds } } });

        await prisma.staffAssignment.createMany({
            data: assignments.map(a => ({
                staffId: a.staffId,
                fecha: a.fecha,
                turno_raw: a.turno_raw || '',
                es_franco: a.es_franco || false,
                tipo_ausencia: a.tipo_ausencia || null,
                comentario: a.comentario || null
            }))
        });

        console.log(`✅ Guardadas ${assignments.length} asignaciones en SQLite`);
        res.json({ success: true, count: assignments.length });
    } catch (error) {
        console.error('Error saving staff:', error);
        res.status(500).json({ error: error.message });
    }
});

// ============================================
// ENDPOINTS - ITEMS (SQLite)
// ============================================

app.get('/api/items', async (req, res) => {
    try {
        const items = await prisma.item.findMany();
        res.json({
            success: true,
            items: items.map(i => ({
                id: i.id,
                nombre: i.descripcion,
                unidad: i.unidad || 'U',
                sector: i.categoria || 'REVISAR',
                activo: true
            }))
        });
    } catch (error) {
        console.error('Error fetching items:', error);
        res.status(500).json({ error: error.message });
    }
});

app.post('/api/items', async (req, res) => {
    try {
        const { items } = req.body;

        for (const item of items) {
            const codigo = item.codigo || `ITEM_${item.id || Date.now()}`;
            await prisma.item.upsert({
                where: { codigo },
                update: { descripcion: item.nombre, unidad: item.unidad, categoria: item.sector },
                create: { codigo, descripcion: item.nombre, unidad: item.unidad, categoria: item.sector }
            });
        }

        res.json({ success: true, count: items.length });
    } catch (error) {
        console.error('Error saving items:', error);
        res.status(500).json({ error: error.message });
    }
});

// ============================================
// ENDPOINTS - RECIPES (SQLite)
// ============================================

app.get('/api/recipes', async (req, res) => {
    try {
        const recipes = await prisma.recipe.findMany({
            where: { activa: true }
        });
        res.json({
            success: true,
            recipes: recipes.map(r => ({
                id: r.id,
                aerolinea: r.aerolinea,
                iata: r.iata || '',
                clase: r.clase,
                servicio: r.servicio,
                ciclo: r.ciclo,
                categoria: r.categoria || '',
                opcion: r.opcion,
                item: r.item,
                cantidad: r.cantidad,
                unidad: r.unidad || '',
                porcentaje_carga: r.porcentaje_carga,
                imagen: r.imagen || ''
            }))
        });
    } catch (error) {
        console.error('Error fetching recipes:', error);
        res.status(500).json({ error: error.message });
    }
});

app.post('/api/recipes', async (req, res) => {
    try {
        const { recipes } = req.body;
        if (!recipes || !Array.isArray(recipes)) {
            return res.status(400).json({ error: 'Datos de recetas inválidos' });
        }

        // Clear and recreate all recipes
        await prisma.recipe.deleteMany();

        await prisma.recipe.createMany({
            data: recipes.map(r => ({
                aerolinea: r.aerolinea || '',
                iata: r.iata || null,
                clase: r.clase || 'ECONOMY',
                servicio: r.servicio || '',
                ciclo: r.ciclo || 1,
                categoria: r.categoria || null,
                opcion: r.opcion || '',
                item: r.item || '',
                cantidad: parseFloat(r.cantidad) || 1,
                unidad: r.unidad || null,
                porcentaje_carga: r.porcentaje_carga ? parseFloat(r.porcentaje_carga) : null,
                imagen: r.imagen || null,
                activa: r.activa !== false
            }))
        });

        console.log(`✅ Guardadas ${recipes.length} recetas en SQLite`);
        res.json({ success: true, count: recipes.length });
    } catch (error) {
        console.error('Error saving recipes:', error);
        res.status(500).json({ error: error.message });
    }
});

// ============================================
// ENDPOINTS - SUB-RECIPES (SQLite)
// ============================================

app.get('/api/subrecipes', async (req, res) => {
    try {
        const subRecipes = await prisma.subRecipe.findMany();
        res.json({
            success: true,
            subRecipes: subRecipes.map(sr => ({
                id: sr.id,
                aerolinea: sr.aerolinea,
                iata: sr.iata || '',
                clase: sr.clase,
                servicio: sr.servicio,
                ciclo: sr.ciclo,
                categoria: sr.categoria || '',
                opcion: sr.opcion,
                item: sr.item,
                cant_bruta: sr.cant_bruta,
                merma: sr.merma,
                cant_neta: sr.cant_neta,
                unidad: sr.unidad || ''
            }))
        });
    } catch (error) {
        console.error('Error fetching sub-recipes:', error);
        res.status(500).json({ error: error.message });
    }
});

app.post('/api/subrecipes', async (req, res) => {
    try {
        const { subRecipes } = req.body;
        if (!subRecipes || !Array.isArray(subRecipes)) {
            return res.status(400).json({ error: 'Datos de sub-recetas inválidos' });
        }

        // Clear and recreate all sub-recipes (simplest sync approach)
        await prisma.subRecipe.deleteMany();

        await prisma.subRecipe.createMany({
            data: subRecipes.map(sr => ({
                aerolinea: sr.aerolinea || '',
                iata: sr.iata || null,
                clase: sr.clase || 'ECONOMY',
                servicio: sr.servicio || '',
                ciclo: sr.ciclo || 1,
                categoria: sr.categoria || null,
                opcion: sr.opcion || '',
                item: sr.item || '',
                cant_bruta: parseFloat(sr.cant_bruta) || 0,
                merma: parseFloat(sr.merma) || 1,
                cant_neta: parseFloat(sr.cant_neta) || 0,
                unidad: sr.unidad || null
            }))
        });

        console.log(`✅ Guardadas ${subRecipes.length} sub-recetas en SQLite`);
        res.json({ success: true, count: subRecipes.length });
    } catch (error) {
        console.error('Error saving sub-recipes:', error);
        res.status(500).json({ error: error.message });
    }
});

// ============================================
// ENDPOINTS - UPLOAD (unchanged)
// ============================================

app.post('/api/upload', (req, res) => {
    try {
        const { image, name } = req.body;
        if (!image || !name) return res.status(400).json({ error: 'Faltan datos' });

        const base64Data = image.replace(/^data:image\/\w+;base64,/, "");
        const ext = (path.extname(name) || '.jpg').toLowerCase();
        const allowedExts = ['.jpg', '.jpeg', '.png', '.gif', '.webp'];

        if (!allowedExts.includes(ext)) {
            return res.status(400).json({ error: 'Tipo de archivo no permitido.' });
        }

        const filename = `${Date.now()}_${path.basename(name, ext)}${ext}`;
        const buffer = Buffer.from(base64Data, 'base64');
        fs.writeFileSync(path.join(UPLOADS_DIR, filename), buffer);

        res.json({ success: true, url: `/uploads/${filename}` });
    } catch (e) {
        console.error('Upload error:', e);
        res.status(500).json({ error: e.message });
    }
});

// ============================================
// SERVER START
// ============================================

app.listen(PORT, () => {
    console.log('');
    console.log('🚀 ================================');
    console.log(`🚀 SKYCATER MANAGER PRO SERVER`);
    console.log(`🚀 Puerto: ${PORT}`);
    console.log(`🚀 Base de Datos: SQLite (Prisma)`);
    console.log('🚀 ================================');
    console.log('');
    console.log('📌 Endpoints (SQLite):');
    console.log('   GET  /api/flights');
    console.log('   POST /api/flights');
    console.log('   GET  /api/staff');
    console.log('   POST /api/staff');
    console.log('   GET  /api/items');
    console.log('   POST /api/items');
    console.log('');
});
