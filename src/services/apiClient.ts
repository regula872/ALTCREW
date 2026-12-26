import { Platform, NativeModules } from "react-native";
import Constants from "expo-constants";
import { storage } from "./storage";

// Current active LAN IP address for backend server
const DEV_LAN_BACKEND = "https://api.35.200.180.13.sslip.io";

/**
 * Dynamically resolves the backend API URL:
 * 1. EXPO_PUBLIC_API_URL environment variable if set
 * 2. Web browser on localhost/IP -> http://<hostname>:4000 or http://localhost:4000
 * 3. Mobile native packager hostUri from Expo Constants (dynamically resolves Metro host IP!)
 * 4. Mobile native packager scriptURL hostname if available
 * 5. Current local network IP (10.241.87.25:4000)
 */
const normalizeBackendUrl = (rawUrl: string): string => {
  const trimmed = rawUrl.trim().replace(/\/+$/, "");
  return trimmed.replace(/^(https?:\/\/[^/:]+):+(\d+)(.*)$/i, "$1:$2$3");
};

export const getDevBackendUrl = (): string => {
  if (process.env.EXPO_PUBLIC_API_URL) {
    return normalizeBackendUrl(process.env.EXPO_PUBLIC_API_URL);
  }
  if (Platform.OS === "web" && typeof window !== "undefined") {
    if (
      window.location.hostname === "localhost" ||
      window.location.hostname === "127.0.0.1"
    ) {
      return "http://localhost:4000";
    }
    if (window.location.hostname) {
      return normalizeBackendUrl(`http://${window.location.hostname}:4000`);
    }
    return "http://localhost:4000";
  }

  // 1. Check Expo Constants hostUri (Expo Go / Development builds provide host:port here)
  try {
    const hostUri =
      Constants.expoConfig?.hostUri ||
      (Constants as any)?.manifest2?.extra?.expoClient?.hostUri ||
      (Constants as any)?.manifest2?.extra?.expoGo?.debuggerHost ||
      (Constants as any)?.manifest?.debuggerHost;
    if (hostUri) {
      const host = String(hostUri).split(":")[0].trim().replace(/:+$/, "");
      if (host && host !== "localhost" && host !== "127.0.0.1") {
        return normalizeBackendUrl(`http://${host}:4000`);
      }
    }
  } catch (e) {
    console.log("[API] Expo hostUri resolution note:", e);
  }

  // 2. Check NativeModules SourceCode scriptURL
  try {
    const scriptURL: string | undefined = (NativeModules as any)?.SourceCode
      ?.scriptURL;
    if (scriptURL) {
      const match = scriptURL.match(/^https?:\/\/([^/:]+)/);
      const host = match?.[1]?.trim().replace(/:+$/, "");
      if (host && host !== "localhost" && host !== "127.0.0.1") {
        return normalizeBackendUrl(`http://${host}:4000`);
      }
    }
  } catch {}

  // 3. Fallback to current verified LAN IP
  return normalizeBackendUrl(DEV_LAN_BACKEND);
};

export const HAS_REMOTE_BACKEND = true;
export const API_BASE_URL = DEV_LAN_BACKEND;

const COVER_THEME_POSTERS: Record<string, any> = {
  orange: require("../../assets/discover_poster_1.jpg"),
  cobalt: require("../../assets/discover_poster_2.jpg"),
  green: require("../../assets/discover_poster_3.jpg"),
  pink: require("../../assets/welcome_collage.jpg"),
  gray: require("../../assets/host_welcome_hero.jpg"),
};

/**
 * Resolves stored media paths (e.g. `/uploads/photos/...`) against the active backend URL.
 */
