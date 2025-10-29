/**
 * Script pentru importul datelor din H2 în PostgreSQL
 * Rulează: npx ts-node run-import.ts
 */

import { PrismaClient } from '@prisma/client';
import * as fs from 'fs';
import * as path from 'path';

const prisma = new PrismaClient();

async function main() {
  console.log('🚀 Începe importul datelor din H2 în PostgreSQL...\n');

  try {
    // Citește fișierul SQL
    const sqlPath = path.join(__dirname, 'import-h2-data.sql');
    const sqlContent = fs.readFileSync(sqlPath, 'utf-8');

    // Șterge comentariile
    const cleanSql = sqlContent
      .split('\n')
      .filter(line => !line.trim().startsWith('--') && line.trim() !== '')
      .join('\n');

    // Împarte în comenzi SQL individuale (separate prin ;)
    const statements = cleanSql
      .split(';')
      .map(s => s.trim())
      .filter(s => s.length > 0);

    // Rulează fiecare comandă SQL
    console.log(`📥 Executare ${statements.length} comenzi SQL...\n`);
    
    for (let i = 0; i < statements.length; i++) {
      const stmt = statements[i];
      if (stmt.length > 0) {
        try {
          await prisma.$executeRawUnsafe(stmt);
          
          // Log progres la fiecare 20 de comenzi
          if ((i + 1) % 20 === 0) {
            console.log(`   ✓ ${i + 1}/${statements.length} comenzi executate...`);
          }
        } catch (error: any) {
          console.error(`❌ Eroare la comanda ${i + 1}:`, error.message);
          console.error(`SQL: ${stmt.substring(0, 100)}...`);
          // Continuă execuția pentru celelalte comenzi
        }
      }
    }

    console.log('\n✅ Import complet!\n');

    // Verificare finală
    const eventCount = await prisma.event.count();
    const seatCount = await prisma.seat.count();
    const ticketTypeCount = await prisma.ticketType.count();
    const reservationCount = await prisma.ticketReservation.count();
    const paidReservationCount = await prisma.paidReservation.count();

    console.log('📊 Statistici:');
    console.log(`   • Evenimente: ${eventCount}`);
    console.log(`   • Locuri: ${seatCount}`);
    console.log(`   • Tipuri de bilete: ${ticketTypeCount}`);
    console.log(`   • Rezervări: ${reservationCount}`);
    console.log(`   • Rezervări plătite: ${paidReservationCount}`);
    console.log('\n✨ Gata! Poți testa plata acum!');

  } catch (error) {
    console.error('❌ Eroare la import:', error);
    throw error;
  } finally {
    await prisma.$disconnect();
  }
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  });

