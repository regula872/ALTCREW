import crypto from 'crypto';
import type { Duplex } from 'stream';
import { app } from './app';
import { ENV } from './config/env.config';
import { JwtUtil } from './utils/jwt.util';
import { isTokenRevoked } from './middlewares/auth.middleware';
import { DatabaseService } from './database/db.service';
import { MediaStorageService } from './modules/albums/media-storage.service';
import { AuthService } from './modules/auth/auth.service';
import { EventService } from './modules/events/event.service';
import { TicketService } from './modules/tickets/ticket.service';
import { CommunityService } from './modules/communities/community.service';
import { ShoeService } from './modules/shoes/shoe.service';
import { CheckInWaiverService } from './modules/checkin-waivers/checkin-waivers.service';
import { notificationService, setNotificationEmitter } from './modules/notifications/notification.service';

const WS_GUID = '258EAFA5-E914-47DA-95CA-C5AB0DC85B11';
const userSockets = new Map<string, Set<Duplex>>();

function encodeWsTextFrame(payload: string): Buffer {
  const data = Buffer.from(payload, 'utf8');
  const len = data.length;
  let header: Buffer;
  if (len < 126) {
    header = Buffer.alloc(2);
    header[0] = 0x81; // FIN + text frame
    header[1] = len;
  } else if (len < 65536) {
    header = Buffer.alloc(4);
    header[0] = 0x81;
    header[1] = 126;
    header.writeUInt16BE(len, 2);
  } else {
    header = Buffer.alloc(10);
    header[0] = 0x81;
    header[1] = 127;
    header.writeBigUInt64BE(BigInt(len), 2);
  }
  return Buffer.concat([header, data]);
}

function sendNotificationOverWs(userId: string, notification: any): void {
  const sockets = userSockets.get(userId);
  if (!sockets || sockets.size === 0) return;
  const frame = encodeWsTextFrame(JSON.stringify({ type: 'notification', data: notification }));
  for (const sock of Array.from(sockets)) {
    if (sock.destroyed || !sock.writable) {
      sockets.delete(sock);
      continue;
    }
    try {
      sock.write(frame);
    } catch {
      sockets.delete(sock);
    }
  }
  if (sockets.size === 0) userSockets.delete(userId);
}

setNotificationEmitter(sendNotificationOverWs);