export const resolveMediaUrl = (uri?: string | null): string | undefined => {
  if (!uri || typeof uri !== "string") return undefined;
  const trimmed = uri.trim();
  if (!trimmed || trimmed.startsWith("theme:")) return undefined;
  if (trimmed.startsWith("storage://")) {
    return `${getDevBackendUrl()}/uploads/${trimmed.slice("storage://".length)}`;
  }
  const minioLanMatch = trimmed.match(/^https?:\/\/(?:192\.168\.\d+\.\d+|10\.\d+\.\d+\.\d+|172\.\d+\.\d+\.\d+|localhost|127\.0\.0\.1|minio):9000\/[^/]+\/(photos\/[^?]+)/i);
  if (minioLanMatch?.[1]) {
    return `${getDevBackendUrl()}/uploads/${minioLanMatch[1]}`;
  }
  const staleBackendUploadMatch = trimmed.match(/^https?:\/\/(?:192\.168\.\d+\.\d+|10\.\d+\.\d+\.\d+|172\.\d+\.\d+\.\d+|localhost|127\.0\.0\.1|api\.35\.200\.180\.13\.sslip\.io)(?::\d+)?(\/uploads\/.+)$/i);
  if (staleBackendUploadMatch?.[1]) {
    return `${getDevBackendUrl()}${staleBackendUploadMatch[1]}`;
  }
  if (trimmed.startsWith("/uploads/")) {
    return `${getDevBackendUrl()}${trimmed}`;
  }
  if (trimmed.startsWith("uploads/")) {
    return `${getDevBackendUrl()}/${trimmed}`;
  }
  return trimmed;
};

/**
 * Resolves an event poster source supporting uploaded URLs/base64, bundled `theme:<id>` covers, and fallback assets.
 */
export const resolveEventCoverSource = (
  coverImage?: string | null,
  fallback?: any,
  coverTheme?: string | null,
): any => {
  if (coverImage && typeof coverImage === "string") {
    const trimmed = coverImage.trim();
    if (trimmed.startsWith("theme:")) {
      const key = trimmed.slice(6).trim().toLowerCase();
      if (COVER_THEME_POSTERS[key]) return COVER_THEME_POSTERS[key];
    } else {
      const resolved = resolveMediaUrl(trimmed);
      if (resolved) return { uri: resolved };
    }
  }
  if (coverTheme && typeof coverTheme === "string") {
    const key = coverTheme.trim().toLowerCase();
    if (COVER_THEME_POSTERS[key]) return COVER_THEME_POSTERS[key];
  }
  return fallback;
};

export const TOKEN_STORAGE_KEYS = {
  ACCESS_TOKEN: "@altcrew_access_token",
  REFRESH_TOKEN: "@altcrew_refresh_token",
};

/**
 * Production-Grade Client API Exception
 * Encapsulates HTTP status, application error codes, and network offline flags.
 */
export class ApiError extends Error {
  public readonly statusCode: number;
  public readonly code: string;
  public readonly isNetworkError: boolean;
  public readonly details?: any;

  constructor(
    message: string,
    statusCode: number = 0,
    code: string = "UNKNOWN_ERROR",
    isNetworkError: boolean = false,
    details?: any,
  ) {
    super(message);
    this.name = "ApiError";
    this.statusCode = statusCode;
    this.code = code;
    this.isNetworkError = isNetworkError;
    this.details = details;
  }
}

export class ApiClient {
  // Reduced timeout to 5s for fast fallback to local mode on poor/no network
  public static readonly DEFAULT_TIMEOUT_MS = 5000;

  // Issue 3: Replaced rigid 20s lock with progressive consecutive failure tracking
  private static consecutiveFailures = 0;
  private static lastFailureTime = 0;
  private static readonly MAX_FAILURES_BEFORE_DEBOUNCE = 3;
  private static readonly DEBOUNCE_COOLDOWN_MS = 8000; // 8s cooldown (> 5s timeout) after 3 consecutive failures
  private static refreshPromise: Promise<boolean> | null = null;

  static async getAccessToken(): Promise<string | null> {
    return await storage.getItem<string | null>(
      TOKEN_STORAGE_KEYS.ACCESS_TOKEN,
      null,
    );
  }

  static async getRefreshToken(): Promise<string | null> {
    return await storage.getItem<string | null>(
      TOKEN_STORAGE_KEYS.REFRESH_TOKEN,
      null,
    );
  }

  static async saveTokens(
    accessToken: string,
    refreshToken: string,
  ): Promise<void> {
    await storage.setItem(TOKEN_STORAGE_KEYS.ACCESS_TOKEN, accessToken);
    await storage.setItem(TOKEN_STORAGE_KEYS.REFRESH_TOKEN, refreshToken);
  }

