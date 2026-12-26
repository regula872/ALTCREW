import React, { createContext, useContext, useState, useEffect, ReactNode } from 'react';
import { ActivityType, AltEvent, Ticket, User, UserLocation, UserRole, AppNotification } from '../types';
import { storage, STORAGE_KEYS } from '../services/storage';
import { checkinService } from '../services/checkinService';
import { ticketService } from '../services/ticketService';
import { eventService } from '../services/eventService';
import { authService, isValidDisplayName } from '../services/authService';
import { notificationService } from '../services/notificationService';
import { shoeLockerStore } from '../features/shoes/shoeLockerState';
import { ApiClient } from '../services/apiClient';

interface AppContextType {
  user: User | null;
  userLocation: UserLocation | null;
  selectedDateFilter: string | null;
  isAuthenticated: boolean;
  isAuthReady: boolean;
  role: UserRole;
  isOnline: boolean;
  offlineQueueCount: number;
  tickets: Ticket[];
  events: AltEvent[];
  activeTicket: Ticket | null;
  selectedEvent: AltEvent | null;
  savedEvents: AltEvent[];
  savedEventIds: string[];
  toggleSaveEvent: (eventOrId: AltEvent | string) => Promise<boolean>;
  setRole: (role: UserRole) => void;
  setUserLocation: (location: UserLocation) => Promise<void>;
  setSelectedDateFilter: (date: string | null) => void;
  setIsOnline: (online: boolean) => void;
  toggleNetworkSimulation: () => void;
  login: (contact: string, otpCode?: string) => Promise<void>;
  signup: (name: string, contact: string, interests: ActivityType[], otpCode?: string) => Promise<void>;
  logout: () => Promise<void>;
  setSessionUser: (nextUser: User) => Promise<void>;
  updateProfile: (updates: Partial<User>) => Promise<void>;
  deleteAccount: () => Promise<void>;
  refreshTickets: () => Promise<void>;
  saveTicket: (ticket: Ticket) => Promise<void>;
  refreshEvents: () => Promise<void>;
  refreshProfile: () => Promise<void>;
  syncQueue: () => Promise<{ syncedCount: number; remainingCount: number }>;
  setActiveTicket: (t: Ticket | null) => void;
  setSelectedEvent: (e: AltEvent | null) => void;
  notifications: AppNotification[];
  unreadNotifCount: number;
  markNotificationAsRead: (id: string) => Promise<void>;
  markAllNotificationsAsRead: () => Promise<void>;
  refreshNotifications: () => Promise<void>;
}

const AppContext = createContext<AppContextType | undefined>(undefined);

