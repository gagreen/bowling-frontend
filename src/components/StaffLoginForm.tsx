"use client";

import { useRouter } from "next/navigation";
import { FormEvent, useState } from "react";
import { authApi, JwtToken } from "../apis/auth";
import { useAuth } from "../contexts/AuthContext";

type StaffLoginFormProps = {
  title: string;
  accountPlaceholder?: string;
  signupHref?: string;
  signupLabel?: string;
};

export function StaffLoginForm({
  title,
  accountPlaceholder = "직원 아이디",
  signupHref,
  signupLabel,
}: StaffLoginFormProps) {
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
      // Staff 로그인 API 호출
      const response = await authApi.signInStaff({ account, password });
      
      console.log("Staff 로그인 응답:", response);
      
      // 응답 구조 확인
      let tokenData = response.data;
      if (tokenData && typeof tokenData === 'object' && 'data' in tokenData && tokenData.data) {
        tokenData = tokenData.data as JwtToken;
      }
      
      const { accessToken, refreshToken, grantType } = tokenData;
      
      if (!accessToken) {
        setError("로그인 응답에 accessToken이 없습니다.");
        return;
      }

      // 임시 StaffVo 생성 (실제로는 별도 API로 Staff 정보를 가져와야 할 수 있음)
      const staffData = {
        id: 0,
        account: account,
        name: "",
        nickname: "",
        phoneNumber: "",
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      };

      login(staffData, accessToken, refreshToken, grantType || "Bearer");

      // Staff 페이지로 이동
      router.push("/staff");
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
