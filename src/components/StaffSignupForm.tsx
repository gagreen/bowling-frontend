"use client";

import { useRouter } from "next/navigation";
import { FormEvent, useEffect, useState } from "react";
import { authApi, StaffSignUpPayload } from "../apis/auth";
import { BowlingCenterVo, centerApi } from "../apis/centers";
import { useAuth } from "../contexts/AuthContext";

type BaseField = {
  name: string;
  label: string;
  type?: string;
  placeholder?: string;
  required?: boolean;
};

type StaffSignupFormProps = {
  title: string;
  description?: string;
  fields: BaseField[];
};

export function StaffSignupForm({ title, description, fields }: StaffSignupFormProps) {
  const router = useRouter();
  const { login } = useAuth();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [centers, setCenters] = useState<BowlingCenterVo[]>([]);
  const [centersLoading, setCentersLoading] = useState(false);
  const [selectedCenterId, setSelectedCenterId] = useState<string>("");

  // 센터 목록 로드
  useEffect(() => {
    const loadCenters = async () => {
      setCentersLoading(true);
      try {
        // 모든 센터 목록 가져오기 (빈 키워드로 검색)
        const response = await centerApi.searchCenters({ page: 1, size: 100 });
        const responseData = response.data.data;
        const centersData = responseData?.content || [];
        setCenters(centersData);
      } catch (err) {
        console.error("센터 목록 로드 실패:", err);
        setError("센터 목록을 불러오는 중 오류가 발생했습니다.");
      } finally {
        setCentersLoading(false);
      }
    };

    loadCenters();
  }, []);

  const handleSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setError(null);
    setLoading(true);

    const formData = new FormData(e.currentTarget);
    const centerId = formData.get("centerId") as string;

    // 센터 선택 필수
    if (!centerId || centerId === "") {
      setError("센터를 선택해주세요.");
      setLoading(false);
      return;
    }

    try {
      // Staff 회원가입 데이터 구성
      const signUpData: StaffSignUpPayload = {
        account: formData.get("account") as string,
        pw: formData.get("pw") as string,
        name: formData.get("name") as string,
        phoneNumber: formData.get("phoneNumber") as string,
        centerId: centerId || null, // 센터 ID 전달
      };
      
      console.log("Staff 회원가입 데이터:", signUpData);

      // 회원가입 API 호출
      const response = await authApi.signUpStaff(signUpData);
      
      // Staff 회원가입 응답 처리 (일반 사용자와 다를 수 있음)
      // TODO: Staff 회원가입 응답 구조 확인 필요

      // 회원가입 성공 후 자동 로그인을 위해 로그인 API 호출
      try {
        const loginResponse = await authApi.signInStaff({
          account: signUpData.account, // Staff 로그인은 email 사용
          password: signUpData.pw,
        });
        
        // 응답 구조 확인
        let tokenData = loginResponse.data;
        if (tokenData && typeof tokenData === 'object' && 'data' in tokenData && tokenData.data) {
          tokenData = tokenData.data;
        }
        
        const { accessToken, grantType } = tokenData;

        if (accessToken) {
          // 임시 UserVo 생성 (Staff 정보는 별도 API로 가져와야 할 수 있음)
          const staffVo = {
            id: 0,
            account: signUpData.account,
            name: signUpData.name,
            nickname: signUpData.name,
            phoneNumber: signUpData.phoneNumber,
            createdAt: new Date().toISOString(),
            updatedAt: new Date().toISOString(),
          };

          login(staffVo, accessToken, grantType || "Bearer");
          
          // Staff 페이지로 이동
          router.push("/staff");
        }
      } catch (loginErr) {
        console.warn("자동 로그인 실패:", loginErr);
        // 회원가입은 성공했으므로 로그인 페이지로 이동
        router.push("/staff/sign-in");
      }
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
          {/* 센터 선택 (필수) */}
          <label style={labelStyle}>
            <span>센터 선택 *</span>
            {centersLoading ? (
              <div style={{ padding: "12px", textAlign: "center", color: "#6b7280" }}>센터 목록을 불러오는 중...</div>
            ) : (
              <select
                name="centerId"
                value={selectedCenterId}
                onChange={(e) => setSelectedCenterId(e.target.value)}
                required
                disabled={loading || centers.length === 0}
                style={inputStyle}
              >
                <option value="">센터를 선택하세요</option>
                {centers.map((center) => (
                  <option key={center.id} value={center.id}>
                    {center.name} ({center.state} {center.city} {center.district})
                  </option>
                ))}
              </select>
            )}
            {centers.length === 0 && !centersLoading && (
              <p style={{ margin: "4px 0 0", fontSize: "12px", color: "#dc2626" }}>
                등록된 센터가 없습니다. 먼저 센터를 등록해주세요.
              </p>
            )}
          </label>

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

          <button type="submit" disabled={loading || centers.length === 0} style={buttonStyle}>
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
