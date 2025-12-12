"use client";

import { useEffect, useRef } from "react";
import { createPortal } from "react-dom";
import { BowlingCenterVo } from "../apis/centers";

interface CenterDetailModalProps {
  isOpen: boolean;
  center: BowlingCenterVo | null;
  onClose: () => void;
}

export function CenterDetailModal({ isOpen, center, onClose }: CenterDetailModalProps) {
  const modalRef = useRef<HTMLDivElement>(null);

  // ESC 키로 모달 닫기
  useEffect(() => {
    const handleEscape = (e: KeyboardEvent) => {
      if (e.key === "Escape" && isOpen) {
        onClose();
      }
    };
    if (isOpen) {
      window.addEventListener("keydown", handleEscape);
    }
    return () => {
      window.removeEventListener("keydown", handleEscape);
    };
  }, [isOpen, onClose]);

  if (!isOpen || !center) return null;

  return createPortal(
    <div
      style={{
        position: "fixed",
        top: 0,
        left: 0,
        right: 0,
        bottom: 0,
        backgroundColor: "rgba(0, 0, 0, 0.5)",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        zIndex: 10002,
        padding: "20px",
      }}
      onClick={(e) => {
        if (e.target === e.currentTarget) {
          onClose();
        }
      }}
    >
      <div
        ref={modalRef}
        style={{
          backgroundColor: "#fff",
          borderRadius: "16px",
          width: "100%",
          maxWidth: "800px",
          maxHeight: "90vh",
          display: "flex",
          flexDirection: "column",
          boxShadow: "0 20px 60px rgba(0, 0, 0, 0.3)",
          overflow: "hidden",
        }}
        onClick={(e) => e.stopPropagation()}
      >
        {/* 헤더 */}
        <div
          style={{
            padding: "24px",
            borderBottom: "1px solid #e5e7eb",
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
          }}
        >
          <h2 style={{ margin: 0, fontSize: "24px", fontWeight: 700, color: "#111827" }}>
            {center.name}
          </h2>
          <button
            onClick={onClose}
            style={{
              background: "none",
              border: "none",
              fontSize: "24px",
              cursor: "pointer",
              color: "#6b7280",
              padding: "4px 8px",
              borderRadius: "4px",
            }}
          >
            ×
          </button>
        </div>

        {/* 콘텐츠 */}
        <div style={{ flex: 1, overflow: "auto", padding: "24px" }}>
          {/* 볼링장 정보 */}
          <div>
            <h3 style={{ margin: "0 0 12px", fontSize: "18px", fontWeight: 600, color: "#111827" }}>
              볼링장 정보
            </h3>
            <div style={{ display: "grid", gap: "8px" }}>
              {center.state && (
                <div>
                  <strong style={{ color: "#6b7280" }}>주소: </strong>
                  <span style={{ color: "#111827" }}>
                    {[center.state, center.city, center.district, center.detailAddress]
                      .filter(Boolean)
                      .join(" ")}
                  </span>
                </div>
              )}
              {center.telNumber && (
                <div>
                  <strong style={{ color: "#6b7280" }}>전화번호: </strong>
                  <span style={{ color: "#111827" }}>{center.telNumber}</span>
                </div>
              )}
              {center.laneCount !== undefined && (
                <div>
                  <strong style={{ color: "#6b7280" }}>레인 수: </strong>
                  <span style={{ color: "#111827" }}>{center.laneCount}개</span>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>,
    document.body
  );
}
