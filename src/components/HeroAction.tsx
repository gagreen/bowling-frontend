// Hero action with role select and single CTA
"use client";

import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { useAuth } from "../contexts/AuthContext";

type Role = "user" | "staff";

const rolePath: Record<Role, string> = {
  user: "/sign-in",
  staff: "/staff/sign-in",
};

const roleOptions: { value: Role; label: string }[] = [
  { value: "user", label: "사용자" },
  { value: "staff", label: "직원" },
];

export function HeroAction() {
  const router = useRouter();
  const { isAuthenticated, user, logout } = useAuth();
  const [role, setRole] = useState<Role>("user");
  const [isOpen, setIsOpen] = useState(false);
  const [isUserMenuOpen, setIsUserMenuOpen] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);
  const buttonRef = useRef<HTMLButtonElement>(null);
  const userMenuRef = useRef<HTMLDivElement>(null);
  const [dropdownPosition, setDropdownPosition] = useState({ top: 0, left: 0 });
  const [userMenuPosition, setUserMenuPosition] = useState({ top: 0, left: 0 });

  useEffect(() => {
    const updateDropdownPosition = () => {
      if (buttonRef.current) {
        const rect = buttonRef.current.getBoundingClientRect();
        setDropdownPosition({
          top: rect.bottom + window.scrollY + 4,
          left: rect.left + window.scrollX,
        });
      }
    };

    const updateUserMenuPosition = () => {
      if (userMenuRef.current) {
        const rect = userMenuRef.current.getBoundingClientRect();
        setUserMenuPosition({
          top: rect.bottom + window.scrollY + 4,
          left: rect.left + window.scrollX,
        });
      }
    };

    const handleClickOutside = (event: MouseEvent) => {
      if (
        dropdownRef.current &&
        !dropdownRef.current.contains(event.target as Node) &&
        buttonRef.current &&
        !buttonRef.current.contains(event.target as Node)
      ) {
        setIsOpen(false);
      }

      if (
        userMenuRef.current &&
        !userMenuRef.current.contains(event.target as Node) &&
        userMenuRef.current.previousElementSibling &&
        !userMenuRef.current.previousElementSibling.contains(event.target as Node)
      ) {
        setIsUserMenuOpen(false);
      }
    };

    if (isOpen) {
      updateDropdownPosition();
      document.addEventListener("mousedown", handleClickOutside);
      window.addEventListener("scroll", updateDropdownPosition);
      window.addEventListener("resize", updateDropdownPosition);
    }

    if (isUserMenuOpen) {
      updateUserMenuPosition();
      document.addEventListener("mousedown", handleClickOutside);
      window.addEventListener("scroll", updateUserMenuPosition);
      window.addEventListener("resize", updateUserMenuPosition);
    }

    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
      window.removeEventListener("scroll", updateDropdownPosition);
      window.removeEventListener("resize", updateDropdownPosition);
      window.removeEventListener("scroll", updateUserMenuPosition);
      window.removeEventListener("resize", updateUserMenuPosition);
    };
  }, [isOpen, isUserMenuOpen]);

  const handleSubmit = async () => {
    await router.push(rolePath[role]);
  };

  const handleRoleSelect = (selectedRole: Role) => {
    setRole(selectedRole);
    setIsOpen(false);
  };

  const handleLogout = () => {
    logout();
    setIsUserMenuOpen(false);
    router.push("/");
  };

  // 로그인 상태일 때 계정 정보 표시
  if (isAuthenticated && user) {
    return (
      <>
        <div
          style={{
            display: "flex",
            gap: "12px",
            alignItems: "center",
            position: "relative",
            zIndex: 10,
          }}
        >
          <div
            style={{
              display: "flex",
              flexDirection: "column",
              alignItems: "flex-end",
              gap: "4px",
            }}
          >
            <div
              style={{
                fontSize: "16px",
                fontWeight: 600,
                color: "#e8edf6",
              }}
            >
              {user.nickname}님
            </div>
            <div
              style={{
                fontSize: "14px",
                color: "rgba(232, 237, 246, 0.7)",
              }}
            >
              {user.account}
            </div>
          </div>
          <div style={{ position: "relative", display: "inline-block" }}>
            <button
              ref={userMenuRef as any}
              type="button"
              onClick={() => setIsUserMenuOpen(!isUserMenuOpen)}
              style={{
                padding: "10px 16px",
                borderRadius: "10px",
                border: "1px solid rgba(255,255,255,0.18)",
                background: "rgba(255,255,255,0.08)",
                color: "#e8edf6",
                fontWeight: 600,
                cursor: "pointer",
                outline: "none",
                display: "flex",
                alignItems: "center",
                gap: "8px",
              }}
            >
              <svg
                width="20"
                height="20"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
              >
                <path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"></path>
                <circle cx="12" cy="7" r="4"></circle>
              </svg>
              <div
                style={{
                  width: 0,
                  height: 0,
                  borderLeft: "4px solid transparent",
                  borderRight: "4px solid transparent",
                  borderTop: "6px solid #e8edf6",
                }}
              />
            </button>
          </div>
        </div>
        {isUserMenuOpen &&
          typeof window !== "undefined" &&
          createPortal(
            <div
              ref={userMenuRef}
              style={{
                position: "fixed",
                top: `${userMenuPosition.top}px`,
                left: `${userMenuPosition.left}px`,
                borderRadius: "10px",
                border: "1px solid rgba(255,255,255,0.18)",
                background: "rgba(255,255,255,0.08)",
                backdropFilter: "blur(10px)",
                overflow: "hidden",
                zIndex: 9999,
                minWidth: "180px",
              }}
            >
              <div
                style={{
                  padding: "12px 16px",
                  borderBottom: "1px solid rgba(255,255,255,0.1)",
                }}
              >
                <div
                  style={{
                    fontSize: "14px",
                    fontWeight: 600,
                    color: "#e8edf6",
                    marginBottom: "4px",
                  }}
                >
                  {user.name}
                </div>
                <div
                  style={{
                    fontSize: "12px",
                    color: "rgba(232, 237, 246, 0.7)",
                  }}
                >
                  {user.account}
                </div>
                {user.phoneNumber && (
                  <div
                    style={{
                      fontSize: "12px",
                      color: "rgba(232, 237, 246, 0.7)",
                      marginTop: "4px",
                    }}
                  >
                    {user.phoneNumber}
                  </div>
                )}
              </div>
              <button
                type="button"
                onClick={handleLogout}
                style={{
                  width: "100%",
                  padding: "10px 16px",
                  border: "none",
                  background: "transparent",
                  color: "#e8edf6",
                  fontWeight: 600,
                  cursor: "pointer",
                  textAlign: "left",
                  fontSize: "14px",
                }}
                onMouseEnter={(e) => {
                  e.currentTarget.style.background = "rgba(255,255,255,0.1)";
                }}
                onMouseLeave={(e) => {
                  e.currentTarget.style.background = "transparent";
                }}
              >
                로그아웃
              </button>
            </div>,
            document.body
          )}
      </>
    );
  }

  // 로그인 안 된 상태일 때 기존 로그인/회원가입 버튼 표시
  return (
    <>
      <div
        style={{
          display: "flex",
          gap: "8px",
          flexWrap: "wrap",
          alignItems: "center",
          position: "relative",
          zIndex: 10,
        }}
      >
        <div style={{ position: "relative", display: "inline-block" }}>
          <button
            ref={buttonRef}
            type="button"
            onClick={() => setIsOpen(!isOpen)}
            style={{
              padding: "10px 28px 10px 12px",
              borderRadius: "10px",
              border: "1px solid rgba(255,255,255,0.18)",
              background: "rgba(255,255,255,0.08)",
              color: "#e8edf6",
              fontWeight: 600,
              width: "100px",
              cursor: "pointer",
              outline: "none",
              display: "flex",
              alignItems: "center",
              justifyContent: "space-between",
              textAlign: "left",
            }}
          >
            <span>{roleOptions.find((opt) => opt.value === role)?.label}</span>
            <div
              style={{
                width: 0,
                height: 0,
                borderLeft: "4px solid transparent",
                borderRight: "4px solid transparent",
                borderTop: "6px solid #e8edf6",
                marginLeft: "8px",
              }}
            />
          </button>
        </div>
        <button
          type="button"
          onClick={handleSubmit}
          style={{
            padding: "12px 16px",
            borderRadius: "12px",
            border: "none",
            background: "linear-gradient(135deg, #38bdf8, #0ea5e9)",
            color: "#0b1020",
            fontWeight: 800,
            cursor: "pointer",
            boxShadow: "0 10px 30px rgba(14,165,233,0.35)",
            minWidth: "200px",
          }}
        >
          로그인 / 회원가입
        </button>
      </div>
      {isOpen &&
        typeof window !== "undefined" &&
        createPortal(
          <div
            ref={dropdownRef}
            style={{
              position: "fixed",
              top: `${dropdownPosition.top}px`,
              left: `${dropdownPosition.left}px`,
              borderRadius: "10px",
              border: "1px solid rgba(255,255,255,0.18)",
              background: "rgba(255,255,255,0.08)",
              backdropFilter: "blur(10px)",
              overflow: "hidden",
              zIndex: 9999,
              width: "100px",
            }}
          >
            {roleOptions.map((option) => (
              <button
                key={option.value}
                type="button"
                onClick={() => handleRoleSelect(option.value)}
                style={{
                  width: "100%",
                  padding: "10px 12px",
                  border: "none",
                  background: role === option.value ? "rgba(255,255,255,0.15)" : "transparent",
                  color: "#e8edf6",
                  fontWeight: 600,
                  cursor: "pointer",
                  textAlign: "left",
                  fontSize: "14px",
                }}
                onMouseEnter={(e) => {
                  if (role !== option.value) {
                    e.currentTarget.style.background = "rgba(255,255,255,0.1)";
                  }
                }}
                onMouseLeave={(e) => {
                  if (role !== option.value) {
                    e.currentTarget.style.background = "transparent";
                  }
                }}
              >
                {option.label}
              </button>
            ))}
          </div>,
          document.body
        )}
    </>
  );
}
