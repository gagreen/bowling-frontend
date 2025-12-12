"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { gameApi, GameStartDto } from "@/apis/games";
import { centerApi, BowlingCenterVo } from "@/apis/centers";
import { BowlingCenterSearchModal } from "@/components/BowlingCenterSearchModal";
import { useAuth } from "@/contexts/AuthContext";
import styles from "./page.module.css";

export default function GameRegisterPage() {
  const router = useRouter();
  const { isAuthenticated } = useAuth();
  const [selectedCenter, setSelectedCenter] = useState<BowlingCenterVo | null>(null);
  const [isSearchModalOpen, setIsSearchModalOpen] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSelectCenter = (center: BowlingCenterVo) => {
    setSelectedCenter(center);
    setIsSearchModalOpen(false);
  };

  const handleStartGame = async () => {
    if (!selectedCenter) {
      setError("볼링장을 선택해주세요.");
      return;
    }

    setIsLoading(true);
    setError(null);

    try {
      const gameStartDto: GameStartDto = {
        centerId: selectedCenter.id,
      };

      const response = await gameApi.startGame(gameStartDto);
      const gameId = response.data.id;

      // 게임 상세 페이지로 이동
      router.push(`/games/${gameId}`);
    } catch (err: any) {
      console.error("게임 시작 실패:", err);
      setError(err.message || "게임 시작에 실패했습니다.");
    } finally {
      setIsLoading(false);
    }
  };

  // 로그인 확인
  if (!isAuthenticated) {
    return (
      <div className={styles.container}>
        <div className={styles.errorBox}>
          <h2>로그인이 필요합니다</h2>
          <p>게임을 등록하려면 먼저 로그인해주세요.</p>
          <a href="/sign-in" className={styles.linkButton}>
            로그인하기
          </a>
        </div>
      </div>
    );
  }

  return (
    <div className={styles.container}>
      <div className={styles.header}>
        <h1>게임 등록</h1>
        <p>볼링장을 선택하고 게임을 시작하세요.</p>
      </div>

      <div className={styles.content}>
        <div className={styles.section}>
          <h2>볼링장 선택</h2>
          {selectedCenter ? (
            <div className={styles.selectedCenter}>
              <div className={styles.centerInfo}>
                <h3>{selectedCenter.name}</h3>
                <p>
                  {selectedCenter.state} {selectedCenter.city} {selectedCenter.district}
                </p>
                <p className={styles.address}>{selectedCenter.detailAddress}</p>
                {selectedCenter.telNumber && (
                  <p className={styles.tel}>전화번호: {selectedCenter.telNumber}</p>
                )}
              </div>
              <button
                onClick={() => setSelectedCenter(null)}
                className={styles.changeButton}
              >
                변경
              </button>
            </div>
          ) : (
            <button
              onClick={() => setIsSearchModalOpen(true)}
              className={styles.selectButton}
            >
              볼링장 선택하기
            </button>
          )}
        </div>

        {error && <div className={styles.error}>{error}</div>}

        <div className={styles.actions}>
          <button
            onClick={handleStartGame}
            disabled={!selectedCenter || isLoading}
            className={styles.startButton}
          >
            {isLoading ? "게임 시작 중..." : "게임 시작"}
          </button>
          <button
            onClick={() => router.push("/games")}
            className={styles.cancelButton}
          >
            취소
          </button>
        </div>
      </div>

      {/* 볼링장 검색 모달 */}
      <BowlingCenterSearchModal
        isOpen={isSearchModalOpen}
        onClose={() => setIsSearchModalOpen(false)}
        onSelect={handleSelectCenter}
        initialTab="search"
      />
    </div>
  );
}