async function bootstrap() {
  try {
    await DatabaseService.init();
    await Promise.all([
      AuthService.init(),
      EventService.init(),
      TicketService.init(),
      CommunityService.init(),
      ShoeService.init(),
      CheckInWaiverService.init(),
      notificationService.init(),
    ]);
  } catch (err) {
    console.error('[INIT] DB/Module init error:', err);
  }

  try {
    await MediaStorageService.init();
  } catch (err) {
    console.error('[INIT] Media Storage init error:', err);
  }

  const server = app.listen(ENV.PORT, '0.0.0.0', () => {
    console.log(`===============================================`);
    console.log(`🚀 AltCrew Backend Server running`);
    console.log(`📡 Port: ${ENV.PORT}`);
    console.log(`🌍 Environment: ${ENV.NODE_ENV}`);
    console.log(`🛡️  Security Layers Active:`);
    console.log(`   - [L1] Helmet HTTP Security Headers (CSP, HSTS, XSS)`);
    console.log(`   - [L2] Anti-Brute-Force Rate Limiting (IP + Contact keyed)`);
    console.log(`   - [L3] Salted SHA-256 OTP & Timing-Safe Equivalence`);
    console.log(`   - [L4] JWT RS/HS256 Bearer Sessions + Token Revocation`);
    console.log(`   - [L5] Haversine Spatial Sorting (Closest-First Invariant)`);
    console.log(`   - [L6] Tamper-Proof HMAC-SHA256 Ticket QR Cryptography`);
    console.log(`   - [L7] Digital Signature Non-Repudiation (SHA-256 Digest)`);
    console.log(`   - [L8] Single-Use Gate Check-in & Idempotent Sync`);
    console.log(`   - [L9] Time-Bounded Flash Vault TTL (24-Hour Expiry)`);
    console.log(`   - [L10] Athlete Roster Anonymity (nameVisibility Masking)`);
    console.log(`   - [L11] Volunteer Scanner PIN Authentication (Argon2/Salted Hash)`);
    console.log(`📦 Modules Mounted:`);
    console.log(`   - /api/v1/auth        (Authentication: Pages 01-03)`);
    console.log(`   - /api/v1/events      (Discovery & Events: Pages 04-07)`);
    console.log(`   - /api/v1/tickets     (Booking & Tickets: Pages 08-11)`);
    console.log(`   - /api/v1/waivers     (Digital Waivers: Pages 09b, 13)`);
    console.log(`   - /api/v1/checkin     (Live Gate & Offline Queue: Page 12)`);
    console.log(`   - /api/v1/albums      (Flash Albums: Pages 14-15)`);
    console.log(`   - /api/v1/shoes       (Locker & Mileage: Pages 16-17)`);
    console.log(`   - /api/v1/communities (Communities & Staff Admin: Pages 18-26)`);
    console.log(`===============================================`);
  });

  // WebSocket endpoint strictly for live in-app notifications: ws(s)://<host>/ws/notifications?token=<jwt>
  server.on('upgrade', (req, socket, _head) => {
    try {
      const reqUrl = new URL(req.url || '/', 'http://localhost');
      if (reqUrl.pathname !== '/ws/notifications') {
        socket.write('HTTP/1.1 404 Not Found\r\n\r\n');
        socket.destroy();
        return;
      }

      const token = reqUrl.searchParams.get('token') || '';
      if (!token || isTokenRevoked(token)) {
        socket.write('HTTP/1.1 401 Unauthorized\r\n\r\n');
        socket.destroy();
        return;
      }

      const decoded = JwtUtil.verifyAccessToken(token);
      const userId = decoded?.sub;
      const wsKey = req.headers['sec-websocket-key'];
      if (!userId || !wsKey || typeof wsKey !== 'string') {
        socket.write('HTTP/1.1 400 Bad Request\r\n\r\n');
        socket.destroy();
        return;
      }

      const accept = crypto.createHash('sha1').update(wsKey + WS_GUID).digest('base64');
      socket.write(
        'HTTP/1.1 101 Switching Protocols\r\n' +
          'Upgrade: websocket\r\n' +
          'Connection: Upgrade\r\n' +
          `Sec-WebSocket-Accept: ${accept}\r\n\r\n`
      );

      let set = userSockets.get(userId);
      if (!set) {
        set = new Set<Duplex>();
        userSockets.set(userId, set);
      }
      set.add(socket);

      const pingInterval = setInterval(() => {
        if (socket.destroyed || !socket.writable) {
          clearInterval(pingInterval);
          return;
        }
        try {
          socket.write(Buffer.from([0x89, 0x00])); // WebSocket ping frame
        } catch {
          clearInterval(pingInterval);
        }
      }, 25000);
      if (typeof pingInterval.unref === 'function') pingInterval.unref();

      const cleanup = () => {
        clearInterval(pingInterval);
        const s = userSockets.get(userId);
        if (s) {
          s.delete(socket);
          if (s.size === 0) userSockets.delete(userId);
        }
      };

      socket.on('close', cleanup);
      socket.on('error', cleanup);
      socket.on('data', (chunk: Buffer) => {
        // Respond to close frame (opcode 0x8)
        if (chunk.length > 0 && (chunk[0] & 0x0f) === 0x08) {
          try {
            socket.end(Buffer.from([0x88, 0x00]));
          } catch {}
          cleanup();
        }
      });

      // Confirm connection to client
      socket.write(encodeWsTextFrame(JSON.stringify({ type: 'connected', userId })));
    } catch {
      try {
        socket.write('HTTP/1.1 401 Unauthorized\r\n\r\n');
        socket.destroy();
      } catch {}
    }
  });

  // Graceful shutdown handling (closes HTTP keep-alive sockets & PG pool cleanly so Postgres never logs broken pipe)
  let isShuttingDown = false;
  const gracefulShutdown = async (signal: string) => {
    if (isShuttingDown) return;
    isShuttingDown = true;
    console.log(`${signal} signal received: closing HTTP server`);

    const forceTimer = setTimeout(async () => {
      await DatabaseService.close();
      process.exit(0);
    }, 3000);
    forceTimer.unref();

    server.close(async () => {
      clearTimeout(forceTimer);
      await DatabaseService.close();
      console.log('HTTP server closed');
      process.exit(0);
    });

    if (typeof (server as any).closeAllConnections === 'function') {
      (server as any).closeAllConnections();
    }
  };

  process.on('SIGTERM', () => {
    void gracefulShutdown('SIGTERM');
  });

  process.on('SIGINT', () => {
    void gracefulShutdown('SIGINT');
  });

  // Process-Level Crash Protection: Unhandled Promise Rejections
  process.on('unhandledRejection', (reason: any) => {
    console.error('[CRITICAL] Process-level unhandled promise rejection caught:', reason);
  });

  // Process-Level Crash Protection: Uncaught Exceptions
  process.on('uncaughtException', (err: Error) => {
    console.error('[FATAL] Process-level uncaught exception caught:', err);
    server.close(async () => {
      await DatabaseService.close();
      process.exit(1);
    });
    if (typeof (server as any).closeAllConnections === 'function') {
      (server as any).closeAllConnections();
    }
  });
}

bootstrap();
