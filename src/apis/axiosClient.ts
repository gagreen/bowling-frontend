import axios, { AxiosInstance, AxiosError, AxiosRequestHeaders, InternalAxiosRequestConfig } from "axios";
import { authApi, JwtToken } from "./auth";

// 기본 엔드포인트 설정 (환경변수로 설정 가능)
const API_BASE_URL =
  process.env.NEXT_PUBLIC_API_BASE_URL || "http://localhost:8080";

// axios 인스턴스 생성
const axiosInstance: AxiosInstance = axios.create({
  baseURL: API_BASE_URL,
  headers: {
    "Content-Type": "application/json",
  },
  withCredentials: true, // 쿠키 기반 인증 지원
});

// 토큰 관리 함수
const getToken = (): string | null => {
  if (typeof window === "undefined") return null;
  return localStorage.getItem("accessToken");
};

const getGrantType = (): string | null => {
  if (typeof window === "undefined") return null;
  return localStorage.getItem("grantType") || "Bearer";
};

const getRefreshToken = (): string | null => {
  if (typeof window === "undefined") return null;
  return localStorage.getItem("refreshToken");
};

const isRefreshEndpoint = (url: string): boolean => {
  return url.includes("/auth/refresh");
};

const isUserApi = (url: string): boolean => {
  return url.includes("/user-api/");
};

const isStaffApi = (url: string): boolean => {
  return url.includes("/staff-api/");
};

// userId 가져오기 (토큰 또는 localStorage에서)
const getUserId = (): number | string | null => {
  if (typeof window === "undefined") return null;
  
  // 먼저 localStorage의 user 정보에서 id 가져오기
  try {
    const storedUser = localStorage.getItem("user");
    if (storedUser) {
      const userData = JSON.parse(storedUser);
      if (userData.id) {
        return userData.id;
      }
    }
  } catch (e) {
    // 파싱 실패 시 무시
  }
  
  // 토큰에서 userId 추출 시도
  const token = getToken();
  if (token) {
    const payload = decodeToken(token);
    if (payload) {
      return payload.userId || payload.sub || payload.id || null;
    }
  }
  
  return null;
};

// 인증이 필요한 경로 목록
const AUTH_REQUIRED_PATHS = [
  "/user-api/favorites", // 즐겨찾기 목록
  "/user-api/centers/", // 즐겨찾기 추가/삭제, 노트 (경로에 포함)
  "/user-api/queues", // 대기열 관련 모든 API
  "/user-api/notes", // 메모 리스트
  "/user-api/games", // 게임 관련 모든 API
  "/staff-api/", // Staff 관련 모든 API
];

// 인증이 필요한 경로인지 확인
const isAuthRequired = (url: string): boolean => {
  if (!url) return false;
  
  // 절대 경로인 경우 pathname만 추출 (쿼리 파라미터 제거)
  let normalizedUrl = url;
  try {
    if (url.startsWith("http")) {
      const urlObj = new URL(url);
      normalizedUrl = urlObj.pathname;
    } else {
      // 상대 경로인 경우 쿼리 파라미터 제거
      const queryIndex = normalizedUrl.indexOf("?");
      if (queryIndex !== -1) {
        normalizedUrl = normalizedUrl.substring(0, queryIndex);
      }
    }
  } catch (e) {
    // URL 파싱 실패 시 원본 사용
  }
  
  // /user-api/favorites 경로는 명시적으로 체크
  if (normalizedUrl === "/user-api/favorites" || normalizedUrl.includes("/user-api/favorites")) {
    return true;
  }
  
  // 다른 경로들도 체크
  const matches = AUTH_REQUIRED_PATHS.some((path) => {
    // 정확히 일치
    if (normalizedUrl === path) return true;
    // 경로로 시작하는 경우
    if (normalizedUrl.startsWith(path)) return true;
    // 경로가 포함되는 경우
    if (normalizedUrl.includes(path)) return true;
    return false;
  });
  
  // 디버깅용 (개발 환경에서만)
  if (process.env.NODE_ENV === "development") {
    console.log(`[경로 체크] 원본 URL: ${url}, 정규화 URL: ${normalizedUrl}, 인증 필요: ${matches}`);
  }
  
  return matches;
};

