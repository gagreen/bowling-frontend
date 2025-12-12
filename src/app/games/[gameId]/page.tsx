"use client";

import { useState, useEffect } from "react";
import { useRouter, useParams } from "next/navigation";
import { gameApi, GameDetailDto, RollAddDto } from "@/apis/games";
import { useAuth } from "@/contexts/AuthContext";
import styles from "./page.module.css";

export default function GameDetailPage() {
  const router = useRouter();
  const params = useParams();
  const { isAuthenticated } = useAuth();
  const gameId = Number(params.gameId);
  const [game, setGame] = useState<GameDetailDto | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [isFinishing, setIsFinishing] = useState(false);
  const [currentFrame, setCurrentFrame] = useState<number>(1);
  const [currentRoll, setCurrentRoll] = useState<number>(1);

  const fetchGameDetail = async () => {
    setLoading(true);
    setError(null);

    try {
      const response = await gameApi.getGameDetail(gameId);
      console.log("게임 상세 API 응답:", response);
      
      // 응답 데이터 추출 (다양한 응답 구조 대응)
      let gameData: GameDetailDto | null = null;
      const responseData = response.data as any;
      if (responseData) {
        // 직접 GameDetailDto인 경우
        if (responseData.id !== undefined && responseData.frames !== undefined) {
          gameData = responseData as GameDetailDto;
        }
        // 래핑된 응답인 경우 (data.data)
        else if (responseData.data && responseData.data.id !== undefined) {
          gameData = responseData.data as GameDetailDto;
        }
      }
      
      if (!gameData) {
        console.error("게임 데이터 파싱 실패:", response.data);
        setError("게임 정보를 불러오는데 실패했습니다.");
        setLoading(false);
        return;
      }
      
      console.log("파싱된 게임 데이터:", gameData);
      setGame(gameData);
      
      // 현재 프레임과 롤 계산
      if (gameData.frames && gameData.frames.length > 0) {
        const lastFrame = gameData.frames[gameData.frames.length - 1];
        if (lastFrame.rolls && lastFrame.rolls.length > 0) {
          const lastRoll = lastFrame.rolls[lastFrame.rolls.length - 1];
          const isLastFrame = lastFrame.frameNumber === 10;
          
          if (isLastFrame) {
            // 10프레임의 경우
            const firstRoll = lastFrame.rolls[0];
            const secondRoll = lastFrame.rolls[1];
            const isStrike = firstRoll.pins === 10;
            const isSpare = firstRoll && secondRoll && firstRoll.pins + secondRoll.pins === 10 && firstRoll.pins < 10;
            
            if (lastFrame.rolls.length === 1) {
              // 첫 번째 롤만 던진 경우
              if (isStrike) {
                // 스트라이크면 2번째 롤 가능
                setCurrentFrame(10);
                setCurrentRoll(2);
              } else {
                // 스트라이크가 아니면 2번째 롤 가능
                setCurrentFrame(10);
                setCurrentRoll(2);
              }
            } else if (lastFrame.rolls.length === 2) {
              // 두 번째 롤까지 던진 경우
              if (isStrike || isSpare) {
                // 스트라이크나 스페어면 3번째 롤 가능
                setCurrentFrame(10);
                setCurrentRoll(3);
              } else {
                // 스트라이크도 스페어도 아니면 게임 종료
                setCurrentFrame(11); // 게임 종료 표시
                setCurrentRoll(0);
              }
            } else if (lastFrame.rolls.length >= 3) {
              // 3번째 롤까지 던진 경우 - 게임 종료
              setCurrentFrame(11); // 게임 종료 표시
              setCurrentRoll(0);
            }
          } else {
            // 10프레임이 아닌 경우
            setCurrentFrame(lastFrame.frameNumber);
            setCurrentRoll(lastRoll.rollNumber + 1);
            
            // 첫 번째 롤에서 스트라이크인 경우
            if (lastRoll.pins === 10 && lastRoll.rollNumber === 1) {
              setCurrentFrame(lastFrame.frameNumber + 1);
              setCurrentRoll(1);
            }
            // 두 번째 롤까지 완료된 경우
            else if (lastFrame.rolls.length >= 2) {
              setCurrentFrame(lastFrame.frameNumber + 1);
              setCurrentRoll(1);
            }
          }
        } else {
          // 프레임이 있지만 롤이 없는 경우
          setCurrentFrame(lastFrame.frameNumber);
          setCurrentRoll(1);
        }
      } else {
        // 프레임이 없는 경우 (새 게임)
        setCurrentFrame(1);
        setCurrentRoll(1);
      }
    } catch (err: any) {
      console.error("게임 상세 조회 실패:", err);
      setError(err.message || "게임 정보를 불러오는데 실패했습니다.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (gameId && isAuthenticated) {
      fetchGameDetail();
    }
  }, [gameId, isAuthenticated]);

  const handleAddRoll = async (pins: number) => {
    setLoading(true);
    setError(null);

    try {
      const rollAddDto: RollAddDto = {
        frameNumber: currentFrame,
        rollNumber: currentRoll,
        pins: pins,
      };

      await gameApi.addRoll(gameId, rollAddDto);
      
      // 다음 롤 계산
      if (currentFrame === 10) {
        // 10프레임의 경우
        // 게임 정보를 새로고침해서 정확한 상태 확인
        await fetchGameDetail();
      } else {
        // 10프레임이 아닌 경우
        if (pins === 10 && currentRoll === 1) {
          // 스트라이크인 경우 다음 프레임으로
          setCurrentFrame(currentFrame + 1);
          setCurrentRoll(1);
        } else if (currentRoll === 1) {
          // 첫 번째 롤
          setCurrentRoll(2);
        } else {
          // 두 번째 롤 완료, 다음 프레임으로
          setCurrentFrame(currentFrame + 1);
          setCurrentRoll(1);
        }
      }

      // 게임 정보 새로고침
      await fetchGameDetail();
    } catch (err: any) {
      console.error("롤 추가 실패:", err);
      setError(err.message || "점수 기록에 실패했습니다.");
    } finally {
      setLoading(false);
    }
  };

  const handleFinishGame = async () => {
    if (!confirm("게임을 종료하시겠습니까?")) {
      return;
    }

    setIsFinishing(true);
    setError(null);

    try {
      await gameApi.finishGame(gameId);
      await fetchGameDetail();
      alert("게임이 종료되었습니다.");
    } catch (err: any) {
      console.error("게임 종료 실패:", err);
      setError(err.message || "게임 종료에 실패했습니다.");
    } finally {
      setIsFinishing(false);
    }
  };

  const formatDate = (dateString: string) => {
    const date = new Date(dateString);
    return date.toLocaleDateString("ko-KR", {
      year: "numeric",
      month: "long",
      day: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    });
  };

  const calculateFrameScore = (frameNumber: number): number | null => {
    if (!game || !game.frames) return null;
    
    const frame = game.frames.find((f) => f.frameNumber === frameNumber);
    if (!frame || !frame.rolls || frame.rolls.length === 0) return null;

    // 간단한 계산 (실제로는 스트라이크/스페어 보너스 계산 필요)
    return frame.rolls.reduce((sum, roll) => sum + roll.pins, 0);
  };

  const isGameFinished = game && game.totalScore !== undefined && game.totalScore > 0;

  // 현재 프레임의 첫 번째 롤 점수 가져오기
  const getCurrentFrameFirstRollPins = (): number | null => {
    if (!game || !game.frames) return null;
    const currentFrameData = game.frames.find((f) => f.frameNumber === currentFrame);
    if (!currentFrameData || !currentFrameData.rolls || currentFrameData.rolls.length === 0) {
      return null;
    }
    const firstRoll = currentFrameData.rolls.find((r) => r.rollNumber === 1);
    return firstRoll ? firstRoll.pins : null;
  };

  // 선택 가능한 최대 핀 수 계산
  const getMaxAvailablePins = (): number => {
    if (currentRoll === 1) {
      // 첫 번째 롤은 항상 0-10 가능
      return 10;
    }
    
    // 두 번째 롤인 경우
    const firstRollPins = getCurrentFrameFirstRollPins();
    if (firstRollPins === null) {
      return 10; // 첫 번째 롤이 없으면 10까지 가능
    }
    
    if (firstRollPins === 10) {
      // 첫 번째 롤이 스트라이크인 경우 (10프레임에서만 가능)
      return 10;
    }
    
    // 첫 번째 롤이 스트라이크가 아닌 경우, 남은 핀 수만큼만 가능
    return 10 - firstRollPins;
  };

  // 세 번째 롤인 경우 (10프레임만)
  const getMaxAvailablePinsForThirdRoll = (): number => {
    if (currentFrame !== 10 || currentRoll !== 3) {
      return 10;
    }
    
    if (!game || !game.frames) return 10;
    const frame10 = game.frames.find((f) => f.frameNumber === 10);
    if (!frame10 || !frame10.rolls) return 10;
    
    const firstRoll = frame10.rolls.find((r) => r.rollNumber === 1);
    const secondRoll = frame10.rolls.find((r) => r.rollNumber === 2);
    
    if (!firstRoll || !secondRoll) return 10;
    
    // 첫 번째 롤이 스트라이크인 경우
    if (firstRoll.pins === 10) {
      // 두 번째 롤도 스트라이크면 10까지 가능
      if (secondRoll.pins === 10) {
        return 10;
      }
      // 두 번째 롤이 스트라이크가 아니면 남은 핀 수만큼
      return 10 - secondRoll.pins;
    }
    
    // 첫 번째 + 두 번째가 스페어인 경우
    if (firstRoll.pins + secondRoll.pins === 10) {
      return 10;
    }
    
    return 10;
  };

  // 로그인 확인
  if (!isAuthenticated) {
    return (
      <div className={styles.container}>
        <div className={styles.errorBox}>
          <h2>로그인이 필요합니다</h2>
          <p>게임 상세 정보를 조회하려면 먼저 로그인해주세요.</p>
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
        <button onClick={() => router.push("/games")} className={styles.backButton}>
          ← 목록으로
        </button>
        <h1>게임 상세</h1>
      </div>

      {loading && !game ? (
        <div className={styles.loading}>로딩 중...</div>
      ) : error && !game ? (
        <div className={styles.error}>
          {error}
          <button 
            onClick={fetchGameDetail} 
            style={{ marginTop: '10px', padding: '8px 16px', cursor: 'pointer' }}
          >
            다시 시도
          </button>
        </div>
      ) : game ? (
        <div className={styles.content}>
          <div className={styles.gameInfo}>
            <h2>게임 정보</h2>
            <div className={styles.infoGrid}>
              <div className={styles.infoItem}>
                <span className={styles.label}>게임 ID:</span>
                <span className={styles.value}>{game.id}</span>
              </div>
              <div className={styles.infoItem}>
                <span className={styles.label}>시작 시간:</span>
                <span className={styles.value}>{formatDate(game.createdAt)}</span>
              </div>
              {game.totalScore > 0 && (
                <>
                  <div className={styles.infoItem}>
                    <span className={styles.label}>총점:</span>
                    <span className={styles.score}>{game.totalScore}점</span>
                  </div>
                  <div className={styles.stats}>
                    <span>스트라이크: {game.strikeCount}</span>
                    <span>스페어: {game.spareCount}</span>
                    <span>거터: {game.gutterCount}</span>
                  </div>
                </>
              )}
            </div>
          </div>

          <div className={styles.framesSection}>
            <h2>프레임별 점수</h2>
            <div className={styles.framesGrid}>
              {Array.from({ length: 10 }, (_, i) => i + 1).map((frameNum) => {
                const frame = game.frames?.find((f) => f.frameNumber === frameNum);
                const frameScore = calculateFrameScore(frameNum);
                const isCurrentFrame = frameNum === currentFrame && !isGameFinished;

                return (
                  <div
                    key={frameNum}
                    className={`${styles.frameCard} ${isCurrentFrame ? styles.currentFrame : ""}`}
                  >
                    <div className={styles.frameNumber}>프레임 {frameNum}</div>
                    <div className={styles.rolls}>
                      {frame && frame.rolls ? (
                        frame.rolls.map((roll, idx) => {
                          // 스트라이크 체크 (첫 번째 롤에서 10핀)
                          const isStrike = roll.rollNumber === 1 && roll.pins === 10;
                          
                          // 스페어 체크 (두 번째 롤에서 첫 번째와 합쳐서 10핀)
                          const isSpare = roll.rollNumber === 2 && 
                            frame.rolls.length >= 2 && 
                            frame.rolls[0].pins + roll.pins === 10 &&
                            frame.rolls[0].pins < 10;
                          
                          return (
                            <span
                              key={roll.id}
                              className={`${styles.roll} ${
                                isStrike
                                  ? styles.strike
                                  : isSpare
                                  ? styles.spare
                                  : ""
                              }`}
                            >
                              {isStrike
                                ? "X"
                                : isSpare
                                ? "/"
                                : roll.pins === 0
                                ? "-"
                                : roll.pins}
                            </span>
                          );
                        })
                      ) : (
                        <span className={styles.emptyRoll}>-</span>
                      )}
                    </div>
                    {frameScore !== null && (
                      <div className={styles.frameScore}>{frameScore}</div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>

          {!isGameFinished && currentFrame <= 10 && currentRoll > 0 && (
            <div className={styles.scoreInputSection}>
              <h2>점수 입력</h2>
              <div className={styles.inputGroup}>
                <label>
                  프레임 {currentFrame} - 롤 {currentRoll}
                  {currentFrame === 10 && (
                    <span style={{ fontSize: '0.9rem', color: '#666', marginLeft: '8px' }}>
                      (10프레임은 스트라이크/스페어 시 3번까지 가능)
                    </span>
                  )}
                </label>
                <div className={styles.pinsButtonGrid}>
                  {Array.from({ length: 11 }, (_, i) => i).map((pins) => {
                    const maxPins = currentRoll === 3 
                      ? getMaxAvailablePinsForThirdRoll()
                      : getMaxAvailablePins();
                    const isDisabled = pins > maxPins || loading;
                    
                    return (
                      <button
                        key={pins}
                        onClick={() => handleAddRoll(pins)}
                        disabled={isDisabled}
                        className={`${styles.pinButton} ${isDisabled ? styles.pinButtonDisabled : ''}`}
                      >
                        {pins === 0 ? '-' : pins}
                      </button>
                    );
                  })}
                </div>
                <div className={styles.pinsInfo}>
                  {currentRoll > 1 && (
                    <span className={styles.pinsInfoText}>
                      최대 {currentRoll === 3 ? getMaxAvailablePinsForThirdRoll() : getMaxAvailablePins()}핀까지 선택 가능
                    </span>
                  )}
                </div>
              </div>
              {error && <div className={styles.error}>{error}</div>}
              <button
                onClick={handleFinishGame}
                disabled={isFinishing}
                className={styles.finishButton}
              >
                {isFinishing ? "종료 중..." : "게임 종료"}
              </button>
            </div>
          )}
        </div>
      ) : (
        <div className={styles.loading}>
          게임 정보를 불러올 수 없습니다.
          <button 
            onClick={fetchGameDetail} 
            style={{ marginTop: '10px', padding: '8px 16px', cursor: 'pointer' }}
          >
            다시 시도
          </button>
        </div>
      )}
      
      {/* 디버깅 정보 (개발 환경에서만) */}
      {process.env.NODE_ENV === 'development' && game && (
        <div style={{ marginTop: '20px', padding: '10px', background: '#f0f0f0', fontSize: '12px' }}>
          <strong>디버깅 정보:</strong>
          <pre>{JSON.stringify(game, null, 2)}</pre>
        </div>
      )}
    </div>
  );
}
