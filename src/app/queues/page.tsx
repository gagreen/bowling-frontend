"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { centerApi, BowlingCenterVo, WaitingRegisterDto } from "@/apis/centers";
import { BowlingCenterSearchModal } from "@/components/BowlingCenterSearchModal";
import { useAuth } from "@/contexts/AuthContext";
import styles from "./page.module.css";

export default function QueueRegisterPage() {
  const router = useRouter();
  const { isAuthenticated } = useAuth();
  const [selectedCenter, setSelectedCenter] = useState<BowlingCenterVo | null>(null);
  const [isSearchModalOpen, setIsSearchModalOpen] = useState(false);
  const [peopleCount, setPeopleCount] = useState<number>(1);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [queueStatus, setQueueStatus] = useState<{
    waitingTeam: number;
    didRegister: boolean;
    shouldWait: boolean;
  } | null>(null);

  const handleSelectCenter = async (center: BowlingCenterVo) => {
    // center.id 확인
    if (!center) {
      console.error("볼링장 정보가 올바르지 않습니다:", center);
      setError("볼링장 정보를 불러오는데 실패했습니다. 다시 선택해주세요.");
      return;
    }

    setSelectedCenter(center);
    setIsSearchModalOpen(false);
    setError(null);
    setQueueStatus(null);

    // 볼링장 선택 시 대기 상태 조회
    try {
      console.log("볼링장 대기 상태 조회 - centerId:", center.id);
      const response = await centerApi.getCenterQueueStatus(center.id);
      const status = response.data.data || response.data;
      setQueueStatus(status);
    } catch (err: any) {
      console.error("대기 상태 조회 실패:", err);
      // 에러가 나도 계속 진행 가능 (대기 상태 조회 실패는 치명적이지 않음)
    }
  };

  const handleRegister = async () => {
    if (!selectedCenter) {
      setError("볼링장을 선택해주세요.");
      return;
    }

    if (!selectedCenter.id) {
      setError("볼링장 정보가 올바르지 않습니다. 다시 선택해주세요.");
      return;
    }

    if (peopleCount < 1 || peopleCount > 20) {
      setError("인원 수는 1명 이상 20명 이하여야 합니다.");
      return;
    }

    setIsLoading(true);
    setError(null);

    try {
      const registerDto: WaitingRegisterDto = {
        peopleCount: peopleCount,
      };

      console.log("대기 등록 - centerId:", selectedCenter.id, "peopleCount:", peopleCount);
      await centerApi.registerQueue(selectedCenter.id, registerDto);

      // 등록 성공 시 내 대기 상태 페이지로 이동
      router.push("/queues/my");
    } catch (err: any) {
      console.error("대기 등록 실패:", err);
      setError(err.message || "대기 등록에 실패했습니다.");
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
          <p>대기열에 등록하려면 먼저 로그인해주세요.</p>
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
        <h1>대기열 등록</h1>
        <p>볼링장을 선택하고 대기열에 등록하세요.</p>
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
                {queueStatus && (
                  <div className={styles.queueStatus}>
                    <p className={styles.statusText}>
                      {queueStatus.shouldWait
                        ? `대기 중인 팀: ${queueStatus.waitingTeam}팀`
                        : "바로 입장 가능"}
                    </p>
                    {queueStatus.didRegister && (
                      <p className={styles.warningText}>이미 대기열에 등록되어 있습니다.</p>
                    )}
                  </div>
                )}
              </div>
              <button
                onClick={() => {
                  setSelectedCenter(null);
                  setQueueStatus(null);
                }}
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

        {selectedCenter && (
          <div className={styles.section}>
            <h2>인원 수</h2>
            <div className={styles.peopleCountContainer}>
              <button
                onClick={() => setPeopleCount(Math.max(1, peopleCount - 1))}
                className={styles.countButton}
                disabled={peopleCount <= 1}
              >
                -
              </button>
              <input
                type="number"
                min="1"
                max="20"
                value={peopleCount}
                onChange={(e) => {
                  const value = parseInt(e.target.value) || 1;
                  setPeopleCount(Math.max(1, Math.min(20, value)));
                }}
                className={styles.countInput}
              />
              <button
                onClick={() => setPeopleCount(Math.min(20, peopleCount + 1))}
                className={styles.countButton}
                disabled={peopleCount >= 20}
              >
                +
              </button>
            </div>
            <p className={styles.countHint}>인원 수: {peopleCount}명</p>
          </div>
        )}

        {error && <div className={styles.error}>{error}</div>}

        <div className={styles.actions}>
          <button
            onClick={handleRegister}
            disabled={!selectedCenter || isLoading || (queueStatus?.didRegister ?? false)}
            className={styles.registerButton}
          >
            {isLoading ? "등록 중..." : "대기 등록"}
          </button>
          <button
            onClick={() => router.push("/queues/my")}
            className={styles.myQueueButton}
          >
            내 대기 확인
          </button>
          <button
            onClick={() => router.push("/")}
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
