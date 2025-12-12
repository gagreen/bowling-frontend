"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { centerApi, WaitingListItem, BowlingCenterVo } from "@/apis/centers";
import { useAuth } from "@/contexts/AuthContext";
import styles from "./page.module.css";

export default function MyQueuePage() {
  const router = useRouter();
  const { isAuthenticated } = useAuth();
  const [queueList, setQueueList] = useState<WaitingListItem[]>([]);
  const [centerInfoMap, setCenterInfoMap] = useState<Map<number, BowlingCenterVo>>(new Map());
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [isCancelling, setIsCancelling] = useState(false);

  const fetchMyQueue = async () => {
    setLoading(true);
    setError(null);

    try {
      const response = await centerApi.getMyQueue();
      
      // API 응답 구조 확인
      console.log("=== API 응답 디버깅 ===");
      console.log("전체 response:", JSON.stringify(response, null, 2));
      console.log("response.data:", JSON.stringify(response.data, null, 2));
      console.log("response.data 타입:", typeof response.data);
      
      let queueDataList: WaitingListItem[] = [];
      const apiResponse: any = response.data;
      
      // ApiResponse 타입: { success, statusCode, timestamp, data: WaitingListItem[] }
      // getMyQueue는 ApiResponse<WaitingListItem[]>을 반환하므로
      // response.data는 ApiResponse이고, 실제 데이터는 response.data.data (배열)
      
      if (apiResponse && typeof apiResponse === 'object') {
        // ApiResponse 래퍼 구조: { success, statusCode, timestamp, data: WaitingListItem[] }
        if ('data' in apiResponse) {
          const innerData = apiResponse.data;
          
          // innerData가 배열인 경우
          if (Array.isArray(innerData)) {
            queueDataList = innerData as WaitingListItem[];
          }
          // innerData가 단일 객체인 경우 (배열이 아닌 경우)
          else if (innerData && typeof innerData === 'object') {
            if ('queueId' in innerData || 'centerId' in innerData || 'status' in innerData) {
              queueDataList = [innerData as WaitingListItem];
            }
          }
        }
        // 직접 배열인 경우 (래퍼 없이)
        else if (Array.isArray(apiResponse)) {
          queueDataList = apiResponse as WaitingListItem[];
        }
        // 직접 WaitingListItem인 경우 (래퍼 없이, 배열도 아님)
        else if ('queueId' in apiResponse || 'centerId' in apiResponse || 'status' in apiResponse) {
          queueDataList = [apiResponse as WaitingListItem];
        }
      }
      
      // WAITING 상태인 항목만 필터링
      const waitingQueues = queueDataList.filter(
        (item) => item && item.status === "WAITING"
      );
      
      console.log("전체 대기 목록:", queueDataList);
      console.log("WAITING 상태 대기 목록:", waitingQueues);
      
      // WAITING 상태 항목이 없으면 빈 배열로 설정
      setQueueList(waitingQueues);
      
      // 볼링장 정보 조회 (중복 제거)
      const uniqueCenterIds = new Set(
        waitingQueues.map((item) => item.centerId).filter((id) => id != null)
      );
      
      const centerMap = new Map<number, BowlingCenterVo>();
      for (const centerId of uniqueCenterIds) {
        try {
          const centerResponse = await centerApi.getCenterById(centerId);
          const apiResponse = centerResponse.data as any;
          const center = apiResponse.data || apiResponse;
          centerMap.set(centerId, center);
        } catch (err) {
          console.error(`볼링장 정보 조회 실패 (centerId: ${centerId}):`, err);
        }
      }
      setCenterInfoMap(centerMap);
    } catch (err: any) {
      console.error("❌ 대기 정보 조회 실패:", err);
      console.error("에러 상세:", err.response?.data || err.message);
      console.error("에러 상태 코드:", err.response?.status);
      
      // 404 에러이거나 대기 정보가 없는 경우 - 정상적인 상황
      if (err.response?.status === 404 || err.response?.status === 204) {
        console.log("404/204 응답 - 대기 정보 없음 (정상)");
        setQueueList([]);
        setCenterInfoMap(new Map());
        setError(null); // 에러 메시지 제거
      } else {
        // 네트워크 에러 등 실제 에러인 경우에만 에러 표시
        console.error("실제 에러 발생:", err.message);
        setError(err.message || "대기 정보를 불러오는 중 오류가 발생했습니다.");
        setQueueList([]);
      }
    } finally {
      setLoading(false);
    }
  };

  const handleCancel = async (centerId: number) => {
    if (!confirm("정말 대기열을 취소하시겠습니까?")) {
      return;
    }

    setIsCancelling(true);
    setError(null);

    try {
      await centerApi.cancelQueue(centerId);
      // 취소 성공 시 정보 새로고침
      await fetchMyQueue();
    } catch (err: any) {
      console.error("대기 취소 실패:", err);
      setError(err.message || "대기 취소에 실패했습니다.");
    } finally {
      setIsCancelling(false);
    }
  };

  useEffect(() => {
    if (isAuthenticated) {
      fetchMyQueue();
    }
  }, [isAuthenticated]);

  // 로그인 확인
  if (!isAuthenticated) {
    return (
      <div className={styles.container}>
        <div className={styles.errorBox}>
          <h2>로그인이 필요합니다</h2>
          <p>대기 정보를 확인하려면 먼저 로그인해주세요.</p>
          <a href="/sign-in" className={styles.linkButton}>
            로그인하기
          </a>
        </div>
      </div>
    );
  }

  if (loading) {
    return (
      <div className={styles.container}>
        <div className={styles.loading}>
          <p>대기 정보를 불러오는 중...</p>
        </div>
      </div>
    );
  }

  // 대기 정보가 없으면 "대기 정보가 없습니다" 페이지 표시
  if (queueList.length === 0) {
    return (
      <div className={styles.container}>
        <div className={styles.emptyBox}>
          <h2>대기 정보가 없습니다</h2>
          <p>현재 등록된 대기열이 없습니다.</p>
          {error && (
            <div className={styles.error} style={{ marginTop: "16px", marginBottom: "24px" }}>
              {error}
            </div>
          )}
          <div className={styles.actions}>
            <button
              onClick={() => router.push("/queues")}
              className={styles.registerButton}
            >
              대기 등록하기
            </button>
            <button
              onClick={fetchMyQueue}
              className={styles.refreshButton}
            >
              새로고침
            </button>
            <button
              onClick={() => router.push("/")}
              className={styles.homeButton}
            >
              홈으로
            </button>
          </div>
        </div>
      </div>
    );
  }

  const getStatusText = (status: string) => {
    switch (status) {
      case "WAITING":
        return "대기 중";
      case "DONE":
        return "배정 완료";
      case "CANCELLED":
        return "취소됨";
      default:
        return status;
    }
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case "WAITING":
        return "#3b82f6";
      case "DONE":
        return "#10b981";
      case "CANCELLED":
        return "#6b7280";
      default:
        return "#6b7280";
    }
  };

  return (
    <div className={styles.container}>
      <div className={styles.header}>
        <h1>내 대기 정보</h1>
        <p>현재 대기 상태를 확인하세요.</p>
      </div>

      <div className={styles.content}>
        {error && <div className={styles.error}>{error}</div>}

        {queueList.length > 0 ? (
          <div style={{ display: "flex", flexDirection: "column", gap: "16px" }}>
            {queueList.map((queueInfo) => {
              const centerInfo = centerInfoMap.get(queueInfo.centerId);
              return (
                <div key={queueInfo.queueId || queueInfo.centerId} className={styles.queueCard}>
                  <div className={styles.queueHeader}>
                    <h2>대기 정보</h2>
                    <span
                      className={styles.statusBadge}
                      style={{ backgroundColor: getStatusColor(queueInfo.status || "WAITING") }}
                    >
                      {getStatusText(queueInfo.status || "WAITING")}
                    </span>
                  </div>

                  <div className={styles.queueInfo}>
                    <div className={styles.infoRow}>
                      <span className={styles.label}>대기 번호</span>
                      <span className={styles.value}>
                        {queueInfo.orderNo != null ? `${queueInfo.orderNo}번` : "-"}
                      </span>
                    </div>

                    <div className={styles.infoRow}>
                      <span className={styles.label}>인원 수</span>
                      <span className={styles.value}>
                        {queueInfo.peopleCount != null ? `${queueInfo.peopleCount}명` : "-"}
                      </span>
                    </div>

                    <div className={styles.infoRow}>
                      <span className={styles.label}>등록 시간</span>
                      <span className={styles.value}>
                        {queueInfo.createdAt
                          ? (() => {
                              try {
                                const date = new Date(queueInfo.createdAt);
                                if (isNaN(date.getTime())) {
                                  return queueInfo.createdAt;
                                }
                                return date.toLocaleString("ko-KR");
                              } catch (e) {
                                return queueInfo.createdAt;
                              }
                            })()
                          : "-"}
                      </span>
                    </div>
                  </div>

                  {centerInfo && (
                    <div className={styles.centerSection}>
                      <h3>볼링장 정보</h3>
                      <div className={styles.centerInfo}>
                        <p className={styles.centerName}>{centerInfo.name}</p>
                        <p className={styles.centerAddress}>
                          {centerInfo.state} {centerInfo.city} {centerInfo.district}{" "}
                          {centerInfo.detailAddress}
                        </p>
                        {centerInfo.telNumber && (
                          <p className={styles.centerTel}>전화번호: {centerInfo.telNumber}</p>
                        )}
                      </div>
                    </div>
                  )}

                  <div className={styles.waitingMessage}>
                    <p>대기 중입니다. 순번이 되면 알려드리겠습니다.</p>
                  </div>

                  <div className={styles.actions} style={{ marginTop: "16px" }}>
                    <button
                      onClick={() => handleCancel(queueInfo.centerId)}
                      disabled={isCancelling}
                      className={styles.cancelButton}
                    >
                      {isCancelling ? "취소 중..." : "대기 취소"}
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        ) : null}

        <div className={styles.actions} style={{ marginTop: "24px" }}>
          <button
            onClick={fetchMyQueue}
            className={styles.refreshButton}
          >
            새로고침
          </button>
          <button
            onClick={() => router.push("/queues")}
            className={styles.registerButton}
          >
            새로 등록
          </button>
          <button
            onClick={() => router.push("/")}
            className={styles.homeButton}
          >
            홈으로
          </button>
        </div>
      </div>
    </div>
  );
}
