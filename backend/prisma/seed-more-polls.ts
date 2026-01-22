import { PrismaClient, PollType, PollStatus, MediaType, Gender } from '@prisma/client';

const prisma = new PrismaClient();

// Single placeholder image to avoid memory issues from caching different images
const PLACEHOLDER_IMAGE = 'https://picsum.photos/seed/stylescore/600/600';

const fashionImages = Array(30).fill(PLACEHOLDER_IMAGE);

const hotOrNotTitles = [
    'Bu kombini nasıl buldunuz?',
    'Bugünkü stilim 🔥',
    'Parti için bu elbise olur mu?',
    'Yeni aldığım ceket',
    'İş görüşmesi için uygun mu?',
    'Spor şık kombin',
    'Sokak stili denemesi',
    'Minimalist look',
];

const bestPieceTitles = [
    'Hangi elbise daha güzel?',
    'Ayakkabı seçimi yapamıyorum',
    'Hangi ceket almalıyım?',
    'Çanta önerisi lütfen',
    'En güzel renk hangisi?',
    'Hangi takım daha şık?',
];

const rateItTitles = [
    'Kombine kaç puan verirsiniz?',
    'Bu stile kaç puan?',
    'Düğün için hazırlandım, puanla!',
    '1-10 arası not ver',
    'Yeni tarz deniyorum',
    'Stilimi değerlendir',
];

const userIds = ['user1', 'user2', 'user3', 'user4', 'user5', 'user6'];
const voterGenders = [Gender.MEN, Gender.WOMEN, Gender.NONBINARY];

function getRandomItem<T>(arr: T[]): T {
    return arr[Math.floor(Math.random() * arr.length)];
}

function getRandomInt(min: number, max: number): number {
    return Math.floor(Math.random() * (max - min + 1)) + min;
}

async function main() {
    console.log('🌱 Adding 30 more polls for pagination testing...');

    const pollsToCreate: any[] = [];
    let imageIndex = 0;

    for (let i = 0; i < 30; i++) {
        // Rotate through poll types
        const pollTypeIndex = i % 4;
        let pollType: PollType;
        let title: string;
        let mediaCount: number;

        switch (pollTypeIndex) {
            case 0:
                pollType = PollType.HOT_OR_NOT;
                title = getRandomItem(hotOrNotTitles);
                mediaCount = 1;
                break;
            case 1:
                pollType = PollType.BEST_PIECE;
                title = getRandomItem(bestPieceTitles);
                mediaCount = 4;
                break;
            case 2:
                pollType = PollType.RATE_IT;
                title = getRandomItem(rateItTitles);
                mediaCount = 1;
                break;
            case 3:
                pollType = PollType.COMPETITION;
                title = '';
                mediaCount = 4;
                break;
            default:
                pollType = PollType.HOT_OR_NOT;
                title = getRandomItem(hotOrNotTitles);
                mediaCount = 1;
        }

        const creatorId = userIds[i % userIds.length];
        const isCompetition = pollType === PollType.COMPETITION;

        // Create media array
        const mediaData: { url: string; type: MediaType; order: number; userId: string | null }[] = [];
        for (let m = 0; m < mediaCount; m++) {
            mediaData.push({
                url: fashionImages[(imageIndex++) % fashionImages.length],
                type: MediaType.IMAGE,
                order: m,
                userId: isCompetition ? userIds[m % userIds.length] : null,
            });
        }

        // Random vote and comment counts
        const voteCount = getRandomInt(1, 20);
        const commentCount = getRandomInt(0, 5);

        pollsToCreate.push({
            creatorId,
            type: pollType,
            title: title || null,
            status: PollStatus.ACTIVE,
            commentsAllowed: true,
            messagesAllowed: !isCompetition,
            voteCount,
            commentCount,
            isReady: true,
            participants: isCompetition ? userIds.slice(0, 4) : [],
            media: mediaData,
        });
    }

    // Create polls one by one with a small delay to ensure different createdAt timestamps
    for (let i = 0; i < pollsToCreate.length; i++) {
        const pollData = pollsToCreate[i];
        
        const poll = await prisma.poll.create({
            data: {
                creatorId: pollData.creatorId,
                type: pollData.type,
                title: pollData.title,
                status: pollData.status,
                commentsAllowed: pollData.commentsAllowed,
                messagesAllowed: pollData.messagesAllowed,
                voteCount: pollData.voteCount,
                commentCount: pollData.commentCount,
                isReady: pollData.isReady,
                participants: pollData.participants,
                media: {
                    create: pollData.media,
                },
            },
        });

        console.log(`✅ Created poll ${i + 1}/30: ${pollData.type} by ${pollData.creatorId}`);

        // Small delay to ensure different timestamps
        await new Promise(resolve => setTimeout(resolve, 50));
    }

    // Count total polls
    const totalPolls = await prisma.poll.count({ where: { status: PollStatus.ACTIVE } });
    console.log('');
    console.log(`🎉 Done! Total active polls: ${totalPolls}`);
}

main()
    .catch((e) => {
        console.error('❌ Seed failed:', e);
        process.exit(1);
    })
    .finally(async () => {
        await prisma.$disconnect();
    });
