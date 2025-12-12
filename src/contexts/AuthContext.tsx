"use client";

import { createContext, ReactNode, useContext, useEffect, useState } from "react";
import { UserVo } from "../apis/auth";
import { removeAuthToken, setAuthToken, setRefreshToken } from "../apis/axiosClient";

interface AuthContextType {
  isAuthenticated: boolean;
  isLoading: boolean;
  user: UserVo | null;
  login: (userData: UserVo, accessToken: string, refreshToken?: string, grantType?: string) => void;
  logout: () => void;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const [user, setUser] = useState<UserVo | null>(null);

  // 초기 로드 시 로그인 상태 확인 (localStorage에서 토큰 및 사용자 정보 확인)
  useEffect(() => {
    if (typeof window === "undefined") {
      setIsLoading(false);
      return;
    }

    const storedUser = localStorage.getItem("user");
    const storedToken = localStorage.getItem("accessToken");

    if (storedUser && storedToken) {
      try {
        const userData = JSON.parse(storedUser);
        setUser(userData);
        setIsAuthenticated(true);
      } catch (e) {
        // 파싱 실패 시 토큰도 제거
        removeAuthToken();
      }
    } else if (!storedToken) {
      // 토큰이 없으면 사용자 정보도 제거
      localStorage.removeItem("user");
    }

    setIsLoading(false);

    // 토큰 갱신 이벤트 리스너
    const handleTokenRefreshed = (event: CustomEvent<{ accessToken: string; grantType: string }>) => {
      const { accessToken, grantType } = event.detail;
      setAuthToken(accessToken, grantType);
      console.log("[AuthContext] 토큰이 자동으로 갱신되었습니다.");
    };

    // 토큰 갱신 실패 이벤트 리스너 (로그아웃 처리)
    const handleTokenRefreshFailed = () => {
      console.log("[AuthContext] 토큰 갱신 실패로 인해 로그아웃합니다.");
      // 직접 로그아웃 처리 (의존성 배열 문제 회피)
      setUser(null);
      setIsAuthenticated(false);
      removeAuthToken();
      localStorage.removeItem("user");
    };

    window.addEventListener("tokenRefreshed", handleTokenRefreshed as EventListener);
    window.addEventListener("tokenRefreshFailed", handleTokenRefreshFailed);

    return () => {
      window.removeEventListener("tokenRefreshed", handleTokenRefreshed as EventListener);
      window.removeEventListener("tokenRefreshFailed", handleTokenRefreshFailed);
    };
  }, []);

  const login = (userData: UserVo, accessToken: string, refreshToken?: string, grantType: string = "Bearer") => {
    console.log("[AuthContext] login 호출:", { 
      accessToken: accessToken ? accessToken.substring(0, 20) + "..." : "없음",
      refreshToken: refreshToken ? refreshToken.substring(0, 20) + "..." : "없음",
      grantType,
      userData 
    });
    
    // accessToken 검증
    if (!accessToken || accessToken.trim() === "") {
      console.error("[AuthContext] accessToken이 비어있습니다!");
      return;
    }
    
    setUser(userData);
    setIsAuthenticated(true);
    
    // 토큰 저장
    setAuthToken(accessToken, grantType);
    
    // 리프레시 토큰 저장 (제공된 경우)
    if (refreshToken && refreshToken.trim() !== "") {
      setRefreshToken(refreshToken);
    }
    
    // 사용자 정보 저장
    localStorage.setItem("user", JSON.stringify(userData));
    
    // 저장 확인
    const savedToken = localStorage.getItem("accessToken");
    console.log("[AuthContext] 저장 후 확인:", savedToken ? savedToken.substring(0, 20) + "..." : "저장 실패");
  };

  const logout = () => {
    setUser(null);
    setIsAuthenticated(false);
    removeAuthToken();
    localStorage.removeItem("user");
  };

  return (
    <AuthContext.Provider value={{ isAuthenticated, isLoading, user, login, logout }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error("useAuth must be used within an AuthProvider");
  }
  return context;
}
