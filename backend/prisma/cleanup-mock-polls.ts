import { PrismaClient, PollStatus } from '@prisma/client';

const prisma = new PrismaClient();

// Same user IDs used in seed-more-polls.ts
const mockUserIds = ['user1', 'user2', 'user3', 'user4', 'user5', 'user6'];

async function cleanup() {
    console.log('🧹 Cleaning up mock polls...');

    // Count polls before cleanup
    const beforeCount = await prisma.poll.count({ where: { status: PollStatus.ACTIVE } });
    console.log(`📊 Total active polls before cleanup: ${beforeCount}`);

    // Find all polls created by mock users
    const mockPolls = await prisma.poll.findMany({
        where: {
            creatorId: {
                in: mockUserIds,
            },
        },
        select: {
            id: true,
            creatorId: true,
            type: true,
        },
    });

    console.log(`🔍 Found ${mockPolls.length} mock polls to delete`);

    if (mockPolls.length === 0) {
        console.log('✅ No mock polls found. Nothing to clean up.');
        return;
    }

    // Delete related records first (due to foreign key constraints)
    const pollIds = mockPolls.map(p => p.id);

    // Delete media associated with these polls
    const deletedMedia = await prisma.media.deleteMany({
        where: {
            pollId: {
                in: pollIds,
            },
        },
    });
    console.log(`🗑️  Deleted ${deletedMedia.count} media records`);

    // Delete votes associated with these polls
    const deletedVotes = await prisma.vote.deleteMany({
        where: {
            pollId: {
                in: pollIds,
            },
        },
    });
    console.log(`🗑️  Deleted ${deletedVotes.count} vote records`);

    // Delete comments associated with these polls
    const deletedComments = await prisma.comment.deleteMany({
        where: {
            pollId: {
                in: pollIds,
            },
        },
    });
    console.log(`🗑️  Deleted ${deletedComments.count} comment records`);

    // Now delete the polls
    const deletedPolls = await prisma.poll.deleteMany({
        where: {
            id: {
                in: pollIds,
            },
        },
    });
    console.log(`🗑️  Deleted ${deletedPolls.count} polls`);

    // Count polls after cleanup
    const afterCount = await prisma.poll.count({ where: { status: PollStatus.ACTIVE } });
    console.log('');
    console.log(`✅ Cleanup complete!`);
    console.log(`📊 Total active polls after cleanup: ${afterCount}`);
    console.log(`📉 Removed ${beforeCount - afterCount} polls`);
}

cleanup()
    .catch((e) => {
        console.error('❌ Cleanup failed:', e);
        process.exit(1);
    })
    .finally(async () => {
        await prisma.$disconnect();
    });
