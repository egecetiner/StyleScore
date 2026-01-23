import { PrismaClient, Gender } from '@prisma/client';

const prisma = new PrismaClient();

async function seedBestPieceVotes() {
    console.log('🌱 Adding new BestPiece votes with correct format...');

    // Get all BEST_PIECE polls
    const bestPiecePolls = await prisma.poll.findMany({
        where: { type: 'BEST_PIECE' },
        select: { id: true, title: true },
    });

    if (bestPiecePolls.length === 0) {
        console.log('No BEST_PIECE polls found. Run full seed first.');
        return;
    }

    console.log(`Found ${bestPiecePolls.length} BEST_PIECE polls`);

    for (const poll of bestPiecePolls) {
        console.log(`\nAdding votes to: ${poll.title || poll.id}`);

        // Get users who haven't voted yet on this poll
        const existingVoters = await prisma.vote.findMany({
            where: { pollId: poll.id },
            select: { voterId: true },
        });
        const voterIds = new Set(existingVoters.map(v => v.voterId));

        // Define new votes with correct format
        const newVotes = [
            { voterId: 'user1', choiceIndex: 0, gender: Gender.MEN },
            { voterId: 'user2', choiceIndex: 1, gender: Gender.WOMEN },
            { voterId: 'user3', choiceIndex: 0, gender: Gender.MEN },
            { voterId: 'user4', choiceIndex: 2, gender: Gender.WOMEN },
            { voterId: 'user5', choiceIndex: 1, gender: Gender.MEN },
            { voterId: 'user6', choiceIndex: 3, gender: Gender.NONBINARY },
        ].filter(v => !voterIds.has(v.voterId));

        // Add votes
        for (const vote of newVotes) {
            try {
                await prisma.vote.create({
                    data: {
                        pollId: poll.id,
                        voterId: vote.voterId,
                        choice: { choiceIndex: vote.choiceIndex },
                        voterGender: vote.gender,
                    },
                });
                console.log(`  ✅ Added vote: user=${vote.voterId}, choiceIndex=${vote.choiceIndex}`);
            } catch (e: any) {
                if (e.code === 'P2002') {
                    console.log(`  ⚠️ User ${vote.voterId} already voted on this poll`);
                } else if (e.code === 'P2003') {
                    console.log(`  ⚠️ User ${vote.voterId} does not exist`);
                } else {
                    throw e;
                }
            }
        }

        // Update vote count on poll
        const totalVotes = await prisma.vote.count({
            where: { pollId: poll.id },
        });

        await prisma.poll.update({
            where: { id: poll.id },
            data: { voteCount: totalVotes },
        });

        console.log(`  📊 Total votes: ${totalVotes}`);
    }

    console.log('\n🎉 Done! BestPiece votes added with correct format.');
}

seedBestPieceVotes()
    .catch((e) => {
        console.error('❌ Failed:', e);
        process.exit(1);
    })
    .finally(async () => {
        await prisma.$disconnect();
    });