export const AppProvider: React.FC<{ children: ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<User | null>(null);
  const [userLocation, setUserLocationState] = useState<UserLocation | null>(null);
  const [selectedDateFilter, setSelectedDateFilter] = useState<string | null>(null);
  const [isAuthenticated, setIsAuthenticated] = useState<boolean>(false);
  const [isAuthReady, setIsAuthReady] = useState<boolean>(false);
  const [role, setRoleState] = useState<UserRole>('attendee');
  const [isOnline, setIsOnline] = useState<boolean>(true);
  const [offlineQueueCount, setOfflineQueueCount] = useState<number>(0);
  const [tickets, setTickets] = useState<Ticket[]>([]);
  const [events, setEvents] = useState<AltEvent[]>([]);
  const [activeTicket, setActiveTicket] = useState<Ticket | null>(null);
  const [selectedEvent, setSelectedEvent] = useState<AltEvent | null>(null);
  const [savedEvents, setSavedEvents] = useState<AltEvent[]>([]);
  const [notifications, setNotifications] = useState<AppNotification[]>([]);
  const [unreadNotifCount, setUnreadNotifCount] = useState<number>(0);

  useEffect(() => {
    loadInitialData();
    const unsubscribe = notificationService.subscribe((list) => {
      setNotifications(list);
      setUnreadNotifCount(list.filter((n) => !n.read).length);
    });
    return () => {
      unsubscribe();
      notificationService.disconnectWebSocket();
    };
  }, []);

  useEffect(() => {
    if (isAuthenticated && user?.id) {
      notificationService.connectWebSocket().catch(() => {});
    } else {
      notificationService.disconnectWebSocket();
    }
  }, [isAuthenticated, user?.id]);

  const loadInitialData = async () => {
    // Ensure migration marker exists without wiping active session tokens or saved user data
    const isMigrated = await storage.getItem<string | null>('@altcrew_fresh_start_v7', null);
    if (!isMigrated) {
      await storage.setItem('@altcrew_fresh_start_v7', 'true');
    }

    const [accessToken, refreshToken] = await Promise.all([
      ApiClient.getAccessToken(),
      ApiClient.getRefreshToken(),
    ]);
    const hasSessionTokens = Boolean(accessToken || refreshToken);
    const savedUser = await storage.getItem<User | null>(STORAGE_KEYS.USER, null);
    if (savedUser && hasSessionTokens) {
      setUser(savedUser);
      setIsAuthenticated(true);
      if (savedUser.location) {
        setUserLocationState(savedUser.location);
      }
    } else if (savedUser && !hasSessionTokens) {
      await clearLocalUserSessionData();
    }
    const savedLocation = await storage.getItem<UserLocation | null>(STORAGE_KEYS.LOCATION, null);
    if (savedLocation) {
      setUserLocationState(savedLocation);
    }
    const storedSavedEvents = await storage.getItem<AltEvent[]>(STORAGE_KEYS.SAVED_EVENTS, []);
    if (Array.isArray(storedSavedEvents)) {
      setSavedEvents(storedSavedEvents);
    }
    const savedRole = await storage.getItem<UserRole>(STORAGE_KEYS.ROLE, 'attendee');
    setRoleState(savedRole);
    setIsAuthReady(true);

    const [freshUser, loadedEvents] = await Promise.all([
      hasSessionTokens ? authService.getMe().catch(() => null) : Promise.resolve(null),
      eventService.getEvents(),
    ]);
    setEvents(loadedEvents);
    let activeUser = freshUser || (hasSessionTokens ? savedUser : null);
    if (freshUser) {
      setUser(freshUser);
      setIsAuthenticated(true);
      if (freshUser.location) {
        setUserLocationState(freshUser.location);
      }
    } else if (hasSessionTokens) {
      const [postAccess, postRefresh] = await Promise.all([
        ApiClient.getAccessToken(),
        ApiClient.getRefreshToken(),
      ]);
      if (!postAccess && !postRefresh) {
        activeUser = null;
        await clearLocalUserSessionData();
      }
    }
    if (Array.isArray(activeUser?.savedEventIds)) {
      await syncSavedEventsFromIds(activeUser.savedEventIds, loadedEvents);
    }
    await refreshTickets();
    await refreshNotifications();
    await updateQueueCount();
    await shoeLockerStore.hydrate();
  };

  const updateQueueCount = async () => {
    const queue = await checkinService.getOfflineQueue();
    setOfflineQueueCount(queue.filter(q => !q.synced).length);
  };

  const setRole = async (newRole: UserRole) => {
    setRoleState(newRole);
    await storage.setItem(STORAGE_KEYS.ROLE, newRole);
  };

  const toggleNetworkSimulation = () => {
    setIsOnline(prev => !prev);
  };

  const refreshTickets = async () => {
    const loaded = await ticketService.getTickets();
    setTickets(loaded);
  };

  const saveTicket = async (ticket: Ticket) => {
    await ticketService.saveVerifiedTicket(ticket);
    setTickets((current) => [
      ticket,
      ...current.filter((savedTicket) => savedTicket.id !== ticket.id),
    ]);
  };

  const syncSavedEventsFromIds = async (ids: string[] | undefined, availableEvents: AltEvent[]) => {
    if (!Array.isArray(ids)) return;
    const stored = await storage.getItem<AltEvent[]>(STORAGE_KEYS.SAVED_EVENTS, []);
    const mergedPool = new Map<string, AltEvent>();
    for (const ev of stored) mergedPool.set(ev.id, ev);
    for (const ev of availableEvents) mergedPool.set(ev.id, ev);

    const hydrated = ids
      .map((id) => mergedPool.get(id))
      .filter((ev): ev is AltEvent => Boolean(ev));
    setSavedEvents(hydrated);
    await storage.setItem(STORAGE_KEYS.SAVED_EVENTS, hydrated);
  };

  const refreshEvents = async () => {
    const loaded = await eventService.getEvents();
    setEvents(loaded);
    if (Array.isArray(user?.savedEventIds)) {
      await syncSavedEventsFromIds(user.savedEventIds, loaded);
    }
  };

  const refreshProfile = async () => {
    const [accessToken, refreshToken] = await Promise.all([
      ApiClient.getAccessToken(),
      ApiClient.getRefreshToken(),
    ]);
    if (!accessToken && !refreshToken) {
      await clearLocalUserSessionData();
      return;
    }
    const fresh = await authService.getMe();
    if (fresh) {
      setUser(fresh);
      setIsAuthenticated(true);
      if (fresh.location) {
        setUserLocationState(fresh.location);
      }
      if (Array.isArray(fresh.savedEventIds)) {
        await syncSavedEventsFromIds(fresh.savedEventIds, events);
      }
    } else {
      const [postAccess, postRefresh] = await Promise.all([
        ApiClient.getAccessToken(),
        ApiClient.getRefreshToken(),
      ]);
      if (!postAccess && !postRefresh) {
        await clearLocalUserSessionData();
      }
    }
  };

  const clearLocalUserSessionData = async () => {
    const keysToClear = [
      STORAGE_KEYS.USER,
      STORAGE_KEYS.TICKETS,
      STORAGE_KEYS.CHECKIN_QUEUE,
      STORAGE_KEYS.SIGNED_WAIVERS,
      STORAGE_KEYS.SHOES,
      STORAGE_KEYS.LOCATION,
      STORAGE_KEYS.SAVED_EVENTS,
      STORAGE_KEYS.ACTIVE_HOST_COMMUNITY,
      STORAGE_KEYS.COMMUNITY_MEMBERSHIPS,
      '@altcrew_notifications',
      '@altcrew_hosted_community_ids',
      '@altcrew_current_host_profile',
    ];
    await Promise.all(keysToClear.map((k) => storage.removeItem(k)));
    await notificationService.clearLocalCache();
    shoeLockerStore.reset();
    setUser(null);
    setIsAuthenticated(false);
    setTickets([]);
    setActiveTicket(null);
    setSavedEvents([]);
    setNotifications([]);
    setUnreadNotifCount(0);
    setOfflineQueueCount(0);
    setUserLocationState(null);
  };

  const setSessionUser = async (nextUser: User) => {
    const prevPhone = user?.phone ? user.phone.replace(/\D/g, '').slice(-10) : '';
    const nextPhone = nextUser?.phone ? nextUser.phone.replace(/\D/g, '').slice(-10) : '';
    const prevEmail = user?.email ? user.email.trim().toLowerCase() : '';
    const nextEmail = nextUser?.email ? nextUser.email.trim().toLowerCase() : '';
    const isDifferentUser =
      Boolean(user) &&
      (user!.id !== nextUser.id ||
        (Boolean(prevPhone || nextPhone) && prevPhone !== nextPhone) ||
        (Boolean(prevEmail || nextEmail) && prevEmail !== nextEmail));

    if (isDifferentUser) {
      await clearLocalUserSessionData();
    }

    const preservedUser: User = !isDifferentUser && user
      ? {
          ...nextUser,
          name: isValidDisplayName(nextUser.name)
            ? nextUser.name.trim()
            : isValidDisplayName(user.name)
            ? user.name.trim()
            : '',
          avatarUrl: nextUser.avatarUrl || user.avatarUrl,
          phone: nextUser.phone || user.phone,
          email: nextUser.email || user.email,
        }
      : {
          ...nextUser,
          name: isValidDisplayName(nextUser.name) ? nextUser.name.trim() : '',
        };

    setUser(preservedUser);
    setIsAuthenticated(true);
    await storage.setItem(STORAGE_KEYS.USER, preservedUser);
    if (preservedUser.location) {
      setUserLocationState(preservedUser.location);
      await storage.setItem(STORAGE_KEYS.LOCATION, preservedUser.location);
    }

    try {
      const [, , loadedEvents] = await Promise.all([
        refreshTickets(),
        refreshNotifications(),
        eventService.getEvents(),
      ]);
      setEvents(loadedEvents);
      if (Array.isArray(preservedUser.savedEventIds)) {
        await syncSavedEventsFromIds(preservedUser.savedEventIds, loadedEvents);
      }
      await updateQueueCount();
      await shoeLockerStore.hydrate();
    } catch { }
  };

  const logout = async () => {
    await authService.logout();
    await clearLocalUserSessionData();
  };

  const login = async (contact: string, otpCode?: string) => {
    const isEmail = contact.includes('@');
    if (!otpCode) {
      throw new Error('Verification code is required to sign in.');
    }
    const res = await authService.verifyOtp(
      contact,
      isEmail ? 'email' : 'phone',
      otpCode,
      isEmail ? contact.split('@')[0] : undefined
    );
    await setSessionUser(res.user);
  };

  const signup = async (name: string, contact: string, interests: ActivityType[], otpCode?: string) => {
    const isEmail = contact.includes('@');
    if (!otpCode) {
      throw new Error('Verification code is required to create an account.');
    }
    const res = await authService.verifyOtp(
      contact,
      isEmail ? 'email' : 'phone',
      otpCode,
      name,
      'attendee',
      interests
    );
    await setSessionUser(res.user);
  };

  const updateProfile = async (updates: Partial<User>) => {
    const defaultUser: User = {
      id: `usr_${Date.now()}`,
      name: '',
      phone: undefined,
      email: undefined,
      activityInterests: [],
      defaultNameVisibility: true,
      role: 'attendee',
      createdAt: new Date().toISOString(),
    };
    const base = user || defaultUser;
    const sanitizedUpdates: Partial<User> = { ...updates };
    if (typeof sanitizedUpdates.name === 'string') {
      if (isValidDisplayName(sanitizedUpdates.name)) {
        sanitizedUpdates.name = sanitizedUpdates.name.trim();
      } else {
        delete sanitizedUpdates.name;
      }
    }
    const optimistic = { ...base, ...sanitizedUpdates };
    setUser(optimistic);
    await storage.setItem(STORAGE_KEYS.USER, optimistic);
    try {
      const saved = await authService.updateProfile(sanitizedUpdates);
      if (saved) {
        const mergedSaved: User = {
          ...optimistic,
          ...saved,
          name: isValidDisplayName(saved.name)
            ? saved.name.trim()
            : isValidDisplayName(optimistic.name)
            ? optimistic.name.trim()
            : '',
          avatarUrl:
            sanitizedUpdates.avatarUrl === ''
              ? ''
              : (saved.avatarUrl ?? optimistic.avatarUrl),
        };
        setUser(mergedSaved);
        await storage.setItem(STORAGE_KEYS.USER, mergedSaved);
      }
    } catch { }
  };

  const deleteAccount = async () => {
    await authService.deleteAccount();
    await clearLocalUserSessionData();
  };

  const syncQueue = async () => {
    const res = await checkinService.syncOfflineQueue();
    await updateQueueCount();
    await refreshTickets();
    return res;
  };

  const setUserLocation = async (loc: UserLocation) => {
    setUserLocationState(loc);
    await storage.setItem(STORAGE_KEYS.LOCATION, loc);
    if (user) {
      await updateProfile({ location: loc });
    }
  };

  const refreshNotifications = async () => {
    const loaded = await notificationService.getNotifications();
    setNotifications(loaded);
    setUnreadNotifCount(loaded.filter((n) => !n.read).length);
  };

  const markNotificationAsRead = async (id: string) => {
    setNotifications((prev) => {
      const next = prev.map((n) => (n.id === id ? { ...n, read: true } : n));
      setUnreadNotifCount(next.filter((n) => !n.read).length);
      return next;
    });
    await notificationService.markAsRead(id);
  };

  const markAllNotificationsAsRead = async () => {
    setNotifications((prev) => prev.map((n) => ({ ...n, read: true })));
    setUnreadNotifCount(0);
    await notificationService.markAllAsRead();
  };

  const savedEventIds = React.useMemo(() => savedEvents.map((e) => e.id), [savedEvents]);

  const toggleSaveEvent = async (eventOrId: AltEvent | string): Promise<boolean> => {
    const id = typeof eventOrId === 'string' ? eventOrId : eventOrId?.id;
    if (!id) return false;

    const current = await storage.getItem<AltEvent[]>(STORAGE_KEYS.SAVED_EVENTS, []);
    const baseList = Array.isArray(current) && current.length >= savedEvents.length ? current : savedEvents;
    const exists = baseList.some((item) => item.id === id);

    let nextList: AltEvent[];
    let nextSavedState: boolean;
    if (exists) {
      nextList = baseList.filter((item) => item.id !== id);
      nextSavedState = false;
    } else {
      const resolvedEvent =
        (typeof eventOrId === 'object' ? eventOrId : events.find((e) => e.id === id)) ||
        events.find((e) => e.id === id);
      if (!resolvedEvent) return false;
      nextList = [resolvedEvent, ...baseList.filter((item) => item.id !== id)];
      nextSavedState = true;
    }

    setSavedEvents(nextList);
    await storage.setItem(STORAGE_KEYS.SAVED_EVENTS, nextList);

    const nextIds = nextList.map((item) => item.id);
    if (user) {
      const updatedUser = { ...user, savedEventIds: nextIds };
      setUser(updatedUser);
      await storage.setItem(STORAGE_KEYS.USER, updatedUser);
    }

    // Sync directly to PostgreSQL profile
    authService.setSavedEventOnServer(id, nextSavedState).then((serverIds) => {
      if (Array.isArray(serverIds)) {
        setUser((prev) => (prev ? { ...prev, savedEventIds: serverIds } : prev));
      }
    }).catch(() => {});

    return nextSavedState;
  };

  return (
    <AppContext.Provider
      value={{
        user,
        userLocation,
        selectedDateFilter,
        isAuthenticated,
        isAuthReady,
        role,
        isOnline,
        offlineQueueCount,
        tickets,
        events,
        activeTicket,
        selectedEvent,
        savedEvents,
        savedEventIds,
        toggleSaveEvent,
        setRole,
        setUserLocation,
        setSelectedDateFilter,
        setIsOnline,
        toggleNetworkSimulation,
        login,
        signup,
        logout,
        setSessionUser,
        updateProfile,
        deleteAccount,
        refreshTickets,
        saveTicket,
        refreshEvents,
        refreshProfile,
        syncQueue,
        setActiveTicket,
        setSelectedEvent,
        notifications,
        unreadNotifCount,
        markNotificationAsRead,
        markAllNotificationsAsRead,
        refreshNotifications,
      }}
    >
      {children}
    </AppContext.Provider>
  );
};

export const useApp = () => {
  const context = useContext(AppContext);
  if (!context) {
    throw new Error('useApp must be used within an AppProvider');
  }
  return context;
};
