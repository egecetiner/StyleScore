import { FastifyInstance } from 'fastify';

interface GitHubTokenRequest {
    code: string;
    redirectUri: string;
}

interface GitHubTokenResponse {
    access_token: string;
    token_type: string;
    scope: string;
}

export async function authRoutes(fastify: FastifyInstance): Promise<void> {
    // GitHub OAuth token exchange - returns access token for Firebase auth
    fastify.post<{ Body: GitHubTokenRequest }>('/github/token', async (request, reply) => {
        const { code, redirectUri } = request.body;

        if (!code) {
            return reply.status(400).send({ error: 'Authorization code is required' });
        }

        const clientId = process.env.GITHUB_CLIENT_ID;
        const clientSecret = process.env.GITHUB_CLIENT_SECRET;

        if (!clientId || !clientSecret) {
            fastify.log.error('GitHub OAuth credentials not configured');
            return reply.status(500).send({ error: 'GitHub OAuth not configured' });
        }

        try {
            // Exchange code for access token
            fastify.log.info('Exchanging GitHub code for access token...');
            const tokenResponse = await fetch('https://github.com/login/oauth/access_token', {
                method: 'POST',
                headers: {
                    'Accept': 'application/json',
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify({
                    client_id: clientId,
                    client_secret: clientSecret,
                    code,
                    redirect_uri: redirectUri,
                }),
            });

            const tokenData = await tokenResponse.json() as GitHubTokenResponse & { error?: string; error_description?: string };

            if (tokenData.error) {
                fastify.log.error(`GitHub token error: ${tokenData.error} - ${tokenData.error_description}`);
                return reply.status(400).send({
                    error: tokenData.error,
                    message: tokenData.error_description
                });
            }

            if (!tokenData.access_token) {
                fastify.log.error('No access token in GitHub response');
                return reply.status(400).send({ error: 'Failed to get access token' });
            }

            fastify.log.info('GitHub access token obtained successfully');

            // Return access token - frontend will use it with GithubAuthProvider.credential
            return reply.send({
                accessToken: tokenData.access_token,
            });

        } catch (error) {
            const errorMessage = error instanceof Error ? error.message : 'Unknown error';
            fastify.log.error(`GitHub OAuth error: ${errorMessage}`);
            return reply.status(500).send({
                error: 'Authentication failed',
                message: errorMessage
            });
        }
    });
}
