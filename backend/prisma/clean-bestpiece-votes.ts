import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

async function cleanBestPieceVotes() {
    console.log('🧹 Cleaning old BestPiece votes...');

    // Get all BEST_PIECE polls
    const bestPiecePolls = await prisma.poll.findMany({
        where: { type: 'BEST_PIECE' },
        select: { id: true, title: true },
    });

    console.log(`Found ${bestPiecePolls.length} BEST_PIECE polls`);

    // Delete all votes for BEST_PIECE polls
    for (const poll of bestPiecePolls) {
        const deletedVotes = await prisma.vote.deleteMany({
            where: { pollId: poll.id },
        });
        console.log(`  - Deleted ${deletedVotes.count} votes from poll: ${poll.title || poll.id}`);

        // Reset vote count on poll
        await prisma.poll.update({
            where: { id: poll.id },
            data: { voteCount: 0 },
        });
    }

    console.log('✅ BestPiece votes cleaned!');
    console.log('');
    console.log('Now run: npx prisma db seed');
    console.log('Or create new votes with the correct format:');
    console.log('  { choiceIndex: 0 }  // User selected first media');
    console.log('  { choiceIndex: 1 }  // User selected second media');
    console.log('  { choiceIndex: 2 }  // User selected third media');
    console.log('  { choiceIndex: 3 }  // User selected fourth media');
}

cleanBestPieceVotes()
    .catch((e) => {
        console.error('❌ Failed:', e);
        process.exit(1);
    })
    .finally(async () => {
        await prisma.$disconnect();
    });