  static async clearTokens(): Promise<void> {
    await storage.removeItem(TOKEN_STORAGE_KEYS.ACCESS_TOKEN);
    await storage.removeItem(TOKEN_STORAGE_KEYS.REFRESH_TOKEN);
  }

  /**
   * Resets offline lock and failure counters
   */
  static resetOfflineState(): void {
    this.consecutiveFailures = 0;
    this.lastFailureTime = 0;
  }

  /**
   * Returns whether client currently considers backend online
   */
  static isOnline(): boolean {
    return this.consecutiveFailures < this.MAX_FAILURES_BEFORE_DEBOUNCE;
  }

  /**
   * Universal fetch wrapper with automatic timeout, safe non-JSON response parsing,
   * token injection, auto-refresh on 401, controlled retries, and non-blocking offline degradation.
   */
  static async request<T>(
    endpoint: string,
    options: RequestInit = {},
    timeoutMs: number = ApiClient.DEFAULT_TIMEOUT_MS,
    retryCount: number = 1,
  ): Promise<T> {
    if (!HAS_REMOTE_BACKEND) {
      throw new ApiError(
        "App running in offline-only mode.",
        0,
        "OFFLINE_MODE",
        true,
      );
    }

    // Apply an 8s debounce after 3+ consecutive failures to avoid timeout floods
    if (
      this.consecutiveFailures >= this.MAX_FAILURES_BEFORE_DEBOUNCE &&
      Date.now() - this.lastFailureTime < this.DEBOUNCE_COOLDOWN_MS
    ) {
      throw new ApiError(
        "Backend temporarily unreachable. Using local cache.",
        0,
        "OFFLINE_MODE",
        true,
      );
    }

    const baseUrl = getDevBackendUrl();
    const url = `${baseUrl}${endpoint}`;
    const accessToken = await this.getAccessToken();

    const headers: Record<string, string> = {
      Accept: "application/json",
      "Content-Type": "application/json",
      ...((options.headers as Record<string, string>) || {}),
    };

    if (
      accessToken &&
      typeof accessToken === "string" &&
      accessToken.trim() !== "" &&
      accessToken !== "null" &&
      accessToken !== "undefined"
    ) {
      headers["Authorization"] = `Bearer ${accessToken.trim()}`;
    }

    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), timeoutMs);
    const method = options.method || "GET";
    const startTime = Date.now();

    console.log(`[NET_REQ] 🚀 ${method} ${url}`);

    try {
      const response = await fetch(url, {
        ...options,
        headers,
        signal: controller.signal,
      });

      clearTimeout(timeoutId);
      const elapsed = Date.now() - startTime;

      // On successful network response, immediately restore online state
      this.consecutiveFailures = 0;
      this.lastFailureTime = 0;

      // Safe body parsing: handles JSON as well as raw proxy error pages
      const rawText = await response.text();
      let data: any;
      try {
        data = rawText ? JSON.parse(rawText) : {};
      } catch {
        data = {
          error: {
            code: "NON_JSON_RESPONSE",
            message:
              rawText || response.statusText || "Non-JSON server response",
          },
        };
      }

      if (!response.ok) {
        // Handle 401 Session Token Expiration with Automatic Refresh
        if (
          response.status === 401 &&
          (data?.error?.code === "TOKEN_EXPIRED" ||
            data?.error?.code === "UNAUTHORIZED" ||
            data?.error?.code === "INVALID_TOKEN")
        ) {
          const refreshed = await this.tryRefreshToken();
          if (refreshed) {
            const newAccessToken = await this.getAccessToken();
            if (newAccessToken && newAccessToken.trim()) {
              headers["Authorization"] = `Bearer ${newAccessToken.trim()}`;
            } else {
              delete headers["Authorization"];
            }
            const retryController = new AbortController();
            const retryTimeoutId = setTimeout(() => retryController.abort(), timeoutMs);
            let retryRes: Response;
            try {
              retryRes = await fetch(url, { ...options, headers, signal: retryController.signal });
            } finally {
              clearTimeout(retryTimeoutId);
            }
            const retryText = await retryRes.text();
            let retryData: any;
            try {
              retryData = JSON.parse(retryText);
            } catch {
              retryData = { error: { message: retryText } };
            }
            if (!retryRes.ok) {
              throw new ApiError(
                retryData?.error?.message || "Unauthorized",
                retryRes.status,
                retryData?.error?.code || "UNAUTHORIZED",
              );
            }
            console.log(
              `[NET_RES] ✅ ${method} ${url} -> HTTP 200 (Refreshed, ${Date.now() - startTime}ms)`,
            );
            return (
              retryData.data !== undefined ? retryData.data : retryData
            ) as T;
          }
        }

        console.log(
          `[NET_RES] ⚠️ ${method} ${url} -> HTTP ${response.status} (${elapsed}ms)`,
        );

        const errMsg =
          data?.error?.message ||
          data?.message ||
          `Server returned HTTP ${response.status}`;
        const errCode = data?.error?.code || "SERVER_ERROR";
        throw new ApiError(
          errMsg,
          response.status,
          errCode,
          false,
          data?.error?.details,
        );
      }

      console.log(
        `[NET_RES] ✅ ${method} ${url} -> HTTP ${response.status} (${elapsed}ms)`,
      );
      return (data.data !== undefined ? data.data : data) as T;
    } catch (err: any) {
      clearTimeout(timeoutId);
      const elapsed = Date.now() - startTime;

      // If already an ApiError with offline mode, rethrow directly
      if (err instanceof ApiError && err.code === "OFFLINE_MODE") {
        throw err;
      }

      // Check if this was an abort/timeout
      const isTimeout =
        err.name === "AbortError" ||
        err.message?.includes("aborted") ||
        err.message?.includes("canceled");

      // Check if this is a network failure
      const isNet =
        isTimeout ||
        err.message?.includes("Network request failed") ||
        err.message?.includes("fetch failed") ||
        err.message?.includes("ECONNREFUSED");

      console.log(
        `[NET_FAIL] ℹ️ ${method} ${url} (${elapsed}ms): ${err?.message || err}`,
      );

      // Controlled retry: retry idempotent GET requests once with 300ms backoff
      if (
        retryCount > 0 &&
        isNet &&
        (!options.method || options.method === "GET")
      ) {
        await new Promise((resolve) => setTimeout(resolve, 300));
        return this.request<T>(endpoint, options, timeoutMs, retryCount - 1);
      }

      // Increment failure counter only after retry fails
      this.consecutiveFailures += 1;
      this.lastFailureTime = Date.now();

      if (err instanceof ApiError) {
        throw err;
      }

      if (isTimeout) {
        throw new ApiError(
          `Request to ${endpoint} timed out after ${timeoutMs / 1000}s.`,
          408,
          "REQUEST_TIMEOUT",
          true,
        );
      }

      throw new ApiError(
        isNet
          ? "Network offline or server unreachable. Using local cache."
          : err.message || "Unknown network error",
        0,
        isNet ? "NETWORK_ERROR" : "FETCH_ERROR",
        isNet,
      );
    }
  }

  private static async tryRefreshToken(): Promise<boolean> {
    if (this.refreshPromise) {
      return this.refreshPromise;
    }

    const work = (async () => {
      const refreshToken = await this.getRefreshToken();
      if (!refreshToken || !refreshToken.trim()) {
        return false;
      }

      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), ApiClient.DEFAULT_TIMEOUT_MS);
      try {
        const baseUrl = getDevBackendUrl();
        const response = await fetch(`${baseUrl}/api/v1/auth/refresh-token`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ refreshToken }),
          signal: controller.signal,
        });

        if (!response.ok) {
          await this.clearTokens();
          return false;
        }

        const json = await response.json();
        if (json.success && json.data?.tokens) {
          await this.saveTokens(
            json.data.tokens.accessToken,
            json.data.tokens.refreshToken,
          );
          return true;
        }
        return false;
      } catch {
        return false;
      } finally {
        clearTimeout(timeoutId);
      }
    })();

    this.refreshPromise = work;
    try {
      return await work;
    } finally {
      this.refreshPromise = null;
    }
  }
}
