import { PrismaClient, Gender, PollType, PollStatus, MediaType } from '@prisma/client';

const prisma = new PrismaClient();

async function main() {
    console.log('🌱 Seeding database...');

    // Create test users
    const users = await Promise.all([
        prisma.user.upsert({
            where: { id: 'user1' },
            update: {},
            create: {
                id: 'user1',
                email: 'ali@test.com',
                username: 'ali_style',
                bio: 'Fashion enthusiast',
                avatarUrl: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=200',
                gender: Gender.MEN,
                isVerified: true,
            },
        }),
        prisma.user.upsert({
            where: { id: 'user2' },
            update: {},
            create: {
                id: 'user2',
                email: 'ayse@test.com',
                username: 'ayse_fashion',
                bio: 'Style lover ❤️',
                avatarUrl: 'https://images.unsplash.com/photo-1494790108377-be9c29b29330?w=200',
                gender: Gender.WOMEN,
                isVerified: true,
            },
        }),
        prisma.user.upsert({
            where: { id: 'user3' },
            update: {},
            create: {
                id: 'user3',
                email: 'mehmet@test.com',
                username: 'mehmet_cool',
                bio: 'Street style',
                avatarUrl: 'https://images.unsplash.com/photo-1500648767791-00dcc994a43e?w=200',
                gender: Gender.MEN,
                isVerified: false,
            },
        }),
        prisma.user.upsert({
            where: { id: 'user4' },
            update: {},
            create: {
                id: 'user4',
                email: 'zeynep@test.com',
                username: 'zeynep_chic',
                bio: 'Minimalist vibes',
                avatarUrl: 'https://images.unsplash.com/photo-1438761681033-6461ffad8d80?w=200',
                gender: Gender.WOMEN,
                isVerified: true,
            },
        }),
        prisma.user.upsert({
            where: { id: 'user5' },
            update: {},
            create: {
                id: 'user5',
                email: 'can@test.com',
                username: 'can_trendy',
                bio: 'Always trendy',
                avatarUrl: 'https://images.unsplash.com/photo-1472099645785-5658abf4ff4e?w=200',
                gender: Gender.MEN,
                isVerified: false,
            },
        }),
        prisma.user.upsert({
            where: { id: 'user6' },
            update: {},
            create: {
                id: 'user6',
                email: 'deniz@test.com',
                username: 'deniz_nb',
                bio: 'Nonbinary fashion',
                avatarUrl: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=200',
                gender: Gender.NONBINARY,
                isVerified: true,
            },
        }),
    ]);

    console.log(`✅ Created ${users.length} users`);

    // ============ 1. HOT_OR_NOT Poll ============
    const hotOrNotPoll = await prisma.poll.create({
        data: {
            creatorId: 'user1',
            type: PollType.HOT_OR_NOT,
            title: 'Bu kombinim nasıl?',
            status: PollStatus.ACTIVE,
            commentsAllowed: true,
            messagesAllowed: true,
            voteCount: 3,
            commentCount: 2,
            isReady: true,
            media: {
                create: [
                    {
                        url: 'https://images.unsplash.com/photo-1617137968427-85924c800a22?w=600',
                        type: MediaType.IMAGE,
                        order: 0,
                    },
                ],
            },
        },
    });

    // Add votes for HOT_OR_NOT
    await prisma.vote.createMany({
        data: [
            { pollId: hotOrNotPoll.id, voterId: 'user2', choice: { choice: 'HOT' }, voterGender: Gender.WOMEN },
            { pollId: hotOrNotPoll.id, voterId: 'user3', choice: { choice: 'HOT' }, voterGender: Gender.MEN },
            { pollId: hotOrNotPoll.id, voterId: 'user4', choice: { choice: 'NOT' }, voterGender: Gender.WOMEN },
        ],
    });

    // Add comments for HOT_OR_NOT
    await prisma.comment.createMany({
        data: [
            { pollId: hotOrNotPoll.id, commentorId: 'user2', content: 'Çok şık! 🔥' },
            { pollId: hotOrNotPoll.id, commentorId: 'user3', content: 'Renk uyumu harika' },
        ],
    });

    console.log('✅ Created HOT_OR_NOT poll with votes and comments');

    // ============ 2. BEST_PIECE Poll ============
    const bestPiecePoll = await prisma.poll.create({
        data: {
            creatorId: 'user2',
            type: PollType.BEST_PIECE,
            title: 'Hangi elbiseyi almalıyım?',
            status: PollStatus.ACTIVE,
            commentsAllowed: true,
            messagesAllowed: false,
            voteCount: 4,
            commentCount: 3,
            isReady: true,
            media: {
                create: [
                    {
                        url: 'https://images.unsplash.com/photo-1595777457583-95e059d581b8?w=600',
                        type: MediaType.IMAGE,
                        order: 0,
                    },
                    {
                        url: 'https://images.unsplash.com/photo-1572804013309-59a88b7e92f1?w=600',
                        type: MediaType.IMAGE,
                        order: 1,
                    },
                    {
                        url: 'https://images.unsplash.com/photo-1515372039744-b8f02a3ae446?w=600',
                        type: MediaType.IMAGE,
                        order: 2,
                    },
                    {
                        url: 'https://images.unsplash.com/photo-1539008835657-9e8e9680c956?w=600',
                        type: MediaType.IMAGE,
                        order: 3,
                    },
                ],
            },
        },
    });

    // Add votes for BEST_PIECE
    await prisma.vote.createMany({
        data: [
            { pollId: bestPiecePoll.id, voterId: 'user1', choice: { rankings: { first: 0, second: 2, third: 1, fourth: 3 } }, voterGender: Gender.MEN },
            { pollId: bestPiecePoll.id, voterId: 'user3', choice: { rankings: { first: 2, second: 0, third: 3, fourth: 1 } }, voterGender: Gender.MEN },
            { pollId: bestPiecePoll.id, voterId: 'user4', choice: { rankings: { first: 0, second: 1, third: 2, fourth: 3 } }, voterGender: Gender.WOMEN },
            { pollId: bestPiecePoll.id, voterId: 'user6', choice: { rankings: { first: 1, second: 0, third: 3, fourth: 2 } }, voterGender: Gender.NONBINARY },
        ],
    });

    // Add comments for BEST_PIECE
    await prisma.comment.createMany({
        data: [
            { pollId: bestPiecePoll.id, commentorId: 'user1', content: 'İlki çok zarif duruyor' },
            { pollId: bestPiecePoll.id, commentorId: 'user4', content: 'Hepsi güzel ama mavi olan favorim 💙' },
            { pollId: bestPiecePoll.id, commentorId: 'user6', content: 'Üçüncüyü her yere giyebilirsin' },
        ],
    });

    console.log('✅ Created BEST_PIECE poll with votes and comments');

    // ============ 3. RATE_IT Poll ============
    const rateItPoll = await prisma.poll.create({
        data: {
            creatorId: 'user4',
            type: PollType.RATE_IT,
            title: 'Bugünkü stilime puan ver',
            status: PollStatus.ACTIVE,
            commentsAllowed: true,
            messagesAllowed: true,
            voteCount: 5,
            commentCount: 2,
            isReady: true,
            media: {
                create: [
                    {
                        url: 'https://images.unsplash.com/photo-1581044777550-4cfa60707c03?w=600',
                        type: MediaType.IMAGE,
                        order: 0,
                    },
                ],
            },
        },
    });

    // Add votes for RATE_IT (ratings 1-10)
    await prisma.vote.createMany({
        data: [
            { pollId: rateItPoll.id, voterId: 'user1', choice: { rating: 9 }, voterGender: Gender.MEN },
            { pollId: rateItPoll.id, voterId: 'user2', choice: { rating: 8 }, voterGender: Gender.WOMEN },
            { pollId: rateItPoll.id, voterId: 'user3', choice: { rating: 7 }, voterGender: Gender.MEN },
            { pollId: rateItPoll.id, voterId: 'user5', choice: { rating: 9 }, voterGender: Gender.MEN },
            { pollId: rateItPoll.id, voterId: 'user6', choice: { rating: 10 }, voterGender: Gender.NONBINARY },
        ],
    });

    // Add comments for RATE_IT
    await prisma.comment.createMany({
        data: [
            { pollId: rateItPoll.id, commentorId: 'user1', content: '10 üzerinden 10! 👏' },
            { pollId: rateItPoll.id, commentorId: 'user6', content: 'Minimal ve şık, tam benim tarzım' },
        ],
    });

    console.log('✅ Created RATE_IT poll with votes and comments');

    // ============ 4. COMPETITION Poll (ACTIVE - 4 participants) ============
    const competitionPoll = await prisma.poll.create({
        data: {
            creatorId: 'user1',
            type: PollType.COMPETITION,
            status: PollStatus.ACTIVE,
            commentsAllowed: true,
            messagesAllowed: false,
            voteCount: 6,
            commentCount: 4,
            isReady: true,
            participants: ['user1', 'user3', 'user5', 'user6'], // 3 men + 1 nonbinary (allowed)
            media: {
                create: [
                    {
                        url: 'https://images.unsplash.com/photo-1617137968427-85924c800a22?w=600',
                        type: MediaType.IMAGE,
                        order: 0,
                        userId: 'user1',
                    },
                    {
                        url: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=600',
                        type: MediaType.IMAGE,
                        order: 1,
                        userId: 'user3',
                    },
                    {
                        url: 'https://images.unsplash.com/photo-1472099645785-5658abf4ff4e?w=600',
                        type: MediaType.IMAGE,
                        order: 2,
                        userId: 'user5',
                    },
                    {
                        url: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=600',
                        type: MediaType.IMAGE,
                        order: 3,
                        userId: 'user6',
                    },
                ],
            },
        },
    });

    // Add votes for COMPETITION
    await prisma.vote.createMany({
        data: [
            { pollId: competitionPoll.id, voterId: 'user2', choice: { rankings: [0, 2, 1, 3] }, voterGender: Gender.WOMEN },
            { pollId: competitionPoll.id, voterId: 'user4', choice: { rankings: [2, 0, 3, 1] }, voterGender: Gender.WOMEN },
            { pollId: competitionPoll.id, voterId: 'user1', choice: { rankings: [0, 1, 2, 3] }, voterGender: Gender.MEN },
            { pollId: competitionPoll.id, voterId: 'user3', choice: { rankings: [1, 0, 3, 2] }, voterGender: Gender.MEN },
            { pollId: competitionPoll.id, voterId: 'user5', choice: { rankings: [2, 3, 0, 1] }, voterGender: Gender.MEN },
            { pollId: competitionPoll.id, voterId: 'user6', choice: { rankings: [3, 2, 1, 0] }, voterGender: Gender.NONBINARY },
        ],
    });

    // Add comments for COMPETITION
    await prisma.comment.createMany({
        data: [
            { pollId: competitionPoll.id, commentorId: 'user2', content: 'Çok zorlu bir yarışma! 🔥' },
            { pollId: competitionPoll.id, commentorId: 'user4', content: 'Herkes çok iyi giyinmiş' },
            { pollId: competitionPoll.id, commentorId: 'user1', content: 'Teşekkürler herkese!' },
            { pollId: competitionPoll.id, commentorId: 'user6', content: 'Eğlenceli oldu 🎉' },
        ],
    });

    console.log('✅ Created ACTIVE COMPETITION poll with votes and comments');

    // ============ 5. COMPETITION Poll (ACCUMULATING - waiting for 1 more participant) ============
    // This competition has 3 MEN participants, waiting for 1 more (MEN or NONBINARY/OTHER can join)
    const waitingCompetitionPoll = await prisma.poll.create({
        data: {
            creatorId: 'user1',
            type: PollType.COMPETITION,
            status: PollStatus.ACCUMULATING,
            commentsAllowed: true,
            messagesAllowed: false,
            voteCount: 0,
            commentCount: 0,
            isReady: false,
            participants: ['user1', 'user3', 'user5'], // 3 MEN, waiting for 4th
            media: {
                create: [
                    {
                        url: 'https://images.unsplash.com/photo-1617137968427-85924c800a22?w=600',
                        type: MediaType.IMAGE,
                        order: 0,
                        userId: 'user1',
                    },
                    {
                        url: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=600',
                        type: MediaType.IMAGE,
                        order: 1,
                        userId: 'user3',
                    },
                    {
                        url: 'https://images.unsplash.com/photo-1472099645785-5658abf4ff4e?w=600',
                        type: MediaType.IMAGE,
                        order: 2,
                        userId: 'user5',
                    },
                ],
            },
        },
    });

    console.log('✅ Created ACCUMULATING COMPETITION poll (3 MEN, waiting for 4th participant)');

    // Update user poll counts
    await prisma.user.update({ where: { id: 'user1' }, data: { pollsCount: 3 } });
    await prisma.user.update({ where: { id: 'user2' }, data: { pollsCount: 1 } });
    await prisma.user.update({ where: { id: 'user4' }, data: { pollsCount: 1 } });

    console.log('✅ Updated user poll counts');

    console.log('');
    console.log('🎉 Seed completed successfully!');
    console.log('');
    console.log('Created polls:');
    console.log(`  - HOT_OR_NOT: ${hotOrNotPoll.id}`);
    console.log(`  - BEST_PIECE: ${bestPiecePoll.id}`);
    console.log(`  - RATE_IT: ${rateItPoll.id}`);
    console.log(`  - COMPETITION (ACTIVE): ${competitionPoll.id}`);
    console.log(`  - COMPETITION (ACCUMULATING): ${waitingCompetitionPoll.id}`);
}

main()
    .catch((e) => {
        console.error('❌ Seed failed:', e);
        process.exit(1);
    })
    .finally(async () => {
        await prisma.$disconnect();
    });
