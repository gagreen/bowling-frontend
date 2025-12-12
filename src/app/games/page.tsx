"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { gameApi, GameVo, GameSearchDto } from "@/apis/games";
import { useAuth } from "@/contexts/AuthContext";
import styles from "./page.module.css";

export default function GamesPage() {
  const router = useRouter();
  const { isAuthenticated } = useAuth();
  const [games, setGames] = useState<GameVo[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [startDate, setStartDate] = useState<string>("");
  const [endDate, setEndDate] = useState<string>("");

  const fetchGames = async () => {
    setLoading(true);
    setError(null);

    try {
      const searchDto: GameSearchDto = {};
      if (startDate) searchDto.startDate = startDate;
      if (endDate) searchDto.endDate = endDate;

      const response = await gameApi.getGames(searchDto);
      // 응답 데이터가 배열인지 확인
      const gamesData = response.data;
      if (Array.isArray(gamesData)) {
        setGames(gamesData);
      } else if (gamesData && typeof gamesData === 'object') {
        // 객체인 경우 data 필드나 content 필드 확인
        if (Array.isArray(gamesData.data)) {
          setGames(gamesData.data);
        } else if (Array.isArray(gamesData.content)) {
          setGames(gamesData.content);
        } else {
          setGames([]);
        }
      } else {
        setGames([]);
      }
    } catch (err: any) {
      console.error("게임 기록 조회 실패:", err);
      setError(err.message || "게임 기록을 불러오는데 실패했습니다.");
      setGames([]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (isAuthenticated) {
      fetchGames();
    }
  }, [isAuthenticated]);

  const handleSearch = () => {
    fetchGames();
  };

  const handleReset = () => {
    setStartDate("");
    setEndDate("");
    fetchGames();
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

  // 로그인 확인
  if (!isAuthenticated) {
    return (
      <div className={styles.container}>
        <div className={styles.errorBox}>
          <h2>로그인이 필요합니다</h2>
          <p>게임 기록을 조회하려면 먼저 로그인해주세요.</p>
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
        <h1>게임 기록</h1>
        <p>볼링 게임 기록을 조회하고 관리하세요.</p>
      </div>

      <div className={styles.content}>
        <div className={styles.searchSection}>
          <h2>검색 조건</h2>
          <div className={styles.searchForm}>
            <div className={styles.formGroup}>
              <label htmlFor="startDate">시작 날짜</label>
              <input
                id="startDate"
                type="date"
                value={startDate}
                onChange={(e) => setStartDate(e.target.value)}
                className={styles.input}
              />
            </div>
            <div className={styles.formGroup}>
              <label htmlFor="endDate">종료 날짜</label>
              <input
                id="endDate"
                type="date"
                value={endDate}
                onChange={(e) => setEndDate(e.target.value)}
                className={styles.input}
              />
            </div>
            <div className={styles.buttonGroup}>
              <button onClick={handleSearch} className={styles.searchButton}>
                검색
              </button>
              <button onClick={handleReset} className={styles.resetButton}>
                초기화
              </button>
            </div>
          </div>
        </div>

        <div className={styles.actions}>
          <button
            onClick={() => router.push("/games/register")}
            className={styles.registerButton}
          >
            새 게임 등록
          </button>
        </div>

        {error && <div className={styles.error}>{error}</div>}

        {loading ? (
          <div className={styles.loading}>로딩 중...</div>
        ) : games.length === 0 ? (
          <div className={styles.empty}>
            <p>게임 기록이 없습니다.</p>
            <button
              onClick={() => router.push("/games/register")}
              className={styles.emptyButton}
            >
              첫 게임 등록하기
            </button>
          </div>
        ) : (
          <div className={styles.gamesList}>
            {games.map((game) => (
              <div
                key={game.id}
                className={styles.gameCard}
                onClick={() => router.push(`/games/${game.id}`)}
              >
                <div className={styles.gameHeader}>
                  <h3>{game.center.name}</h3>
                  <span className={styles.gameDate}>
                    {formatDate(game.createdAt)}
                  </span>
                </div>
                <div className={styles.gameInfo}>
                  <div className={styles.infoRow}>
                    <span className={styles.label}>위치:</span>
                    <span className={styles.value}>
                      {game.center.state} {game.center.city} {game.center.district}
                    </span>
                  </div>
                  {game.totalScore !== undefined && game.totalScore > 0 ? (
                    <>
                      <div className={styles.infoRow}>
                        <span className={styles.label}>총점:</span>
                        <span className={styles.score}>{game.totalScore}점</span>
                      </div>
                      {game.strikeCount !== undefined && (
                        <div className={styles.stats}>
                          <span>스트라이크: {game.strikeCount}</span>
                          <span>스페어: {game.spareCount || 0}</span>
                          <span>거터: {game.gutterCount || 0}</span>
                        </div>
                      )}
                    </>
                  ) : (
                    <div className={styles.infoRow}>
                      <span className={styles.label}>상태:</span>
                      <span className={styles.status}>진행중</span>
                    </div>
                  )}
                </div>
                <div className={styles.viewDetail}>상세 보기 →</div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
