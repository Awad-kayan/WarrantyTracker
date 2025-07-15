import { storage } from '../storage';
import { logger } from '../utils/logger';

interface UserSession {
  sessionId: string;
  userId: string;
  userEmail: string;
  ipAddress: string;
  userAgent: string;
  createdAt: Date;
  lastActivity: Date;
  isActive: boolean;
  loginMethod: 'password' | '2fa' | 'backup_code';
}

class SessionManager {
  private activeSessions: Map<string, UserSession> = new Map();
  private readonly SESSION_TIMEOUT = 30 * 60 * 1000; // 30 minutes
  private readonly MAX_CONCURRENT_SESSIONS = 5;
  private readonly CLEANUP_INTERVAL = 5 * 60 * 1000; // 5 minutes

  constructor() {
    // Start cleanup timer
    setInterval(() => this.cleanupExpiredSessions(), this.CLEANUP_INTERVAL);
  }

  // Create a new session
  async createSession(params: {
    sessionId: string;
    userId: string;
    userEmail: string;
    ipAddress: string;
    userAgent: string;
    loginMethod: 'password' | '2fa' | 'backup_code';
  }): Promise<UserSession> {
    const session: UserSession = {
      sessionId: params.sessionId,
      userId: params.userId,
      userEmail: params.userEmail,
      ipAddress: params.ipAddress,
      userAgent: params.userAgent,
      createdAt: new Date(),
      lastActivity: new Date(),
      isActive: true,
      loginMethod: params.loginMethod,
    };

    // Check concurrent session limit
    await this.enforceConcurrentSessionLimit(params.userId);

    // Store session
    this.activeSessions.set(params.sessionId, session);

    logger.info('Session created', {
      sessionId: params.sessionId,
      userId: params.userId,
      ipAddress: params.ipAddress,
      loginMethod: params.loginMethod,
    });

    return session;
  }

  // Update session activity
  async updateSessionActivity(sessionId: string): Promise<void> {
    const session = this.activeSessions.get(sessionId);
    if (session && session.isActive) {
      session.lastActivity = new Date();
      this.activeSessions.set(sessionId, session);
    }
  }

  // Get session by ID
  getSession(sessionId: string): UserSession | undefined {
    const session = this.activeSessions.get(sessionId);
    if (!session) return undefined;

    // Check if session is expired
    if (this.isSessionExpired(session)) {
      this.invalidateSession(sessionId);
      return undefined;
    }

    return session;
  }

  // Get all active sessions for a user
  getUserSessions(userId: string): UserSession[] {
    return Array.from(this.activeSessions.values())
      .filter(session => session.userId === userId && session.isActive)
      .filter(session => !this.isSessionExpired(session));
  }

  // Invalidate a specific session
  async invalidateSession(sessionId: string): Promise<boolean> {
    const session = this.activeSessions.get(sessionId);
    if (session) {
      session.isActive = false;
      this.activeSessions.delete(sessionId);
      
      logger.info('Session invalidated', {
        sessionId,
        userId: session.userId,
        reason: 'manual_logout',
      });
      
      return true;
    }
    return false;
  }

  // Invalidate all sessions for a user
  async invalidateUserSessions(userId: string, exceptSessionId?: string): Promise<number> {
    const userSessions = this.getUserSessions(userId);
    let invalidatedCount = 0;

    for (const session of userSessions) {
      if (session.sessionId !== exceptSessionId) {
        await this.invalidateSession(session.sessionId);
        invalidatedCount++;
      }
    }

    if (invalidatedCount > 0) {
      logger.info('User sessions invalidated', {
        userId,
        count: invalidatedCount,
        exceptSessionId,
      });
    }

    return invalidatedCount;
  }

  // Check if session is expired
  private isSessionExpired(session: UserSession): boolean {
    const now = Date.now();
    return now - session.lastActivity.getTime() > this.SESSION_TIMEOUT;
  }

  // Enforce concurrent session limit
  private async enforceConcurrentSessionLimit(userId: string): Promise<void> {
    const userSessions = this.getUserSessions(userId);
    
    if (userSessions.length >= this.MAX_CONCURRENT_SESSIONS) {
      // Sort by last activity (oldest first)
      const sortedSessions = userSessions.sort((a, b) => 
        a.lastActivity.getTime() - b.lastActivity.getTime()
      );

      // Remove oldest sessions to make room
      const sessionsToRemove = sortedSessions.slice(0, userSessions.length - this.MAX_CONCURRENT_SESSIONS + 1);
      
      for (const session of sessionsToRemove) {
        await this.invalidateSession(session.sessionId);
      }

      logger.info('Concurrent session limit enforced', {
        userId,
        removedSessions: sessionsToRemove.length,
        maxSessions: this.MAX_CONCURRENT_SESSIONS,
      });
    }
  }

