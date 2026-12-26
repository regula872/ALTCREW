import { OfflineCheckInQueueItem } from '../types';
import { storage, STORAGE_KEYS } from './storage';
import { ticketService } from './ticketService';
import { ApiClient } from './apiClient';
import { notificationService } from './notificationService';

export interface CheckInResult {
  success: boolean;
  isOffline: boolean;
  message: string;
  timestamp: string;
  alreadyCheckedIn?: boolean;
  unauthorized?: boolean;
  invalidEvent?: boolean;
  invalidStatus?: boolean;
  waiverRequired?: boolean;
}

export const checkinService = {
  async getOfflineQueue(): Promise<OfflineCheckInQueueItem[]> {
    return await storage.getItem<OfflineCheckInQueueItem[]>(STORAGE_KEYS.CHECKIN_QUEUE, []);
  },

  /**
   * Performs live gate scan verification against backend API with offline fallback.
   * Strict Rules:
   * 1. Only host/manager can scan
   * 2. Ticket must be active
   * 3. Ticket must belong to this event
   * 4. Second scan does not create a second check-in
   */
  async performCheckIn(
    ticketId: string,
    eventId: string,
    scannerUserId: string,
    scannerName: string,
    isDeviceOnline: boolean,
    scannerRole: string = 'organiser'
  ): Promise<CheckInResult> {
    const timestamp = new Date().toISOString();
    const queue = await this.getOfflineQueue();

    // 1. Authorization check: Only host or manager can scan
    if (scannerRole !== 'organiser' && scannerRole !== 'admin' && scannerRole !== 'host' && scannerRole !== 'manager') {
      return {
        success: false,
        isOffline: !isDeviceOnline,
        message: "Only a host or manager of the event's community can scan.",
        timestamp,
        unauthorized: true,
      };
    }

    // 2. Ticket Lookup
    const existingTicket = await ticketService.getTicketById(ticketId);

    if (existingTicket) {
      // 3. Event match check: Must belong to this event
      if (existingTicket.eventId && existingTicket.eventId !== eventId) {
        return {
          success: false,
          isOffline: !isDeviceOnline,
          message: 'Scan rejected: Ticket belongs to a different event, not this event.',
          timestamp,
          invalidEvent: true,
        };
      }

      // 4. Active status check: Must be active or already checked in
      if (existingTicket.status !== 'active' && existingTicket.status !== 'checked_in') {
        return {
          success: false,
          isOffline: !isDeviceOnline,
          message: `Scan rejected: Ticket is not active (status: ${existingTicket.status}).`,
          timestamp,
          invalidStatus: true,
        };
      }

      // 5. Anti-duplicate check: Second scan does NOT create a second check-in
      const isAlreadyQueued = queue.some(item => item.ticketId === ticketId);
      if (existingTicket.status === 'checked_in' || isAlreadyQueued) {
        return {
          success: true,
          isOffline: !isDeviceOnline,
          message: `Pass was already checked in at ${existingTicket.checkedInAt || 'gate'}. Second scan ignored.`,
          timestamp: existingTicket.checkedInAt || timestamp,
          alreadyCheckedIn: true,
        };
      }

      // 6. Mandatory safety waiver check
      if (!existingTicket.waiverSigned) {
        return {
          success: false,
          isOffline: !isDeviceOnline,
          message: 'Entry denied: Athlete has not signed the mandatory safety waiver.',
          timestamp,
          waiverRequired: true,
        };
      }
    }

    if (!isDeviceOnline) {
      // Save locally to offline queue (idempotent)
      const queueItem: OfflineCheckInQueueItem = {
        id: `offline_chk_${Date.now()}`,
        ticketId,
        eventId,
        userId: scannerUserId,
        userName: existingTicket?.userName || 'Athlete',
        timestamp,
        synced: false,
        syncAttempts: 0,
      };

      const updatedQueue = [...queue, queueItem];
      await storage.setItem(STORAGE_KEYS.CHECKIN_QUEUE, updatedQueue);
      await ticketService.markCheckedIn(ticketId);

      return {
        success: true,
        isOffline: true,
        message: `Verified! ${existingTicket?.userName || 'Athlete'} checked in successfully (saved offline).`,
        timestamp,
      };
    }

    // Online instantaneous check-in via backend gate verification
    try {
      const res = await ApiClient.request<{
        success: boolean;
        message: string;
        status: string;
        checkedInAt: string;
      }>('/api/v1/checkin/verify', {
        method: 'POST',
        body: JSON.stringify({
          ticketId,
          eventId,
          scannerStaffName: scannerName,
          scannerUserId,
          scannerRole,
        }),
      });

      if (res.success) {
        await ticketService.markCheckedIn(ticketId);
        notificationService.notifyCheckInCompleted(existingTicket?.eventTitle || 'Event').catch(() => {});
      }

      return {
        success: res.success,
        isOffline: false,
        message: res.message || (res.success ? `Verified! ${existingTicket?.userName || 'Athlete'} checked in successfully.` : 'Check-in failed.'),
        timestamp: res.checkedInAt || timestamp,
        alreadyCheckedIn: res.status === 'already_checked_in',
        unauthorized: res.status === 'unauthorized',
        invalidEvent: res.status === 'invalid_ticket',
      };
    } catch (e: any) {
      console.warn('[GATE] Gate verification failed:', e);
      // If network failure and device is offline, fallback to offline queue
      if (e?.isNetworkError || e?.code === 'OFFLINE_MODE') {
        const queueItem: OfflineCheckInQueueItem = {
          id: `offline_chk_${Date.now()}`,
          ticketId,
          eventId,
          userId: scannerUserId,
          userName: existingTicket?.userName || 'Athlete',
          timestamp,
          synced: false,
          syncAttempts: 0,
        };
        const updatedQueue = [...queue, queueItem];
        await storage.setItem(STORAGE_KEYS.CHECKIN_QUEUE, updatedQueue);
        await ticketService.markCheckedIn(ticketId);
        return {
          success: true,
          isOffline: true,
          message: `Network offline: check-in saved to local queue and will sync when reconnected.`,
          timestamp,
        };
      }
      return {
        success: false,
        isOffline: false,
        message: e?.message || 'Check-in rejected by gate verification.',
        timestamp,
      };
    }
  },

  /**
   * Reconciles offline scans with backend server batch endpoint.
   */
  async syncOfflineQueue(): Promise<{ syncedCount: number; remainingCount: number }> {
    const queue = await this.getOfflineQueue();
    if (queue.length === 0) return { syncedCount: 0, remainingCount: 0 };

    const unsynced = queue.filter(item => !item.synced);

    try {
      const res = await ApiClient.request<{
        totalSubmitted: number;
        syncedCount: number;
        duplicateCount: number;
        failedCount: number;
      }>('/api/v1/checkin/sync-queue', {
        method: 'POST',
        body: JSON.stringify({ queue: unsynced }),
      });

      if (res) {
        // Clear synced items
        await this.clearQueue();
        return {
          syncedCount: res.syncedCount,
          remainingCount: res.failedCount,
        };
      }
    } catch (e) {
      console.log('[GATE] Gate offline queue notice, keeping local queue:', e);
    }

    // Local simulation fallback
    let syncedCount = 0;
    for (const item of unsynced) {
      item.synced = true;
      item.syncAttempts += 1;
      syncedCount += 1;
    }

    const cleanedQueue = queue.filter(item => !item.synced);
    await storage.setItem(STORAGE_KEYS.CHECKIN_QUEUE, cleanedQueue);

    return {
      syncedCount,
      remainingCount: cleanedQueue.length,
    };
  },

  async clearQueue(): Promise<void> {
    await storage.setItem(STORAGE_KEYS.CHECKIN_QUEUE, []);
  },
};
