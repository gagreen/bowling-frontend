"use client";

import { useRouter } from "next/navigation";
import { FormEvent, useMemo, useState } from "react";
import { authApi, SignUpDto } from "../apis/auth";
import { useAuth } from "../contexts/AuthContext";

type BaseField = {
  name: string;
  label: string;
  type?: string;
  placeholder?: string;
  required?: boolean;
};

type SignupFormProps = {
  title: string;
  description?: string;
  fields: BaseField[];
  centers?: { id: string; name: string }[];
  centerLabel?: string;
  loginHref?: string;
  loginLabel?: string;
};

export function SignupForm({ title, description, fields, centers, centerLabel }: SignupFormProps) {
  const showCenterSelect = useMemo(() => Boolean(centers?.length), [centers]);
  const router = useRouter();
  const { login } = useAuth();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setError(null);
    setLoading(true);

    const formData = new FormData(e.currentTarget);

    try {
      // 회원가입 데이터 구성
      const signUpData: SignUpDto = {
        account: formData.get("account") as string,
        password: formData.get("pw") as string || formData.get("password") as string,
        name: formData.get("name") as string,
        nickname: formData.get("nickname") as string,
        phoneNumber: formData.get("phoneNumber") as string,
      };

      // 회원가입 API 호출
      const response = await authApi.signUpUser(signUpData);
      const userDto = response.data;

      // UserDto를 UserVo로 변환 (회원가입 응답에는 id, createdAt, updatedAt이 없을 수 있음)
      const userVo = {
        id: 0, // 회원가입 응답에 id가 없을 수 있으므로 임시값
        account: userDto.account,
        name: userDto.name,
        nickname: userDto.nickname,
        phoneNumber: userDto.phoneNumber,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      };

      // 회원가입 성공 후 자동 로그인을 위해 로그인 API 호출
      try {
        const loginResponse = await authApi.signInUser({
          account: signUpData.account,
          password: signUpData.password,
        });
        const { accessToken, grantType } = loginResponse.data;

        // AuthContext 업데이트
        login(userVo, accessToken, grantType);
      } catch (loginErr) {
        // 로그인 실패해도 회원가입은 성공했으므로 계속 진행
        console.warn("자동 로그인 실패:", loginErr);
      }

      // 홈으로 이동
      router.push("/");
    } catch (err) {
      setError(err instanceof Error ? err.message : "회원가입에 실패했습니다.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <main style={mainStyle}>
        <div style={cardStyle}>
          <header style={{ marginBottom: "20px" }}>
            <h1 style={{ color: "#111827", margin: "0 0 8px", fontSize: "24px", fontWeight: 700 }}>{title}</h1>
            {description && <p style={{ margin: 0, color: "#666", fontSize: "14px" }}>{description}</p>}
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
            {showCenterSelect && (
              <label style={labelStyle}>
                <span>{centerLabel ?? "센터 선택 (선택 사항)"}</span>
                <select name="centerId" style={inputStyle} defaultValue="" disabled={loading}>
                  <option value="">선택 안 함</option>
                  {centers!.map((center) => (
                    <option key={center.id} value={center.id}>
                      {center.name}
                    </option>
                  ))}
                </select>
              </label>
            )}

            {fields.map((field) => (
              <label key={field.name} style={labelStyle}>
                <span>{field.label}</span>
                <input
                  name={field.name}
                  type={field.type ?? "text"}
                  placeholder={field.placeholder}
                  required={field.required ?? true}
                  disabled={loading}
                  style={inputStyle}
                />
              </label>
            ))}

            <button type="submit" disabled={loading} style={buttonStyle}>
              {loading ? "회원가입 중..." : "회원가입"}
            </button>
          </form>
        </div>
      </main>
  );
}

const mainStyle: React.CSSProperties = {
  minHeight: "100vh",
  display: "flex",
  alignItems: "center",
  justifyContent: "center",
  background: "#f6f7fb",
  padding: "24px",
};

const cardStyle: React.CSSProperties = {
  width: "100%",
  maxWidth: "480px",
  background: "#fff",
  borderRadius: "16px",
  boxShadow: "0 10px 40px rgba(0,0,0,0.08)",
  padding: "28px",
  boxSizing: "border-box",
};

const labelStyle: React.CSSProperties = {
  display: "grid",
  gap: "6px",
  fontSize: "14px",
  color: "#374151",
};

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
