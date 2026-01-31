import { FastifyInstance, FastifyRequest, FastifyReply } from 'fastify';
import { authMiddleware } from '../middleware/auth.js';
import { prisma } from '../config/database.js';
import { ReportTargetType, ReportStatus } from '@prisma/client';

interface CreateReportBody {
    targetType: 'USER' | 'POLL' | 'COMMENT' | 'MESSAGE';
    targetId: string;
    reasons: string[];
}

export async function reportRoutes(fastify: FastifyInstance) {
    // Create a new report
    fastify.post<{ Body: CreateReportBody }>(
        '/',
        {
            preHandler: [authMiddleware],
        },
        async (request: FastifyRequest<{ Body: CreateReportBody }>, reply: FastifyReply) => {
            const userId = request.user?.uid;

            if (!userId) {
                return reply.status(401).send({ error: 'Unauthorized' });
            }

            const { targetType, targetId, reasons } = request.body;

            // Validate required fields
            if (!targetType || !targetId || !reasons || reasons.length === 0) {
                return reply.status(400).send({
                    error: 'Missing required fields: targetType, targetId, and reasons are required'
                });
            }

            // Validate target type
            const validTargetTypes = ['USER', 'POLL', 'COMMENT', 'MESSAGE'];
            if (!validTargetTypes.includes(targetType)) {
                return reply.status(400).send({
                    error: `Invalid targetType. Must be one of: ${validTargetTypes.join(', ')}`
                });
            }

            try {
                // Verify the target exists based on type
                let targetExists = false;

                switch (targetType) {
                    case 'USER':
                        const user = await prisma.user.findUnique({ where: { id: targetId } });
                        targetExists = !!user;
                        break;
                    case 'POLL':
                        const poll = await prisma.poll.findUnique({ where: { id: targetId } });
                        targetExists = !!poll;
                        break;
                    case 'COMMENT':
                        const comment = await prisma.comment.findUnique({ where: { id: targetId } });
                        targetExists = !!comment;
                        break;
                    case 'MESSAGE':
                        const message = await prisma.message.findUnique({ where: { id: targetId } });
                        targetExists = !!message;
                        break;
                }

                // If target doesn't exist (deleted), silently return success
                if (!targetExists) {
                    return reply.status(201).send({
                        success: true,
                        reportId: null,
                    });
                }

                // Prevent self-reporting for USER type
                if (targetType === 'USER' && targetId === userId) {
                    return reply.status(400).send({
                        error: 'You cannot report yourself'
                    });
                }

                // Check if user has already reported this target (prevent duplicates silently)
                const existingReportWhere: any = {
                    reporterId: userId,
                    targetType: targetType as ReportTargetType,
                };

                switch (targetType) {
                    case 'USER':
                        existingReportWhere.targetUserId = targetId;
                        break;
                    case 'POLL':
                        existingReportWhere.targetPollId = targetId;
                        break;
                    case 'COMMENT':
                        existingReportWhere.targetCommentId = targetId;
                        break;
                    case 'MESSAGE':
                        existingReportWhere.targetMessageId = targetId;
                        break;
                }

                const existingReport = await prisma.report.findFirst({
                    where: existingReportWhere,
                });

                // If already reported, silently return success (idempotent)
                if (existingReport) {
                    return reply.status(201).send({
                        success: true,
                        reportId: existingReport.id,
                    });
                }

                // Create the report with appropriate target field
                const reportData: any = {
                    reporterId: userId,
                    targetType: targetType as ReportTargetType,
                    reasons,
                    status: ReportStatus.PENDING,
                };

                // Set the appropriate target ID field based on type
                switch (targetType) {
                    case 'USER':
                        reportData.targetUserId = targetId;
                        break;
                    case 'POLL':
                        reportData.targetPollId = targetId;
                        break;
                    case 'COMMENT':
                        reportData.targetCommentId = targetId;
                        break;
                    case 'MESSAGE':
                        reportData.targetMessageId = targetId;
                        break;
                }

                const report = await prisma.report.create({
                    data: reportData,
                });

                return reply.status(201).send({
                    success: true,
                    reportId: report.id,
                });

            } catch (error) {
                console.error('Error creating report:', error);
                return reply.status(500).send({ error: 'Failed to create report' });
            }
        }
    );
}