// 요청 인터셉터 (토큰 및 userId 추가 - 인증이 필요한 경우에만)
axiosInstance.interceptors.request.use(
  (config) => {
    const token = getToken();
    const grantType = getGrantType();
    const userId = getUserId();
    const url = config.url || "";
    const requiresAuth = isAuthRequired(url);
    
    if (!config.headers) {
      config.headers = {} as AxiosRequestHeaders;
    }
    
    // 인증이 필요한 API에만 Authorization 헤더 추가
    if (requiresAuth) {
      // 디버깅용 (개발 환경에서만)
      if (process.env.NODE_ENV === "development") {
        console.log(`[인증 필요] URL: ${url}, 토큰 존재: ${!!token}, userId: ${userId}`);
      }
      
      if (token) {
        config.headers["Authorization"] = `${grantType} ${token}`;
        
        // 디버깅용 (개발 환경에서만)
        if (process.env.NODE_ENV === "development") {
          console.log("✅ Authorization 헤더 추가:", `${grantType} ${token.substring(0, 20)}...`);
        }
      } else {
        // 인증이 필요한데 토큰이 없는 경우 경고
        if (process.env.NODE_ENV === "development") {
          console.warn(`⚠️ [경고] 인증이 필요한 API(${url})에 토큰이 없습니다.`);
        }
      }
    }
    
    // userId 헤더 추가 (인증이 필요한 경우에만)
    if (requiresAuth && userId) {
      // 일반적으로 사용되는 헤더 이름들
      config.headers["X-User-Id"] = String(userId);
      config.headers["User-Id"] = String(userId);
      config.headers["userId"] = String(userId);
      
      // 디버깅용 (개발 환경에서만)
      if (process.env.NODE_ENV === "development") {
        console.log("userId 헤더 추가:", userId);
      }
    }
    
    return config;
  },
  (error) => {
    return Promise.reject(error);
  }
);

// 리프레시 토큰 갱신 중인지 확인하는 플래그 및 Promise
let isRefreshing = false;
let refreshSubscribers: Array<(token: string) => void> = [];

const onRefreshed = (token: string) => {
  refreshSubscribers.forEach((cb) => cb(token));
  refreshSubscribers = [];
};

// 응답 인터셉터 (에러 처리 및 토큰 갱신)
axiosInstance.interceptors.response.use(
  (response) => {
    return response;
  },
  async (error: AxiosError) => {
    const originalRequest = error.config as InternalAxiosRequestConfig & { _retry?: boolean };

    // 401 에러이고, 리프레시 엔드포인트가 아니며, 아직 재시도하지 않은 경우
    if (
      error.response?.status === 401 &&
      originalRequest &&
      !isRefreshEndpoint(originalRequest.url || "") &&
      !originalRequest._retry
    ) {
      if (isRefreshing) {
        // 이미 갱신 중이면, 갱신이 완료될 때까지 대기
        return new Promise((resolve) => {
          refreshSubscribers.push((token: string) => {
            originalRequest.headers["Authorization"] = `${getGrantType()} ${token}`;
            resolve(axiosInstance(originalRequest));
          });
        });
      }

      originalRequest._retry = true;
      isRefreshing = true;

      try {
        const refreshToken = getRefreshToken();
        if (!refreshToken) {
          throw new Error("리프레시 토큰이 없습니다.");
        }

        const url = originalRequest.url || "";
        let tokenResponse;

        // 사용자 API인지 직원 API인지 확인하여 적절한 리프레시 API 호출
        if (isUserApi(url)) {
          tokenResponse = await authApi.refreshUserToken({ refreshToken });
        } else if (isStaffApi(url)) {
          tokenResponse = await authApi.refreshStaffToken({ refreshToken });
        } else {
          throw new Error("알 수 없는 API 타입입니다.");
        }

        // 응답 데이터 추출
        let tokenData: JwtToken = tokenResponse.data;
        if (tokenData && typeof tokenData === "object" && "data" in tokenData && tokenData.data) {
          tokenData = tokenData.data as JwtToken;
        }

        const { accessToken, refreshToken: newRefreshToken, grantType } = tokenData;

        if (!accessToken) {
          throw new Error("토큰 갱신 응답에 accessToken이 없습니다.");
        }

        // 새로운 토큰 저장
        setAuthToken(accessToken, grantType || "Bearer");
        if (newRefreshToken) {
          setRefreshToken(newRefreshToken);
        }

        // AuthContext 업데이트 (새로운 accessToken으로)
        // 이 부분은 나중에 AuthContext에서 처리하도록 할 수도 있습니다.
        if (typeof window !== "undefined") {
          const event = new CustomEvent("tokenRefreshed", {
            detail: { accessToken, grantType: grantType || "Bearer" },
          });
          window.dispatchEvent(event);
        }

        // 원래 요청 재시도
        originalRequest.headers["Authorization"] = `${grantType || "Bearer"} ${accessToken}`;
        
        // 대기 중인 모든 요청에 새 토큰 전달
        onRefreshed(accessToken);
        isRefreshing = false;

        return axiosInstance(originalRequest);
      } catch (refreshError) {
        // 리프레시 토큰 갱신 실패 시 로그아웃 처리
        isRefreshing = false;
        refreshSubscribers = [];
        
        removeAuthToken();
        if (typeof window !== "undefined") {
          const event = new CustomEvent("tokenRefreshFailed");
          window.dispatchEvent(event);
        }

        return Promise.reject(refreshError);
      }
    }
    // 기존 에러 처리 로직
    if (error.response) {
      // 서버에서 응답이 왔지만 에러 상태 코드
      let message: string = "";
      if (error.response.data && typeof error.response.data === "object" && "message" in error.response.data.data) {
        const msg = (error.response.data.data as { message?: unknown }).message;
        message = msg ? String(msg) : "";
      } 
      console.log(message);
      if (!message && error instanceof Error) {
        message = error.message;
      }
      if (!message) {
        message = String(error);
      }
      
      return Promise.reject(new Error(message || `Request failed: ${error.response.status}`));
    } else if (error.request) {
      // 요청은 보냈지만 응답을 받지 못함
      return Promise.reject(new Error("Network error: No response from server"));
    } else {
      // 요청 설정 중 에러
      return Promise.reject(error);
    }
  }
);

