"use client";

import { useRouter } from "next/navigation";
import { FormEvent, useState } from "react";
import { authApi, JwtToken } from "../apis/auth";
import { useAuth } from "../contexts/AuthContext";

type LoginFormProps = {
  title: string;
  accountPlaceholder?: string;
  signupHref?: string;
  signupLabel?: string;
};

export function LoginForm({
  title,
  accountPlaceholder = "아이디",
  signupHref,
  signupLabel,
}: LoginFormProps) {
  const router = useRouter();
  const { login } = useAuth();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setError(null);
    setLoading(true);

    const formData = new FormData(e.currentTarget);
    const account = formData.get("account") as string;
    const password = formData.get("password") as string;

    try {
      // 로그인 API 호출
      const response = await authApi.signInUser({ account, password });
      
      // 응답 데이터 확인 및 디버깅
      console.log("로그인 응답 전체:", response);
      console.log("로그인 응답 data:", response.data);
      
      // API 응답이 래퍼로 감싸져 있을 수 있음 (예: { success, statusCode, data: { accessToken, ... } })
      // 또는 직접 JwtToken일 수 있음 (예: { accessToken, grantType, refreshToken })
      let tokenData = response.data;
      
      // 래퍼 구조인 경우 data 필드 확인
      if (tokenData && typeof tokenData === 'object' && 'data' in tokenData && tokenData.data) {
        console.log("래퍼 구조 감지, data 필드 사용");
        tokenData = tokenData.data as JwtToken;
      }
      
      const { accessToken, refreshToken, grantType } = tokenData;
      
      // accessToken이 없으면 에러
      if (!accessToken) {
        console.error("accessToken이 응답에 없습니다. 응답 구조:", response.data);
        setError("로그인 응답에 accessToken이 없습니다.");
        return;
      }

      // accessToken과 grantType을 localStorage에 저장 (Bearer Token으로 사용)
      // login 함수 내부에서 setAuthToken이 호출되어 저장됨

      // 회원가입 응답과 동일한 구조라고 가정하고 UserVo 생성
      // 실제로는 별도 API로 사용자 정보를 가져와야 할 수도 있음
      // 일단 회원가입 응답 구조(UserDto)를 기반으로 UserVo 생성
      // 로그인 응답에 사용자 정보가 포함되어 있다면 그걸 사용
      const userData = {
        id: tokenData.id,
        account,
        nickname: tokenData.nickname
      };

      // 로그인 성공 시 AuthContext 업데이트 및 accessToken, refreshToken 저장
      // 이후 모든 API 요청에 Authorization: Bearer {accessToken} 헤더가 자동으로 추가됨
      console.log("토큰 저장 시도:", { 
        accessToken: accessToken.substring(0, 20) + "...", 
        refreshToken: refreshToken ? refreshToken.substring(0, 20) + "..." : "없음",
        grantType: grantType || "Bearer" 
      });
      login(userData, accessToken, refreshToken, grantType || "Bearer");
      
      // 저장 확인
      const savedToken = localStorage.getItem("accessToken");
      console.log("저장된 토큰 확인:", savedToken ? savedToken.substring(0, 20) + "..." : "없음");

      // 홈으로 이동
      router.push("/");
    } catch (err) {
      setError(err instanceof Error ? err.message : "로그인에 실패했습니다.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <main
      style={{
        minHeight: "100vh",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        background: "#f6f7fb",
        padding: "24px",
      }}
    >
      <div
        style={{
          width: "100%",
          maxWidth: "420px",
          background: "#fff",
          borderRadius: "16px",
          boxShadow: "0 10px 40px rgba(0,0,0,0.08)",
          padding: "28px",
          boxSizing: "border-box",
        }}
      >
        <header style={{ marginBottom: "24px" }}>
          <h1 style={{ color: "#111827", margin: "0 0 8px", fontSize: "24px", fontWeight: 700 }}>{title}</h1>
        </header>

        {error && (
          <div
            style={{
              padding: "12px",
              marginBottom: "16px",
              backgroundColor: "#fef2f2",
              color: "#dc2626",
              borderRadius: "8px",
              fontSize: "14px",
            }}
          >
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} style={{ display: "grid", gap: "12px" }}>
          <input
            type="text"
            name="account"
            placeholder={accountPlaceholder}
            required
            disabled={loading}
            style={inputStyle}
          />
          <input
            type="password"
            name="password"
            placeholder="비밀번호"
            required
            disabled={loading}
            style={inputStyle}
          />
          <button type="submit" disabled={loading} style={buttonStyle}>
            {loading ? "로그인 중..." : "로그인"}
          </button>
        </form>
        {signupHref && signupLabel ? (
          <div style={{ marginTop: "16px" }}>
            <button
              type="button"
              onClick={() => router.push(signupHref)}
              style={{
                display: "block",
                width: "100%",
                textAlign: "center",
                padding: "12px 14px",
                borderRadius: "10px",
                border: "1px solid #d1d5db",
                background: "#f8fafc",
                color: "#0f172a",
                fontWeight: 700,
                cursor: "pointer",
                transition: "all 0.2s ease",
              }}
            >
              {signupLabel}
            </button>
          </div>
        ) : null}
      </div>
    </main>
  );
}

const inputStyle: React.CSSProperties = {
  padding: "12px 14px",
  borderRadius: "10px",
  border: "1px solid #d1d5db",
  fontSize: "14px",
  outline: "none",
};

const buttonStyle: React.CSSProperties = {
  padding: "12px 14px",
  borderRadius: "10px",
  border: "none",
  background: "#111827",
  color: "#fff",
  fontSize: "15px",
  fontWeight: 700,
  cursor: "pointer",
};
