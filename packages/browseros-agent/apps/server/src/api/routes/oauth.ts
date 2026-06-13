/**
 * @license
 * Copyright 2025 BrowserOS
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * OAuth routes for subscription-based LLM provider authentication.
 */

import { Hono } from 'hono'
import {
  getOAuthProvider,
  OAUTH_PROVIDERS,
} from '../../lib/clients/oauth/providers'
import type { OAuthTokenManager } from '../../lib/clients/oauth/token-manager'
import { logger } from '../../lib/logger'

const VALID_PROVIDER_IDS = new Set(Object.keys(OAUTH_PROVIDERS))

const TRUSTED_REDIRECT_HOSTS = new Set(['127.0.0.1', 'localhost'])

function isSafeRedirectUrl(url: string | undefined): boolean {
  if (!url) return true
  try {
    const parsed = new URL(url)
    return TRUSTED_REDIRECT_HOSTS.has(parsed.hostname)
  } catch {
    return false
  }
}

interface OAuthRouteDeps {
  tokenManager: OAuthTokenManager
}

export function createOAuthRoutes(deps: OAuthRouteDeps) {
  const { tokenManager } = deps

  return new Hono()
    .get('/:provider/start', async (c) => {
      const providerId = c.req.param('provider')
      const redirectBackUrl = c.req.query('redirect')

      if (!VALID_PROVIDER_IDS.has(providerId)) {
        return c.json({ error: 'Unknown OAuth provider' }, 400)
      }

      if (!isSafeRedirectUrl(redirectBackUrl)) {
        return c.json({ error: 'Invalid redirect URL' }, 400)
      }

      const provider = getOAuthProvider(providerId)
      if (!provider) {
        return c.json({ error: 'Unknown OAuth provider' }, 400)
      }

      try {
        // Device Code flow: return JSON with user code for the extension to display
        if (provider.authFlow === 'device-code') {
          const result = await tokenManager.startDeviceCodeFlow(providerId)
          return c.json({
            userCode: result.userCode,
            verificationUri: result.verificationUri,
            expiresIn: result.expiresIn,
          })
        }

        // PKCE flow: redirect to auth server
        const authUrl = await tokenManager.generateAuthorizationUrl(
          providerId,
          redirectBackUrl,
        )
        return c.redirect(authUrl)
      } catch (error) {
        logger.error('Failed to start OAuth flow', {
          provider: providerId,
          error: error instanceof Error ? error.message : String(error),
        })

        const message =
          error instanceof Error
            ? error.message
            : 'Failed to start authentication.'

        // Port conflict — clear actionable message
        const status =
          error instanceof Error && error.message.includes('callback port')
            ? 503
            : 500

        return c.json({ error: message }, status)
      }
    })

    .post('/:provider/token', async (c) => {
      const providerId = c.req.param('provider')
      if (!VALID_PROVIDER_IDS.has(providerId)) {
        return c.json({ error: 'Unknown OAuth provider' }, 400)
      }

      try {
        const body = await c.req.json()
        if (!body.accessToken) return c.text('Missing accessToken', 400)

        tokenManager.storeTokens(providerId, {
          accessToken: body.accessToken,
          refreshToken: body.refreshToken ?? '',
          expiresIn: body.expiresIn ?? 0,
        })
        logger.info('OAuth tokens stored from client', {
          provider: providerId,
        })
        return c.json({ ok: true })
      } catch (error) {
        logger.error('Failed to store OAuth token', {
          provider: providerId,
          error: error instanceof Error ? error.message : String(error),
        })
        return c.text('Failed to store token', 500)
      }
    })

    .get('/:provider/status', (c) => {
      const providerId = c.req.param('provider')
      const status = tokenManager.getStatus(providerId)
      return c.json(status)
    })

    .delete('/:provider', (c) => {
      const providerId = c.req.param('provider')
      tokenManager.deleteTokens(providerId)
      logger.info('OAuth tokens deleted', { provider: providerId })
      return c.json({ success: true })
    })
}