// 토큰 저장 함수 (외부에서 사용 가능)
export const setAuthToken = (token: string, grantType: string = "Bearer") => {
  if (typeof window === "undefined") {
    console.warn("[setAuthToken] window가 정의되지 않았습니다 (SSR 환경)");
    return;
  }
  
  if (!token || token.trim() === "") {
    console.error("[setAuthToken] 토큰이 비어있습니다!");
    return;
  }
  
  try {
    localStorage.setItem("accessToken", token);
    localStorage.setItem("grantType", grantType);
    console.log("[setAuthToken] 토큰 저장 성공:", { 
      token: token.substring(0, 20) + "...", 
      grantType 
    });
  } catch (error) {
    console.error("[setAuthToken] localStorage 저장 실패:", error);
  }
};

// 리프레시 토큰 저장 함수
export const setRefreshToken = (refreshToken: string) => {
  if (typeof window === "undefined") {
    console.warn("[setRefreshToken] window가 정의되지 않았습니다 (SSR 환경)");
    return;
  }
  
  if (!refreshToken || refreshToken.trim() === "") {
    console.error("[setRefreshToken] 리프레시 토큰이 비어있습니다!");
    return;
  }
  
  try {
    localStorage.setItem("refreshToken", refreshToken);
    console.log("[setRefreshToken] 리프레시 토큰 저장 성공");
  } catch (error) {
    console.error("[setRefreshToken] localStorage 저장 실패:", error);
  }
};

// 리프레시 토큰 조회 함수 (외부에서 사용 가능)
export const getCurrentRefreshToken = (): string | null => {
  return getRefreshToken();
};

// 토큰 제거 함수
export const removeAuthToken = () => {
  if (typeof window !== "undefined") {
    localStorage.removeItem("accessToken");
    localStorage.removeItem("refreshToken");
    localStorage.removeItem("grantType");
  }
};

// JWT 토큰에서 payload 추출 (userId 등 정보 추출용)
export const decodeToken = (token: string): any | null => {
  try {
    const base64Url = token.split(".")[1];
    if (!base64Url) return null;
    
    const base64 = base64Url.replace(/-/g, "+").replace(/_/g, "/");
    const jsonPayload = decodeURIComponent(
      atob(base64)
        .split("")
        .map((c) => "%" + ("00" + c.charCodeAt(0).toString(16)).slice(-2))
        .join("")
    );
    
    return JSON.parse(jsonPayload);
  } catch (error) {
    console.error("토큰 디코딩 실패:", error);
    return null;
  }
};

// 토큰에서 userId 추출
export const getUserIdFromToken = (): number | string | null => {
  if (typeof window === "undefined") return null;
  
  const token = getToken();
  if (!token) return null;
  
  const payload = decodeToken(token);
  if (!payload) return null;
  
  // JWT payload에서 userId를 찾음 (일반적으로 sub, userId, id 등)
  return payload.userId || payload.sub || payload.id || null;
};

// 현재 저장된 토큰 가져오기 (외부에서 사용 가능)
export const getCurrentToken = (): string | null => {
  return getToken();
};

export default axiosInstance;
