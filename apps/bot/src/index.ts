import type { Server } from 'node:http'
import { DiscordAPIError, Events } from 'discord.js'
import { announceCommandOn } from './discord/announce-command'
import { createDiscordClient, logGatewayErrors } from './discord/client'
import { lobbyChannelsOn, scheduleLobbySweep } from './discord/lobby-channels'
import {
  readDiscordGuildId,
  reportPresence,
  reportPresenceSnapshot,
  schedulePresenceSnapshots,
} from './discord/presence'
import { queueBoardMessageOn } from './discord/queue-board-message'
import { supportChannelOn } from './discord/support-channel'
import { readDiscordBotToken } from './discord/token'
import { welcomeOn } from './discord/welcome'
import { logger } from './logger'
import { postBotEvent } from './platform/client'
import { handlePlatformEvent } from './webhook/handlers'
import { RoleOrder } from './webhook/handlers/role-order'
import { createWebhookServer, readWebhookSecret } from './webhook/server'

/**
 * Boots the bot — issue #168.
 *
 * Both secrets are read before anything else runs, the same order the API
 * already enforces (`secrets-at-boot.e2e-spec.ts`): a missing or placeholder
 * value must stop the process on the first line, not fail after it has
 * already authenticated to Discord or started accepting webhook traffic it
 * cannot yet act on. `DISCORD_GUILD_ID` joins them in production (2026-09-23
 * review) — see `readDiscordGuildId`.
 */
export async function main(): Promise<void> {
  const webhookSecret = readWebhookSecret()
  const token = readDiscordBotToken()
  readDiscordGuildId()

  const supportChannelId = process.env.DISCORD_SUPPORT_CHANNEL_ID
  const client = createDiscordClient({ readMessages: Boolean(supportChannelId) })
  logGatewayErrors(client, logger)
  // Registered before login, but this is not what makes a leave during boot
  // survive — discord.js itself drops `guildMemberRemove` for any shard not
  // yet Ready (corrected 2026-09-23; the previous comment here claimed
  // otherwise). What actually covers a boot-window leave is the presence
  // snapshot below, sent once the gateway is Ready.
  reportPresence(client, logger)
  welcomeOn(client, logger, {
    channelId: process.env.DISCORD_WELCOME_CHANNEL_ID,
    guildId: process.env.DISCORD_GUILD_ID,
    webUrl: process.env.WEB_URL,
  })
  if (supportChannelId) {
    supportChannelOn(client, logger, {
      channelId: supportChannelId,
      report: postBotEvent,
      webUrl: process.env.WEB_URL,
    })
  }
  announceCommandOn(client, logger, {
    guildId: process.env.DISCORD_GUILD_ID,
    channelId: process.env.DISCORD_ANNOUNCEMENTS_CHANNEL_ID,
  })
  client.once(Events.ClientReady, () => {
    void reportPresenceSnapshot(client, logger)
    schedulePresenceSnapshots(client, logger)
    scheduleLobbySweep(client, logger)
    // A new session after a drop: joins and leaves in between were never
    // replayed (a resume replays them, so ShardResume needs nothing) (#333).
    client.on(Events.ShardReady, () => void reportPresenceSnapshot(client, logger))
  })
  await client.login(token)
  logger.info('bootstrap', 'Discord gateway connected')

  const queueBoard = queueBoardMessageOn(client)
  const roleOrder = new RoleOrder()
  const port = Number(process.env.PORT ?? 3002)
  // /events is never exposed by the Cloudflare tunnel and has no `ports:` in
  // production (ADR-009). HMAC (WEBHOOK_SECRET) is still required: the
  // internal Docker network is the first barrier, not the only one.
  const app = createWebhookServer({
    secret: webhookSecret,
    isReady: () => client.isReady(),
    onEvent: (event) =>
      handlePlatformEvent(event, {
        channelId: process.env.DISCORD_MODERATION_CHANNEL_ID,
        webUrl: process.env.WEB_URL,
        // A channel the bot cannot reach throws, and the API retries: the
        // moderators find out from the delivery-failure case, not silence.
        iconUrl: queueBoard.iconUrl,
        send: async (channelId, message) => {
          const channel = await client.channels.fetch(channelId)
          if (!channel?.isSendable()) {
            throw new Error(`channel ${channelId} is not one the bot can post in`)
          }
          await channel.send({ ...message, allowedMentions: { parse: [] } })
        },
        warn: (message) => logger.warn('events', message),
        // RESTJSONErrorCodes.CannotSendMessagesToThisUser (50007): DMs closed.
        dm: async (userId, message) => {
          try {
            const user = await client.users.fetch(userId)
            await user.send({ ...message, allowedMentions: { parse: [] } })
            return true
          } catch (error) {
            if (error instanceof DiscordAPIError && error.code === 50007) return false
            throw error
          }
        },
        roleOrder,
        roles: {
          roleIds: {
            verified: process.env.DISCORD_VERIFIED_ROLE_ID,
            beta: process.env.DISCORD_BETA_ROLE_ID,
            founder: process.env.DISCORD_FOUNDER_ROLE_ID,
            supporter: process.env.DISCORD_SUPPORTER_ROLE_ID,
          },
          logChannelId: process.env.DISCORD_MODERATION_LOG_CHANNEL_ID,
          // RESTJSONErrorCodes.UnknownMember (10007): left the server.
          setRoles: async (userId, add, remove) => {
            const guildId = process.env.DISCORD_GUILD_ID
            if (!guildId) throw new Error('DISCORD_GUILD_ID is required to manage roles')
            try {
              const member = await (await client.guilds.fetch(guildId)).members.fetch(userId)
              if (remove.length) await member.roles.remove(remove, 'ProLobby')
              if (add.length) await member.roles.add(add, 'ProLobby')
              return true
            } catch (error) {
              if (error instanceof DiscordAPIError && error.code === 10007) return false
              throw error
            }
          },
        },
        lobby: { ...lobbyChannelsOn(client), report: postBotEvent },
        queueStatus: {
          channelId: process.env.DISCORD_QUEUE_STATUS_CHANNEL_ID,
          webUrl: process.env.WEB_URL,
          ...queueBoard,
        },
      }),
  })
  const httpServer = app.listen(port, () => {
    logger.info('bootstrap', `webhook server listening on ${port}`)
  })
  httpServer.on('error', (error) => {
    // Unhandled, this was a raw stack on stderr outside the logger — most
    // often EADDRINUSE, indistinguishable at a glance from any other crash.
    logger.error('bootstrap', 'webhook server failed to start', { message: error.message })
    process.exit(1)
  })

  registerGracefulShutdown(client, httpServer)
}

