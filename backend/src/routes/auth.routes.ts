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

    // Facebook OAuth token exchange - returns access token for Firebase auth
    fastify.post<{ Body: { code: string; redirectUri: string } }>('/facebook/token', async (request, reply) => {
        const { code, redirectUri } = request.body;

        if (!code) {
            return reply.status(400).send({ error: 'Authorization code is required' });
        }

        const appId = process.env.FACEBOOK_APP_ID;
        const appSecret = process.env.FACEBOOK_APP_SECRET;

        if (!appId || !appSecret) {
            fastify.log.error('Facebook OAuth credentials not configured');
            return reply.status(500).send({ error: 'Facebook OAuth not configured' });
        }

        try {
            // Exchange code for access token
            fastify.log.info('Exchanging Facebook code for access token...');
            const tokenUrl = new URL('https://graph.facebook.com/v18.0/oauth/access_token');
            tokenUrl.searchParams.set('client_id', appId);
            tokenUrl.searchParams.set('client_secret', appSecret);
            tokenUrl.searchParams.set('redirect_uri', redirectUri);
            tokenUrl.searchParams.set('code', code);

            const tokenResponse = await fetch(tokenUrl.toString());
            const tokenData = await tokenResponse.json() as {
                access_token?: string;
                token_type?: string;
                expires_in?: number;
                error?: { message: string; type: string; code: number };
            };

            if (tokenData.error) {
                fastify.log.error(`Facebook token error: ${tokenData.error.message}`);
                return reply.status(400).send({
                    error: tokenData.error.type,
                    message: tokenData.error.message
                });
            }

            if (!tokenData.access_token) {
                fastify.log.error('No access token in Facebook response');
                return reply.status(400).send({ error: 'Failed to get access token' });
            }

            fastify.log.info('Facebook access token obtained successfully');

            // Return access token - frontend will use it with FacebookAuthProvider.credential
            return reply.send({
                accessToken: tokenData.access_token,
            });

        } catch (error) {
            const errorMessage = error instanceof Error ? error.message : 'Unknown error';
            fastify.log.error(`Facebook OAuth error: ${errorMessage}`);
            return reply.status(500).send({
                error: 'Authentication failed',
                message: errorMessage
            });
        }
    });
}
