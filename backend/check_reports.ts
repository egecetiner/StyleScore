
import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

async function checkReports() {
    try {
        console.log('Checking for reports in the database...');

        // Check count
        const count = await prisma.report.count();
        console.log(`Total reports found: ${count}`);

        // Get latest reports
        const reports = await prisma.report.findMany({
            take: 5,
            orderBy: {
                createdAt: 'desc'
            },
            include: {
                reporter: {
                    select: { username: true }
                }
            }
        });

        if (reports.length > 0) {
            console.log('Latest 5 reports:');
            console.log(JSON.stringify(reports, null, 2));
        } else {
            console.log('No reports found.');
        }

    } catch (error) {
        console.error('Error querying database:', error);
    } finally {
        await prisma.$disconnect();
    }
}

checkReports();