/**
 * `docker compose down`/restart sends SIGTERM and waits 10s before SIGKILL.
 * As PID 1 with no handler, Node ignores SIGTERM outright (2026-09-23
 * review): every stop was a hard kill, silently dropping any presence POST in
 * flight and never running `client.destroy()`. This gives the container the
 * ordinary path — stop taking new work, let the gateway close cleanly, exit
 * on its own well inside the grace period.
 */
function registerGracefulShutdown(
  client: ReturnType<typeof createDiscordClient>,
  server: Server,
): void {
  let shuttingDown = false

  const shutdown = (signal: string) => {
    if (shuttingDown) {
      return
    }
    shuttingDown = true

    logger.info('bootstrap', `${signal} received, shutting down`)
    server.close()
    client.destroy()
    process.exit(0)
  }

  process.once('SIGTERM', () => shutdown('SIGTERM'))
  process.once('SIGINT', () => shutdown('SIGINT'))
}

// Guarded so importing this module in a test (or from a future entrypoint)
// never has the side effect of actually booting.
/* istanbul ignore next -- exercised by running the process, not by a unit test */
if (require.main === module) {
  main().catch((error: unknown) => {
    // The one thing worse than a boot failure is one that leaves no trace:
    // before this, a bad token or missing secret surfaced as an
    // unhandledRejection with no context, and `restart: unless-stopped`
    // looped the container forever with nothing explaining why.
    logger.error('bootstrap', 'failed to start', {
      message: error instanceof Error ? error.message : String(error),
    })
    process.exit(1)
  })
}
