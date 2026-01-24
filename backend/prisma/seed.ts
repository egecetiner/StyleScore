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
            goProfileAllowed: true,
            voteCount: 3,
            commentCount: 2,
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
            goProfileAllowed: false,
            voteCount: 4,
            commentCount: 3,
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

    // Add votes for BEST_PIECE (choiceIndex = selected media index)
    await prisma.vote.createMany({
        data: [
            { pollId: bestPiecePoll.id, voterId: 'user1', choice: { choiceIndex: 0 }, voterGender: Gender.MEN },
            { pollId: bestPiecePoll.id, voterId: 'user3', choice: { choiceIndex: 2 }, voterGender: Gender.MEN },
            { pollId: bestPiecePoll.id, voterId: 'user4', choice: { choiceIndex: 0 }, voterGender: Gender.WOMEN },
            { pollId: bestPiecePoll.id, voterId: 'user6', choice: { choiceIndex: 1 }, voterGender: Gender.NONBINARY },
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
            goProfileAllowed: true,
            voteCount: 5,
            commentCount: 2,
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

    // Add votes for RATE_IT (ratings array with mediaIndex and score 1-10)
    await prisma.vote.createMany({
        data: [
            { pollId: rateItPoll.id, voterId: 'user1', choice: { ratings: [{ mediaIndex: 0, score: 9 }] }, voterGender: Gender.MEN },
            { pollId: rateItPoll.id, voterId: 'user2', choice: { ratings: [{ mediaIndex: 0, score: 8 }] }, voterGender: Gender.WOMEN },
            { pollId: rateItPoll.id, voterId: 'user3', choice: { ratings: [{ mediaIndex: 0, score: 7 }] }, voterGender: Gender.MEN },
            { pollId: rateItPoll.id, voterId: 'user5', choice: { ratings: [{ mediaIndex: 0, score: 9 }] }, voterGender: Gender.MEN },
            { pollId: rateItPoll.id, voterId: 'user6', choice: { ratings: [{ mediaIndex: 0, score: 10 }] }, voterGender: Gender.NONBINARY },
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
            goProfileAllowed: false,
            voteCount: 6,
            commentCount: 4,
            competitionEntries: {
                create: [
                    { userId: 'user1', joinedAt: new Date(), mediaUrl: 'https://images.unsplash.com/photo-1617137968427-85924c800a22?w=600' },
                    { userId: 'user3', joinedAt: new Date(), mediaUrl: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=600' },
                    { userId: 'user5', joinedAt: new Date(), mediaUrl: 'https://images.unsplash.com/photo-1472099645785-5658abf4ff4e?w=600' },
                    { userId: 'user6', joinedAt: new Date(), mediaUrl: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=600' },
                ]
            },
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
            resultsByGender: {
                // Pre-calculated points for the 6 votes below
                // Points: 1st=10, 2nd=6, 3rd=3, 4th=0
                choice0: { all: 45, men: 26, women: 10, nonbinary: 9, others: 0 },
                choice1: { all: 31, men: 18, women: 7, nonbinary: 6, others: 0 },
                choice2: { all: 32, men: 19, women: 10, nonbinary: 3, others: 0 },
                choice3: { all: 6, men: 3, women: 3, nonbinary: 0, others: 0 },
                count: 6
            }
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
            goProfileAllowed: false,
            voteCount: 0,
            commentCount: 0,
            competitionEntries: {
                create: [
                    { userId: 'user1', joinedAt: new Date(), mediaUrl: 'https://images.unsplash.com/photo-1617137968427-85924c800a22?w=600' },
                    { userId: 'user3', joinedAt: new Date(), mediaUrl: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=600' },
                    { userId: 'user5', joinedAt: new Date(), mediaUrl: 'https://images.unsplash.com/photo-1472099645785-5658abf4ff4e?w=600' },
                ]
            },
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

    // ============ 6. BEST_PIECE Poll 2 (Clear Winner) ============
    const bestPiecePoll2 = await prisma.poll.create({
        data: {
            creatorId: 'user3',
            type: PollType.BEST_PIECE,
            title: 'Hangi sneaker daha iyi? 👟',
            status: PollStatus.ACTIVE,
            commentsAllowed: true,
            goProfileAllowed: false,
            voteCount: 5,
            commentCount: 2,
            media: {
                create: [
                    { url: 'https://images.unsplash.com/photo-1552346154-21d32810aba3?w=600', type: MediaType.IMAGE, order: 0 },
                    { url: 'https://images.unsplash.com/photo-1543508282-6319a3e2621f?w=600', type: MediaType.IMAGE, order: 1 },
                    { url: 'https://images.unsplash.com/photo-1560769629-975e1216f110?w=600', type: MediaType.IMAGE, order: 2 },
                    { url: 'https://images.unsplash.com/photo-1595950653106-6c9ebd614d3a?w=600', type: MediaType.IMAGE, order: 3 },
                ],
            },
        },
    });

    await prisma.vote.createMany({
        data: [
            { pollId: bestPiecePoll2.id, voterId: 'user1', choice: { choiceIndex: 0 }, voterGender: Gender.MEN },
            { pollId: bestPiecePoll2.id, voterId: 'user2', choice: { choiceIndex: 0 }, voterGender: Gender.WOMEN },
            { pollId: bestPiecePoll2.id, voterId: 'user4', choice: { choiceIndex: 0 }, voterGender: Gender.WOMEN },
            { pollId: bestPiecePoll2.id, voterId: 'user5', choice: { choiceIndex: 2 }, voterGender: Gender.MEN },
            { pollId: bestPiecePoll2.id, voterId: 'user6', choice: { choiceIndex: 0 }, voterGender: Gender.NONBINARY },
        ],
    });

    await prisma.comment.createMany({
        data: [
            { pollId: bestPiecePoll2.id, commentorId: 'user2', content: 'Nike her zaman favorim!' },
            { pollId: bestPiecePoll2.id, commentorId: 'user5', content: '3. sıradaki model de fena değil' },
        ],
    });
    console.log('✅ Created BEST_PIECE poll 2 (Sneakers)');

    // ============ 7. BEST_PIECE Poll 3 (Close Call) ============
    const bestPiecePoll3 = await prisma.poll.create({
        data: {
            creatorId: 'user2',
            type: PollType.BEST_PIECE,
            title: 'Yaz akşamı için hangisi? 🌅',
            status: PollStatus.ACTIVE,
            commentsAllowed: true,
            goProfileAllowed: true,
            voteCount: 4,
            commentCount: 1,
            media: {
                create: [
                    { url: 'https://images.unsplash.com/photo-1496747611176-843222e1e57c?w=600', type: MediaType.IMAGE, order: 0 },
                    { url: 'https://images.unsplash.com/photo-1502716119720-b23a93e5fe1b?w=600', type: MediaType.IMAGE, order: 1 },
                ],
            },
        },
    });

    await prisma.vote.createMany({
        data: [
            { pollId: bestPiecePoll3.id, voterId: 'user1', choice: { choiceIndex: 0 }, voterGender: Gender.MEN },
            { pollId: bestPiecePoll3.id, voterId: 'user3', choice: { choiceIndex: 1 }, voterGender: Gender.MEN },
            { pollId: bestPiecePoll3.id, voterId: 'user4', choice: { choiceIndex: 0 }, voterGender: Gender.WOMEN },
            { pollId: bestPiecePoll3.id, voterId: 'user6', choice: { choiceIndex: 1 }, voterGender: Gender.NONBINARY },
        ],
    });
    console.log('✅ Created BEST_PIECE poll 3 (Summer Outfit)');

    // ============ 8. COMPETITION Poll 2 (Clear Winner) ============
    const compPoll2 = await prisma.poll.create({
        data: {
            creatorId: 'user5',
            type: PollType.COMPETITION,
            status: PollStatus.ACTIVE,
            commentsAllowed: true,
            goProfileAllowed: true,
            voteCount: 5,
            commentCount: 2,
            competitionEntries: {
                create: [
                    { userId: 'user1', joinedAt: new Date(), mediaUrl: 'https://images.unsplash.com/photo-1487222477894-8943e31ef7b2?w=600' },
                    { userId: 'user3', joinedAt: new Date(), mediaUrl: 'https://images.unsplash.com/photo-1480455624313-e29b44bbfde1?w=600' },
                    { userId: 'user5', joinedAt: new Date(), mediaUrl: 'https://images.unsplash.com/photo-1519085360753-af0119f7cbe7?w=600' },
                    { userId: 'user6', joinedAt: new Date(), mediaUrl: 'https://images.unsplash.com/photo-1500648767791-00dcc994a43e?w=600' },
                ]
            },
            resultsByGender: {
                // Mock results for seed
                choice0: { all: 20, men: 10, women: 10, nonbinary: 0, others: 0 },
                choice1: { all: 15, men: 5, women: 10, nonbinary: 0, others: 0 },
                choice2: { all: 30, men: 15, women: 15, nonbinary: 0, others: 0 },
                choice3: { all: 40, men: 20, women: 20, nonbinary: 0, others: 0 },
                count: 5
            },
        },
    });

    await prisma.vote.createMany({
        data: [
            // User 6 wins most 1st place votes
            { pollId: compPoll2.id, voterId: 'user2', choice: { rankings: [3, 0, 1, 2] }, voterGender: Gender.WOMEN },
            { pollId: compPoll2.id, voterId: 'user4', choice: { rankings: [3, 1, 0, 2] }, voterGender: Gender.WOMEN },
            { pollId: compPoll2.id, voterId: 'user1', choice: { rankings: [3, 0, 2, 1] }, voterGender: Gender.MEN },
            { pollId: compPoll2.id, voterId: 'user3', choice: { rankings: [0, 3, 1, 2] }, voterGender: Gender.MEN },
            { pollId: compPoll2.id, voterId: 'user5', choice: { rankings: [3, 2, 0, 1] }, voterGender: Gender.MEN },
        ],
    });
    console.log('✅ Created COMPETITION poll 2 (Street Style)');

    // ============ 9. COMPETITION Poll 3 (Mixed) ============
    const compPoll3 = await prisma.poll.create({
        data: {
            creatorId: 'user2',
            type: PollType.COMPETITION,
            status: PollStatus.ACTIVE,
            commentsAllowed: false,
            voteCount: 4,
            competitionEntries: {
                create: [
                    { userId: 'user2', joinedAt: new Date(), mediaUrl: 'https://images.unsplash.com/photo-1515886657613-9f3515b0c78f?w=600' },
                    { userId: 'user4', joinedAt: new Date(), mediaUrl: 'https://images.unsplash.com/photo-1529139574466-a302c2d56aee?w=600' },
                    { userId: 'user1', joinedAt: new Date(), mediaUrl: 'https://images.unsplash.com/photo-1496345875659-11f7dd282d1d?w=600' },
                    { userId: 'user3', joinedAt: new Date(), mediaUrl: 'https://images.unsplash.com/photo-1506634572416-48cdfe530110?w=600' },
                ]
            },
            resultsByGender: {
                // Mock results for seed
                choice0: { all: 25, men: 15, women: 10, nonbinary: 0, others: 0 },
                choice1: { all: 25, men: 15, women: 10, nonbinary: 0, others: 0 },
                choice2: { all: 25, men: 15, women: 10, nonbinary: 0, others: 0 },
                choice3: { all: 25, men: 15, women: 10, nonbinary: 0, others: 0 },
                count: 4
            },
            media: {
                create: [
                    { url: 'https://images.unsplash.com/photo-1515886657613-9f3515b0c78f?w=600', type: MediaType.IMAGE, order: 0, userId: 'user2' },
                    { url: 'https://images.unsplash.com/photo-1529139574466-a302c2d56aee?w=600', type: MediaType.IMAGE, order: 1, userId: 'user4' },
                    { url: 'https://images.unsplash.com/photo-1496345875659-11f7dd282d1d?w=600', type: MediaType.IMAGE, order: 2, userId: 'user1' },
                    { url: 'https://images.unsplash.com/photo-1506634572416-48cdfe530110?w=600', type: MediaType.IMAGE, order: 3, userId: 'user3' },
                ],
            },
        },
    });

    await prisma.vote.createMany({
        data: [
            { pollId: compPoll3.id, voterId: 'user5', choice: { rankings: [0, 1, 2, 3] }, voterGender: Gender.MEN },
            { pollId: compPoll3.id, voterId: 'user6', choice: { rankings: [1, 0, 3, 2] }, voterGender: Gender.NONBINARY },
            { pollId: compPoll3.id, voterId: 'user1', choice: { rankings: [2, 3, 0, 1] }, voterGender: Gender.MEN },
            { pollId: compPoll3.id, voterId: 'user3', choice: { rankings: [3, 2, 1, 0] }, voterGender: Gender.MEN },
        ],
    });
    console.log('✅ Created COMPETITION poll 3 (Formal)');

    // ============ 10. COMPETITION Poll 4 (Close Race) ============
    const compPoll4 = await prisma.poll.create({
        data: {
            creatorId: 'user6',
            type: PollType.COMPETITION,
            status: PollStatus.ACTIVE,
            commentsAllowed: true,
            voteCount: 6,
            competitionEntries: {
                create: [
                    { userId: 'user1', joinedAt: new Date(), mediaUrl: 'https://images.unsplash.com/photo-1584917865442-de89df76afd3?w=600' },
                    { userId: 'user3', joinedAt: new Date(), mediaUrl: 'https://images.unsplash.com/photo-1611591437281-460bfbe1220a?w=600' },
                    { userId: 'user5', joinedAt: new Date(), mediaUrl: 'https://images.unsplash.com/photo-1551107696-a4b0c5a0d9a2?w=600' },
                    { userId: 'user6', joinedAt: new Date(), mediaUrl: 'https://images.unsplash.com/photo-1499996860823-5214fcc65f8f?w=600' },
                ]
            },
            resultsByGender: {
                // Mock results for seed
                choice0: { all: 28, men: 14, women: 14, nonbinary: 0, others: 0 },
                choice1: { all: 28, men: 14, women: 14, nonbinary: 0, others: 0 },
                choice2: { all: 28, men: 14, women: 14, nonbinary: 0, others: 0 },
                choice3: { all: 28, men: 14, women: 14, nonbinary: 0, others: 0 },
                count: 6
            },
            media: {
                create: [
                    { url: 'https://images.unsplash.com/photo-1584917865442-de89df76afd3?w=600', type: MediaType.IMAGE, order: 0, userId: 'user1' },
                    { url: 'https://images.unsplash.com/photo-1611591437281-460bfbe1220a?w=600', type: MediaType.IMAGE, order: 1, userId: 'user3' },
                    { url: 'https://images.unsplash.com/photo-1551107696-a4b0c5a0d9a2?w=600', type: MediaType.IMAGE, order: 2, userId: 'user5' },
                    { url: 'https://images.unsplash.com/photo-1499996860823-5214fcc65f8f?w=600', type: MediaType.IMAGE, order: 3, userId: 'user6' },
                ],
            },
        },
    });

    await prisma.vote.createMany({
        data: [
            { pollId: compPoll4.id, voterId: 'user2', choice: { rankings: [0, 1, 2, 3] }, voterGender: Gender.WOMEN },
            { pollId: compPoll4.id, voterId: 'user4', choice: { rankings: [1, 0, 3, 2] }, voterGender: Gender.WOMEN },
            { pollId: compPoll4.id, voterId: 'user5', choice: { rankings: [2, 3, 0, 1] }, voterGender: Gender.MEN },
            { pollId: compPoll4.id, voterId: 'user6', choice: { rankings: [3, 2, 1, 0] }, voterGender: Gender.NONBINARY },
            { pollId: compPoll4.id, voterId: 'user1', choice: { rankings: [0, 2, 1, 3] }, voterGender: Gender.MEN },
            { pollId: compPoll4.id, voterId: 'user3', choice: { rankings: [1, 3, 0, 2] }, voterGender: Gender.MEN },
        ],
    });
    console.log('✅ Created COMPETITION poll 4 (Accessories)');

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
