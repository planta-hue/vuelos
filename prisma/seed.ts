import { PrismaClient } from '@prisma/client';
import * as fs from 'fs';
import * as path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const prisma = new PrismaClient();

const DATA_DIR = path.join(__dirname, '..', 'BD CSV');

async function main() {
    console.log('🌱 Starting database seed...');

    // --- 1. SEED STAFF ---
    console.log('  ➡️ Seeding Staff...');
    const staffFilePath = path.join(DATA_DIR, 'BD_PERSONAL_NORMALIZADA.csv.txt');

    if (fs.existsSync(staffFilePath)) {
        const content = fs.readFileSync(staffFilePath, 'utf-8');
        const lines = content.split('\n').filter(l => l.trim());
        const dataLines = lines[0].includes('FECHA') ? lines.slice(1) : lines;

        const staffMap = new Map<string, { legajo: string; nombre: string; rol: string; dni?: string }>();
        const assignmentsRaw: { staffNombre: string; fecha: string; turno_raw: string; es_franco: boolean; tipo_ausencia: string; comentario: string }[] = [];

        for (const line of dataLines) {
            const cols = line.split(',');
            const nombre = cols[1]?.trim().toUpperCase();
            const rol = cols[2]?.trim() || 'OPERARIO';
            const fecha = cols[0]?.trim();
            const horaIn = cols[3]?.trim();
            const horaOut = cols[4]?.trim();
            const esFranco = cols[5]?.trim() === '1';
            const tipo = cols[6]?.trim() || '';
            const comentario = cols[7]?.trim() || '';

            if (nombre && !staffMap.has(nombre)) {
                staffMap.set(nombre, { legajo: `L${staffMap.size + 1}`, nombre, rol, dni: undefined });
            }
            if (nombre && fecha) {
                assignmentsRaw.push({
                    staffNombre: nombre,
                    fecha,
                    turno_raw: (horaIn && horaOut) ? `${horaIn} - ${horaOut}` : '',
                    es_franco: esFranco,
                    tipo_ausencia: tipo,
                    comentario
                });
            }
        }

        // Insert Staff
        for (const staff of staffMap.values()) {
            await prisma.staff.upsert({
                where: { legajo: staff.legajo },
                update: { nombre: staff.nombre, rol: staff.rol },
                create: { legajo: staff.legajo, nombre: staff.nombre, rol: staff.rol, activo: true }
            });
        }
        console.log(`    ✅ ${staffMap.size} staff members upserted.`);

        // Get IDs
        const dbStaff = await prisma.staff.findMany();
        const staffIdMap = new Map(dbStaff.map(s => [s.nombre, s.id]));

        // Insert Assignments
        let assignmentCount = 0;
        for (const a of assignmentsRaw) {
            const staffId = staffIdMap.get(a.staffNombre);
            if (staffId) {
                await prisma.staffAssignment.create({
                    data: {
                        staffId,
                        fecha: a.fecha,
                        turno_raw: a.turno_raw,
                        es_franco: a.es_franco,
                        tipo_ausencia: a.tipo_ausencia || null,
                        comentario: a.comentario || null
                    }
                });
                assignmentCount++;
            }
        }
        console.log(`    ✅ ${assignmentCount} assignments created.`);
    } else {
        console.log('    ⚠️ Staff file not found. Skipping...');
    }

    // --- 2. SEED FLIGHTS ---
    console.log('  ➡️ Seeding Flights...');
    const flightsFilePath = path.join(DATA_DIR, 'BD PROGRAMACION.csv');
    if (fs.existsSync(flightsFilePath)) {
        const content = fs.readFileSync(flightsFilePath, 'utf-8');
        const lines = content.split('\n').filter(l => l.trim());
        const dataLines = lines.slice(1); // Skip header

        let flightCount = 0;
        for (const line of dataLines) {
            const cols = line.split(',');
            await prisma.flight.create({
                data: {
                    fecha: cols[1]?.split(' ')[0] || '',
                    n_vuelo: cols[6] || '-',
                    aerolinea: cols[4] || '',
                    matricula: cols[3] || null,
                    ruta: cols[5] || '',
                    std_time: cols[7]?.substring(0, 5) || null,
                    estado: 'PROGRAMADO'
                }
            });
            flightCount++;
        }
        console.log(`    ✅ ${flightCount} flights created.`);
    } else {
        console.log('    ⚠️ Flights file not found. Skipping...');
    }

    // --- 3. SEED ITEMS ---
    console.log('  ➡️ Seeding Items...');
    const itemsFilePath = path.join(DATA_DIR, 'BD_ITEMS.csv');
    if (fs.existsSync(itemsFilePath)) {
        const content = fs.readFileSync(itemsFilePath, 'utf-8');
        const lines = content.split('\n').filter(l => l.trim()).slice(1);

        let itemCount = 0;
        for (const line of lines) {
            const cols = line.split(',');
            const codigo = cols[0]?.trim();
            const nombre = cols.slice(1, cols.length - 3).join(',').replace(/"/g, '').trim();
            const unidad = cols[cols.length - 3]?.replace(/"/g, '').trim();

            if (codigo && nombre) {
                await prisma.item.upsert({
                    where: { codigo },
                    update: { descripcion: nombre, unidad },
                    create: { codigo, descripcion: nombre, unidad, categoria: cols[cols.length - 2] }
                });
                itemCount++;
            }
        }
        console.log(`    ✅ ${itemCount} items upserted.`);
    } else {
        console.log('    ⚠️ Items file not found. Skipping...');
    }

    // --- 4. SEED RECIPES ---
    console.log('  ➡️ Seeding Recipes...');
    const recipeFiles = [
        { file: 'BD 3.1 Copa - Economy.csv', clase: 'ECONOMY', isCrew: false },
        { file: 'DB 3.2 Copa - Business.csv', clase: 'BUSINESS', isCrew: false },
        { file: 'DB 3.3 Copa - Crew.csv', clase: 'CREW', isCrew: true }
    ];

    let totalRecipes = 0;
    for (const { file, clase, isCrew } of recipeFiles) {
        const filePath = path.join(DATA_DIR, file);
        if (fs.existsSync(filePath)) {
            const content = fs.readFileSync(filePath, 'utf-8');
            const lines = content.split('\n').filter(l => l.trim()).slice(1);

            for (const line of lines) {
                const cols = line.split(',');
                // Eco/Biz: AEROLINEA,IATA,CLASE,SERVICIO,CICLO,CATEGORIA,OPCION,ITEM,CANTIDAD,UNIDAD
                // Crew:    AEROLINEA,IATA,CLASE,SERVICIO,CICLO,CATEGORIA,OPCION,PORCENTAJE_CARGA,ITEM,CANTIDAD,UNIDAD
                const itemIndex = isCrew ? 8 : 7;
                const cantidadIndex = isCrew ? 9 : 8;
                const unidadIndex = isCrew ? 10 : 9;
                const porcentajeIndex = isCrew ? 7 : null;

                await prisma.recipe.create({
                    data: {
                        aerolinea: cols[0]?.trim() || '',
                        iata: cols[1]?.trim() || null,
                        clase: clase,
                        servicio: cols[3]?.trim() || '',
                        ciclo: parseInt(cols[4]) || 1,
                        categoria: cols[5]?.trim() || null,
                        opcion: cols[6]?.trim() || '',
                        item: cols[itemIndex]?.trim().replace(/"/g, '') || '',
                        cantidad: parseFloat(cols[cantidadIndex]) || 1,
                        unidad: cols[unidadIndex]?.trim() || null,
                        porcentaje_carga: porcentajeIndex !== null ? parseFloat(cols[porcentajeIndex]) || null : null,
                        activa: true
                    }
                });
                totalRecipes++;
            }
        }
    }
    console.log(`    ✅ ${totalRecipes} recipes created.`);

    console.log('🌱 Seed complete!');
}

main()
    .catch(e => {
        console.error('❌ Seed error:', e);
        process.exit(1);
    })
    .finally(async () => {
        await prisma.$disconnect();
    });