  // Clean up expired sessions
  private cleanupExpiredSessions(): void {
    const now = Date.now();
    const expiredSessions: string[] = [];

    for (const [sessionId, session] of this.activeSessions.entries()) {
      if (this.isSessionExpired(session)) {
        expiredSessions.push(sessionId);
      }
    }

    // Remove expired sessions
    expiredSessions.forEach(sessionId => {
      const session = this.activeSessions.get(sessionId);
      if (session) {
        this.activeSessions.delete(sessionId);
        logger.debug('Session expired and cleaned up', {
          sessionId,
          userId: session.userId,
          lastActivity: session.lastActivity,
        });
      }
    });

    if (expiredSessions.length > 0) {
      logger.info('Expired sessions cleaned up', { count: expiredSessions.length });
    }
  }

  // Get session statistics
  getSessionStats(): {
    totalActiveSessions: number;
    uniqueUsers: number;
    averageSessionDuration: number;
    sessionsPerUser: { userId: string; userEmail: string; count: number }[];
    recentLogins: UserSession[];
  } {
    const activeSessions = Array.from(this.activeSessions.values())
      .filter(session => session.isActive && !this.isSessionExpired(session));

    const totalActiveSessions = activeSessions.length;
    const uniqueUsers = new Set(activeSessions.map(s => s.userId)).size;

    // Calculate average session duration
    const now = Date.now();
    const totalDuration = activeSessions.reduce((sum, session) => {
      return sum + (now - session.createdAt.getTime());
    }, 0);
    const averageSessionDuration = totalActiveSessions > 0 ? totalDuration / totalActiveSessions : 0;

    // Sessions per user
    const userSessionCounts = new Map<string, { userEmail: string; count: number }>();
    activeSessions.forEach(session => {
      const current = userSessionCounts.get(session.userId) || { userEmail: session.userEmail, count: 0 };
      userSessionCounts.set(session.userId, { userEmail: session.userEmail, count: current.count + 1 });
    });

    const sessionsPerUser = Array.from(userSessionCounts.entries())
      .map(([userId, data]) => ({ userId, userEmail: data.userEmail, count: data.count }))
      .sort((a, b) => b.count - a.count);

    // Recent logins (last 10)
    const recentLogins = activeSessions
      .sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime())
      .slice(0, 10);

    return {
      totalActiveSessions,
      uniqueUsers,
      averageSessionDuration,
      sessionsPerUser,
      recentLogins,
    };
  }

  // Force logout user from all devices
  async forceLogoutUser(userId: string): Promise<number> {
    const count = await this.invalidateUserSessions(userId);
    
    logger.warn('User force logged out from all devices', {
      userId,
      sessionCount: count,
    });
    
    return count;
  }

  // Get suspicious activity (multiple IPs, unusual patterns)
  getSuspiciousActivity(): {
    multipleIPs: { userId: string; userEmail: string; ipAddresses: string[] }[];
    rapidLogins: { userId: string; userEmail: string; loginCount: number; timespan: string }[];
    unusualUserAgents: { userId: string; userEmail: string; userAgent: string }[];
  } {
    const activeSessions = Array.from(this.activeSessions.values())
      .filter(session => session.isActive && !this.isSessionExpired(session));

    // Multiple IPs per user
    const userIPs = new Map<string, { userEmail: string; ips: Set<string> }>();
    activeSessions.forEach(session => {
      const current = userIPs.get(session.userId) || { userEmail: session.userEmail, ips: new Set() };
      current.ips.add(session.ipAddress);
      userIPs.set(session.userId, current);
    });

    const multipleIPs = Array.from(userIPs.entries())
      .filter(([_, data]) => data.ips.size > 1)
      .map(([userId, data]) => ({
        userId,
        userEmail: data.userEmail,
        ipAddresses: Array.from(data.ips),
      }));

    // Rapid logins (placeholder - would need more sophisticated tracking)
    const rapidLogins: { userId: string; userEmail: string; loginCount: number; timespan: string }[] = [];

    // Unusual user agents (placeholder - would need baseline analysis)
    const unusualUserAgents: { userId: string; userEmail: string; userAgent: string }[] = [];

    return {
      multipleIPs,
      rapidLogins,
      unusualUserAgents,
    };
  }
}

export const sessionManager = new SessionManager();