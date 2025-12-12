"use client";

import { CreateCenterDto, LaneStatus, LaneVo, QueueVo, staffApi, StaffCenterVo, UpdateCenterDto, VisitLogStatisticsDto } from "@/apis/staff";
import { WaitingListItem } from "@/apis/centers";
import { useAuth } from "@/contexts/AuthContext";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import styles from "../page.module.css";

type TabType = "center" | "lanes" | "queues" | "statistics";

export default function StaffPage() {
  const router = useRouter();
  const { isAuthenticated, isLoading, logout } = useAuth();
  const [activeTab, setActiveTab] = useState<TabType>("center");
  const [center, setCenter] = useState<StaffCenterVo | null>(null);
  const [lanes, setLanes] = useState<LaneVo[]>([]);
  const [queues, setQueues] = useState<WaitingListItem[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [centerLoading, setCenterLoading] = useState(false);
  const [lanesLoading, setLanesLoading] = useState(false);
  const [queuesLoading, setQueuesLoading] = useState(false);
  const [statisticsLoading, setStatisticsLoading] = useState(false);
  const [statistics, setStatistics] = useState<VisitLogStatisticsDto | null>(null);
  
  // 레인 배정 선택 상태 (레인 ID -> 선택된 대기열 ID)
  const [selectedQueueForLane, setSelectedQueueForLane] = useState<Map<number, number>>(new Map());
  // 대기열 배정 선택 상태 (대기열 ID -> 선택된 레인 ID)
  const [selectedLaneForQueue, setSelectedLaneForQueue] = useState<Map<number, number>>(new Map());
  
  // 센터 생성/수정 모달
  const [centerModalOpen, setCenterModalOpen] = useState(false);
  const [isEditing, setIsEditing] = useState(false);
  const [centerFormData, setCenterFormData] = useState<CreateCenterDto>({
    name: "",
    state: "",
    city: "",
    district: "",
    detailAddress: "",
    telNumber: "",
    laneCount: 0,
  });
  const [centerFormLoading, setCenterFormLoading] = useState(false);
  const centerModalRef = useRef<HTMLDivElement>(null);
  
  // 레인 추가 모달
  const [laneModalOpen, setLaneModalOpen] = useState(false);
  const [newLaneNumber, setNewLaneNumber] = useState<number>(1);
  const [laneFormLoading, setLaneFormLoading] = useState(false);
  const laneModalRef = useRef<HTMLDivElement>(null);

  // 센터 정보 조회 (직원은 센터와 1대1 매핑)
  const loadCenter = async () => {
    setCenterLoading(true);
    try {
      const response = await staffApi.getMyCenter();
      const centerData = response.data.data;
      setCenter(centerData);
    } catch (err: any) {
      // 센터가 없을 때는 404 에러일 수 있음
      if (err?.response?.status === 404) {
        // 센터가 없는 경우 - 정상적인 상황 (센터 등록 필요)
        setCenter(null);
      } else {
        setError(err instanceof Error ? err.message : "센터 정보를 불러오는 중 오류가 발생했습니다.");
      }
    } finally {
      setCenterLoading(false);
    }
  };

  // 레인 목록 조회
  const loadLanes = async () => {
    if (!center) return;
    setLanesLoading(true);
    try {
      const response = await staffApi.getLanes();
      const lanesData = response.data.data;
      if (Array.isArray(lanesData)) {
        setLanes(lanesData);
      } else {
        setLanes([]);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "레인 목록을 불러오는 중 오류가 발생했습니다.");
    } finally {
      setLanesLoading(false);
    }
  };

  // 대기열 목록 조회
  const loadQueues = async () => {
    if (!center) return;
    setQueuesLoading(true);
    try {
      const response = await staffApi.getQueues();
      const queuesData = response.data.data;
      if (Array.isArray(queuesData)) {
        setQueues(queuesData);
      } else {
        setQueues([]);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "대기열 목록을 불러오는 중 오류가 발생했습니다.");
    } finally {
      setQueuesLoading(false);
    }
  };

  // 방문 통계 조회
  const loadStatistics = async () => {
    if (!center) return;
    setStatisticsLoading(true);
    try {
      const response = await staffApi.getVisitStatistics();
      const statisticsData = response.data.data;
      setStatistics(statisticsData);
    } catch (err) {
      setError(err instanceof Error ? err.message : "방문 통계를 불러오는 중 오류가 발생했습니다.");
    } finally {
      setStatisticsLoading(false);
    }
  };

  useEffect(() => {
    // 로딩 중이면 리다이렉트하지 않음
    if (isLoading) {
      return;
    }
    
    if (!isAuthenticated) {
      router.push("/staff/sign-in");
      return;
    }
    loadCenter();
  }, [isAuthenticated, isLoading, router]);

  useEffect(() => {
    if (center) {
      if (activeTab === "lanes") {
        loadLanes();
      } else if (activeTab === "queues") {
        // 레인 배정 관리 탭에서는 레인과 대기열을 모두 로드
        loadLanes();
        loadQueues();
      } else if (activeTab === "statistics") {
        loadStatistics();
      }
    }
  }, [center, activeTab]);

  const handleLogout = () => {
    logout();
    router.push("/");
  };

  // 로딩 중일 때는 아무것도 렌더링하지 않음
  if (isLoading) {
    return (
      <div className={styles.page}>
        <div style={{ textAlign: "center", padding: "40px", color: "#9ca3af" }}>
          로딩 중...
        </div>
      </div>
    );
  }

  return (
    <div className={styles.page}>
      <section className={styles.hero}>
        <div className={styles.overlay} />
        <div className={styles.heroContent}>
          <p className={styles.kicker}>Staff Dashboard</p>
          <h1 className={styles.title}>직원 관리 페이지</h1>
          <div className={styles.actions}>
            <button onClick={handleLogout} className={styles.secondary}>
              로그아웃
            </button>
          </div>
        </div>
      </section>

      <section className={styles.menuSection}>
        <div className={styles.sectionHeader}>
          <h2>관리 메뉴</h2>
        </div>

        {/* 탭 */}
        <div style={{ display: "flex", gap: "8px", marginBottom: "24px", borderBottom: "1px solid rgba(255, 255, 255, 0.1)" }}>
          <button
            onClick={() => setActiveTab("center")}
            style={{
              padding: "12px 24px",
              border: "none",
              background: "none",
              fontSize: "16px",
              fontWeight: 600,
              cursor: "pointer",
              color: activeTab === "center" ? "#38bdf8" : "#9ca3af",
              borderBottom: activeTab === "center" ? "2px solid #38bdf8" : "2px solid transparent",
              marginBottom: "-1px",
            }}
          >
            센터 관리
          </button>
          <button
            onClick={() => setActiveTab("lanes")}
            disabled={!center}
            style={{
              padding: "12px 24px",
              border: "none",
              background: "none",
              fontSize: "16px",
              fontWeight: 600,
              cursor: center ? "pointer" : "not-allowed",
              color: center
                ? activeTab === "lanes"
                  ? "#38bdf8"
                  : "#9ca3af"
                : "#6b7280",
              borderBottom: activeTab === "lanes" ? "2px solid #38bdf8" : "2px solid transparent",
              marginBottom: "-1px",
            }}
          >
            레인 관리
          </button>
          <button
            onClick={() => setActiveTab("queues")}
            disabled={!center}
            style={{
              padding: "12px 24px",
              border: "none",
              background: "none",
              fontSize: "16px",
              fontWeight: 600,
              cursor: center ? "pointer" : "not-allowed",
              color: center
                ? activeTab === "queues"
                  ? "#38bdf8"
                  : "#9ca3af"
                : "#6b7280",
              borderBottom: activeTab === "queues" ? "2px solid #38bdf8" : "2px solid transparent",
              marginBottom: "-1px",
            }}
          >
            레인 배정 관리
          </button>
          <button
            onClick={() => setActiveTab("statistics")}
            disabled={!center}
            style={{
              padding: "12px 24px",
              border: "none",
              background: "none",
              fontSize: "16px",
              fontWeight: 600,
              cursor: center ? "pointer" : "not-allowed",
              color: center
                ? activeTab === "statistics"
                  ? "#38bdf8"
                  : "#9ca3af"
                : "#6b7280",
              borderBottom: activeTab === "statistics" ? "2px solid #38bdf8" : "2px solid transparent",
              marginBottom: "-1px",
            }}
          >
            방문 통계
          </button>
        </div>

        {/* 에러 메시지 */}
        {error && (
          <div
            style={{
              padding: "16px",
              backgroundColor: "rgba(220, 38, 38, 0.1)",
              color: "#fca5a5",
              borderRadius: "8px",
              marginBottom: "16px",
              fontSize: "14px",
            }}
          >
            {error}
          </div>
        )}

        {/* 센터 관리 탭 */}
        {activeTab === "center" && (
          <div>
            {centerLoading ? (
              <div style={{ textAlign: "center", padding: "40px", color: "#9ca3af" }}>
                센터 정보를 불러오는 중...
              </div>
            ) : center ? (
              <div>
                <h3 style={{ color: "#ffffff", marginBottom: "16px" }}>센터 정보</h3>
                <div style={{ display: "grid", gap: "12px" }}>
                  <div style={{ padding: "16px", backgroundColor: "rgba(255, 255, 255, 0.05)", borderRadius: "8px" }}>
                    <div style={{ color: "#9ca3af", fontSize: "14px", marginBottom: "4px" }}>센터명</div>
                    <div style={{ color: "#ffffff", fontSize: "16px", fontWeight: 600 }}>{center.name}</div>
                  </div>
                  <div style={{ padding: "16px", backgroundColor: "rgba(255, 255, 255, 0.05)", borderRadius: "8px" }}>
                    <div style={{ color: "#9ca3af", fontSize: "14px", marginBottom: "4px" }}>주소</div>
                    <div style={{ color: "#ffffff", fontSize: "16px" }}>
                      {[center.state, center.city, center.district, center.detailAddress].filter(Boolean).join(" ")}
                    </div>
                  </div>
                  <div style={{ padding: "16px", backgroundColor: "rgba(255, 255, 255, 0.05)", borderRadius: "8px" }}>
                    <div style={{ color: "#9ca3af", fontSize: "14px", marginBottom: "4px" }}>전화번호</div>
                    <div style={{ color: "#ffffff", fontSize: "16px" }}>{center.telNumber}</div>
                  </div>
                  <div style={{ padding: "16px", backgroundColor: "rgba(255, 255, 255, 0.05)", borderRadius: "8px" }}>
                    <div style={{ color: "#9ca3af", fontSize: "14px", marginBottom: "4px" }}>레인 수</div>
                    <div style={{ color: "#ffffff", fontSize: "16px" }}>{center.laneCount}개</div>
                  </div>
                </div>
                <div style={{ display: "flex", gap: "8px", marginTop: "16px" }}>
                  <button
                    onClick={() => {
                      setIsEditing(true);
                      setCenterFormData({
                        name: center.name || "",
                        state: center.state || "",
                        city: center.city || "",
                        district: center.district || "",
                        detailAddress: center.detailAddress || "",
                        telNumber: center.telNumber || "",
                        laneCount: center.laneCount || 0,
                      });
                      setCenterModalOpen(true);
                    }}
                    style={{
                      padding: "12px 24px",
                      backgroundColor: "#3b82f6",
                      color: "#fff",
                      border: "none",
                      borderRadius: "8px",
                      fontSize: "14px",
                      fontWeight: 600,
                      cursor: "pointer",
                    }}
                  >
                    센터 정보 수정
                  </button>
                  <button
                    onClick={async () => {
                      setError("센터 삭제 기능은 아직 구현되지 않았습니다.");
                    }}
                    style={{
                      padding: "12px 24px",
                      backgroundColor: "rgba(220, 38, 38, 0.2)",
                      color: "#fca5a5",
                      border: "1px solid rgba(220, 38, 38, 0.3)",
                      borderRadius: "8px",
                      fontSize: "14px",
                      fontWeight: 600,
                      cursor: "pointer",
                    }}
                  >
                    센터 삭제
                  </button>
                </div>
              </div>
            ) : (
              <div>
                <div style={{ textAlign: "center", padding: "40px", color: "#9ca3af" }}>
                  센터가 등록되지 않았습니다.
                </div>
                <button
                  onClick={() => {
                    setIsEditing(false);
                    setCenterFormData({
                      name: "",
                      state: "",
                      city: "",
                      district: "",
                      detailAddress: "",
                      telNumber: "",
                      laneCount: 0,
                    });
                    setCenterModalOpen(true);
                  }}
                  style={{
                    display: "block",
                    margin: "0 auto",
                    padding: "12px 24px",
                    backgroundColor: "#10b981",
                    color: "#fff",
                    border: "none",
                    borderRadius: "8px",
                    fontSize: "14px",
                    fontWeight: 600,
                    cursor: "pointer",
                  }}
                >
                  센터 등록하기
                </button>
              </div>
            )}
          </div>
        )}

        {/* 레인 관리 탭 */}
        {activeTab === "lanes" && (
          <div>
            {lanesLoading ? (
              <div style={{ textAlign: "center", padding: "40px", color: "#9ca3af" }}>
                레인 목록을 불러오는 중...
              </div>
            ) : (
              <div>
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "16px" }}>
                  <h3 style={{ color: "#ffffff", margin: 0 }}>레인 관리</h3>
                  <button
                    onClick={() => {
                      setNewLaneNumber(lanes.length > 0 ? Math.max(...lanes.map(l => l.laneNumber)) + 1 : 1);
                      setLaneModalOpen(true);
                    }}
                    style={{
                      padding: "8px 16px",
                      backgroundColor: "#10b981",
                      color: "#fff",
                      border: "none",
                      borderRadius: "6px",
                      fontSize: "14px",
                      fontWeight: 600,
                      cursor: "pointer",
                    }}
                  >
                    레인 추가
                  </button>
                </div>
                {lanes.length === 0 ? (
                  <div style={{ textAlign: "center", padding: "40px", color: "#9ca3af" }}>
                    등록된 레인이 없습니다.
                  </div>
                ) : (
                  <div style={{ display: "grid", gap: "12px" }}>
                    {lanes.map((lane) => (
                      <div
                        key={lane.id}
                        style={{
                          padding: "16px",
                          backgroundColor: "rgba(255, 255, 255, 0.05)",
                          borderRadius: "8px",
                          display: "flex",
                          justifyContent: "space-between",
                          alignItems: "center",
                        }}
                      >
                        <div>
                          <div style={{ color: "#ffffff", fontSize: "16px", fontWeight: 600 }}>
                            레인 {lane.laneNumber}
                          </div>
                          <div style={{ color: "#9ca3af", fontSize: "14px", marginTop: "4px" }}>
                            상태: {lane.status === "NORMAL" ? "정상" : lane.status === "ERROR" ? "오류" : "폐쇄"}
                          </div>
                        </div>
                        <div style={{ display: "flex", gap: "8px" }}>
                          <select
                            value={lane.status}
                            onChange={async (e) => {
                              if (!center) return;
                              try {
                                await staffApi.updateLaneStatus(lane.id, { status: e.target.value as LaneStatus });
                                await loadLanes();
                              } catch (err) {
                                setError(err instanceof Error ? err.message : "레인 상태 변경에 실패했습니다.");
                              }
                            }}
                            style={{
                              padding: "6px 12px",
                              backgroundColor: "rgba(255, 255, 255, 0.1)",
                              color: "#ffffff",
                              border: "1px solid rgba(255, 255, 255, 0.2)",
                              borderRadius: "6px",
                              fontSize: "14px",
                              cursor: "pointer",
                            }}
                          >
                            <option value="NORMAL">정상</option>
                            <option value="ERROR">오류</option>
                            <option value="CLOSED">폐쇄</option>
                          </select>
                          <button
                            onClick={async () => {
                              setError("레인 삭제 기능은 아직 구현되지 않았습니다.");
                            }}
                            style={{
                              padding: "6px 12px",
                              backgroundColor: "rgba(220, 38, 38, 0.2)",
                              color: "#fca5a5",
                              border: "1px solid rgba(220, 38, 38, 0.3)",
                              borderRadius: "6px",
                              fontSize: "14px",
                              cursor: "pointer",
                            }}
                          >
                            삭제
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}
          </div>
        )}

        {/* 레인 배정 관리 탭 */}
        {activeTab === "queues" && (
          <div>
            {(queuesLoading || lanesLoading) ? (
              <div style={{ textAlign: "center", padding: "40px", color: "#9ca3af" }}>
                레인 및 대기열 정보를 불러오는 중...
              </div>
            ) : (
              <div>
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", marginBottom: "16px" }}>
                  <div>
                    <h3 style={{ color: "#ffffff", marginBottom: "8px" }}>레인 배정 관리</h3>
                    <p style={{ color: "#9ca3af", fontSize: "14px", margin: 0 }}>
                      사용 가능한 레인에 대기 중인 팀을 배정하세요.
                    </p>
                  </div>
                  <button
                    onClick={async () => {
                      setError(null);
                      await Promise.all([loadLanes(), loadQueues()]);
                    }}
                    disabled={queuesLoading || lanesLoading}
                    style={{
                      padding: "8px 16px",
                      backgroundColor: queuesLoading || lanesLoading ? "#6b7280" : "#3b82f6",
                      color: "#fff",
                      border: "none",
                      borderRadius: "6px",
                      fontSize: "14px",
                      fontWeight: 600,
                      cursor: queuesLoading || lanesLoading ? "not-allowed" : "pointer",
                      display: "flex",
                      alignItems: "center",
                      gap: "8px",
                    }}
                  >
                    <span>🔄</span>
                    {queuesLoading || lanesLoading ? "새로고침 중..." : "새로고침"}
                  </button>
                </div>
                
                {/* 레인별 배정 현황 */}
                <div style={{ marginBottom: "32px" }}>
                  <h4 style={{ color: "#ffffff", fontSize: "16px", fontWeight: 600, marginBottom: "16px" }}>
                    레인 현황
                  </h4>
                  {lanes.length === 0 ? (
                    <div style={{ textAlign: "center", padding: "20px", color: "#9ca3af", backgroundColor: "rgba(255, 255, 255, 0.05)", borderRadius: "8px" }}>
                      등록된 레인이 없습니다. 먼저 레인을 추가해주세요.
                    </div>
                  ) : (
                    <div style={{ display: "grid", gap: "12px", gridTemplateColumns: "repeat(auto-fill, minmax(300px, 1fr))" }}>
                      {lanes.map((lane) => {
                        const isAvailable = lane.status === "NORMAL";
                        const isAssigned = lane.isAssigned === true;
                        
                        return (
                          <div
                            key={lane.id}
                            style={{
                              padding: "16px",
                              backgroundColor: isAvailable && !isAssigned ? "rgba(16, 185, 129, 0.1)" : isAssigned ? "rgba(59, 130, 246, 0.1)" : "rgba(255, 255, 255, 0.05)",
                              border: isAvailable && !isAssigned ? "1px solid rgba(16, 185, 129, 0.3)" : isAssigned ? "1px solid rgba(59, 130, 246, 0.3)" : "1px solid rgba(255, 255, 255, 0.1)",
                              borderRadius: "8px",
                            }}
                          >
                            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "12px" }}>
                              <div>
                                <div style={{ color: "#ffffff", fontSize: "16px", fontWeight: 600 }}>
                                  레인 {lane.laneNumber}
                                </div>
                                <div style={{ color: "#9ca3af", fontSize: "14px", marginTop: "4px" }}>
                                  상태: {lane.status === "NORMAL" ? "사용 가능" : lane.status === "ERROR" ? "오류" : "폐쇄"}
                                  {isAssigned && " | 배정됨"}
                                </div>
                              </div>
                            </div>
                            
                            {isAssigned && lane.assignedQueue ? (
                              <div style={{ 
                                padding: "12px", 
                                backgroundColor: "rgba(59, 130, 246, 0.1)", 
                                borderRadius: "6px",
                              }}>
                                <div style={{ color: "#ffffff", fontSize: "14px", fontWeight: 600, marginBottom: "8px" }}>
                                  배정된 팀
                                </div>
                                <div style={{ display: "flex", flexDirection: "column", gap: "4px", marginBottom: "12px" }}>
                                  <div style={{ color: "#9ca3af", fontSize: "12px" }}>
                                    대기 번호: {lane.assignedQueue.orderNo}번
                                  </div>
                                  <div style={{ color: "#9ca3af", fontSize: "12px" }}>
                                    인원: {lane.assignedQueue.peopleCount}명
                                  </div>
                                  <div style={{ color: "#9ca3af", fontSize: "12px" }}>
                                    상태: {lane.assignedQueue.statusDesc || lane.assignedQueue.status}
                                  </div>
                                  {lane.assignedQueue.createdAt && (
                                    <div style={{ color: "#9ca3af", fontSize: "12px" }}>
                                      배정 시간: {new Date(lane.assignedQueue.createdAt).toLocaleString("ko-KR")}
                                    </div>
                                  )}
                                </div>
                                <button
                                  onClick={async () => {
                                    if (!confirm("레인 배정을 종료하시겠습니까? 레인이 다시 사용 가능해집니다.")) {
                                      return;
                                    }
                                    
                                    try {
                                      setError(null);
                                      await staffApi.finishLaneAssignment({
                                        laneId: lane.id,
                                      });
                                      // 종료 성공 후 목록 새로고침
                                      await Promise.all([loadQueues(), loadLanes()]);
                                    } catch (err) {
                                      setError(err instanceof Error ? err.message : "레인 배정 종료에 실패했습니다.");
                                    }
                                  }}
                                  style={{
                                    width: "100%",
                                    padding: "8px 12px",
                                    backgroundColor: "#ef4444",
                                    color: "#fff",
                                    border: "none",
                                    borderRadius: "6px",
                                    fontSize: "14px",
                                    cursor: "pointer",
                                    fontWeight: 600,
                                    transition: "all 0.2s",
                                  }}
                                  onMouseEnter={(e) => {
                                    e.currentTarget.style.backgroundColor = "#dc2626";
                                  }}
                                  onMouseLeave={(e) => {
                                    e.currentTarget.style.backgroundColor = "#ef4444";
                                  }}
                                >
                                  배정 종료
                                </button>
                              </div>
                            ) : isAvailable ? (
                              <div style={{ marginBottom: "12px" }}>
                                <select
                                  value={selectedQueueForLane.get(lane.id) || ""}
                                  onChange={(e) => {
                                    const queueId = e.target.value ? parseInt(e.target.value) : null;
                                    const newMap = new Map(selectedQueueForLane);
                                    if (queueId) {
                                      newMap.set(lane.id, queueId);
                                    } else {
                                      newMap.delete(lane.id);
                                    }
                                    setSelectedQueueForLane(newMap);
                                  }}
                                  style={{
                                    width: "100%",
                                    padding: "8px 12px",
                                    backgroundColor: "rgba(255, 255, 255, 0.1)",
                                    color: "#ffffff",
                                    border: "1px solid rgba(255, 255, 255, 0.2)",
                                    borderRadius: "6px",
                                    fontSize: "14px",
                                    cursor: "pointer",
                                    marginBottom: "8px",
                                  }}
                                >
                                  <option value="">대기열 선택...</option>
                                  {queues
                                    .filter((q) => q.status === "WAITING")
                                    .sort((a, b) => {
                                      // orderNo가 null인 경우 맨 뒤로
                                      if (a.orderNo == null && b.orderNo == null) return 0;
                                      if (a.orderNo == null) return 1;
                                      if (b.orderNo == null) return -1;
                                      return a.orderNo - b.orderNo;
                                    })
                                    .map((queue) => (
                                      <option key={queue.queueId} value={queue.queueId}>
                                        {queue.orderNo != null ? `${queue.orderNo}번 - ` : ""}{queue.name || `팀 #${queue.queueId}`} ({queue.peopleCount}명)
                                      </option>
                                    ))}
                                </select>
                                <button
                                  onClick={async () => {
                                    const queueId = selectedQueueForLane.get(lane.id);
                                    if (!queueId) return;
                                    
                                    try {
                                      setError(null);
                                      await staffApi.assignLaneToQueue({
                                        queueId: queueId,
                                        laneId: lane.id,
                                      });
                                      // 배정 성공 후 선택 상태 초기화 및 목록 새로고침
                                      const newMap = new Map(selectedQueueForLane);
                                      newMap.delete(lane.id);
                                      setSelectedQueueForLane(newMap);
                                      await Promise.all([loadQueues(), loadLanes()]);
                                    } catch (err) {
                                      setError(err instanceof Error ? err.message : "레인 배정에 실패했습니다.");
                                    }
                                  }}
                                  disabled={!selectedQueueForLane.get(lane.id)}
                                  style={{
                                    width: "100%",
                                    padding: "10px 16px",
                                    backgroundColor: selectedQueueForLane.get(lane.id) ? "#10b981" : "#6b7280",
                                    color: "#fff",
                                    border: "none",
                                    borderRadius: "6px",
                                    fontSize: "14px",
                                    cursor: selectedQueueForLane.get(lane.id) ? "pointer" : "not-allowed",
                                    fontWeight: 600,
                                    opacity: selectedQueueForLane.get(lane.id) ? 1 : 0.6,
                                    transition: "all 0.2s",
                                  }}
                                  onMouseEnter={(e) => {
                                    if (selectedQueueForLane.get(lane.id)) {
                                      e.currentTarget.style.backgroundColor = "#059669";
                                    }
                                  }}
                                  onMouseLeave={(e) => {
                                    if (selectedQueueForLane.get(lane.id)) {
                                      e.currentTarget.style.backgroundColor = "#10b981";
                                    }
                                  }}
                                >
                                  확인
                                </button>
                              </div>
                            ) : (
                              <div style={{ 
                                padding: "12px", 
                                backgroundColor: "rgba(107, 114, 128, 0.1)", 
                                borderRadius: "6px",
                                color: "#9ca3af",
                                fontSize: "14px"
                              }}>
                                사용 불가능한 레인입니다
                              </div>
                            )}
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>

                {/* 대기 중인 팀 목록 */}
                <div>
                  <h4 style={{ color: "#ffffff", fontSize: "16px", fontWeight: 600, marginBottom: "16px" }}>
                    대기 중인 팀 ({queues.filter((q) => q.status === "WAITING").length}팀)
                  </h4>
                  {queues.filter((q) => q.status === "WAITING").length === 0 ? (
                    <div style={{ textAlign: "center", padding: "40px", color: "#9ca3af", backgroundColor: "rgba(255, 255, 255, 0.05)", borderRadius: "8px" }}>
                      대기 중인 팀이 없습니다.
                    </div>
                  ) : (
                    <div style={{ display: "grid", gap: "12px" }}>
                      {queues
                        .filter((q) => q.status === "WAITING")
                        .sort((a, b) => {
                          // orderNo가 null인 경우 맨 뒤로
                          if (a.orderNo == null && b.orderNo == null) return 0;
                          if (a.orderNo == null) return 1;
                          if (b.orderNo == null) return -1;
                          return a.orderNo - b.orderNo;
                        })
                        .map((queue) => (
                          <div
                            key={queue.queueId}
                            style={{
                              padding: "16px",
                              backgroundColor: "rgba(255, 255, 255, 0.05)",
                              borderRadius: "8px",
                            }}
                          >
                            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                              <div>
                                <div style={{ color: "#ffffff", fontSize: "16px", fontWeight: 600 }}>
                                  {queue.name || `팀 #${queue.queueId}`}
                                </div>
                                <div style={{ color: "#9ca3af", fontSize: "14px", marginTop: "4px" }}>
                                  인원: {queue.peopleCount}명 | 대기 번호: {queue.orderNo != null ? `${queue.orderNo}번` : "-"}
                                </div>
                              </div>
                              <div style={{ display: "flex", gap: "8px", alignItems: "center", flexWrap: "wrap" }}>
                                <select
                                  value={selectedLaneForQueue.get(queue.queueId) || ""}
                                  onChange={(e) => {
                                    const laneId = e.target.value ? parseInt(e.target.value) : null;
                                    const newMap = new Map(selectedLaneForQueue);
                                    if (laneId) {
                                      newMap.set(queue.queueId, laneId);
                                    } else {
                                      newMap.delete(queue.queueId);
                                    }
                                    setSelectedLaneForQueue(newMap);
                                  }}
                                  style={{
                                    padding: "8px 12px",
                                    backgroundColor: "rgba(255, 255, 255, 0.1)",
                                    color: "#ffffff",
                                    border: "1px solid rgba(255, 255, 255, 0.2)",
                                    borderRadius: "6px",
                                    fontSize: "14px",
                                    cursor: "pointer",
                                  }}
                                >
                                  <option value="">레인 선택</option>
                                  {lanes
                                    .filter((l) => l.status === "NORMAL" && l.isAssigned !== true)
                                    .map((lane) => (
                                      <option key={lane.id} value={lane.id}>
                                        레인 {lane.laneNumber}
                                      </option>
                                    ))}
                                </select>
                                <button
                                  onClick={async () => {
                                    const laneId = selectedLaneForQueue.get(queue.queueId);
                                    if (!laneId) return;
                                    
                                    try {
                                      setError(null);
                                      await staffApi.assignLaneToQueue({
                                        queueId: queue.queueId,
                                        laneId: laneId,
                                      });
                                      // 배정 성공 후 선택 상태 초기화 및 목록 새로고침
                                      const newMap = new Map(selectedLaneForQueue);
                                      newMap.delete(queue.queueId);
                                      setSelectedLaneForQueue(newMap);
                                      await Promise.all([loadQueues(), loadLanes()]);
                                    } catch (err) {
                                      setError(err instanceof Error ? err.message : "레인 배정에 실패했습니다.");
                                    }
                                  }}
                                  disabled={!selectedLaneForQueue.get(queue.queueId)}
                                  style={{
                                    padding: "10px 16px",
                                    backgroundColor: selectedLaneForQueue.get(queue.queueId) ? "#10b981" : "#6b7280",
                                    color: "#fff",
                                    border: "none",
                                    borderRadius: "6px",
                                    fontSize: "14px",
                                    cursor: selectedLaneForQueue.get(queue.queueId) ? "pointer" : "not-allowed",
                                    fontWeight: 600,
                                    opacity: selectedLaneForQueue.get(queue.queueId) ? 1 : 0.6,
                                    transition: "all 0.2s",
                                  }}
                                  onMouseEnter={(e) => {
                                    if (selectedLaneForQueue.get(queue.queueId)) {
                                      e.currentTarget.style.backgroundColor = "#059669";
                                    }
                                  }}
                                  onMouseLeave={(e) => {
                                    if (selectedLaneForQueue.get(queue.queueId)) {
                                      e.currentTarget.style.backgroundColor = "#10b981";
                                    }
                                  }}
                                >
                                  확인
                                </button>
                              </div>
                            </div>
                          </div>
                        ))}
                    </div>
                  )}
                </div>
              </div>
            )}
          </div>
        )}

        {/* 방문 통계 탭 */}
        {activeTab === "statistics" && (
          <div>
            {statisticsLoading ? (
              <div style={{ textAlign: "center", padding: "40px", color: "#9ca3af" }}>
                방문 통계를 불러오는 중...
              </div>
            ) : statistics ? (
              <div>
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "24px" }}>
                  <h3 style={{ color: "#ffffff", margin: 0 }}>방문 통계</h3>
                  <button
                    onClick={loadStatistics}
                    disabled={statisticsLoading}
                    style={{
                      padding: "8px 16px",
                      backgroundColor: statisticsLoading ? "#6b7280" : "#3b82f6",
                      color: "#fff",
                      border: "none",
                      borderRadius: "6px",
                      fontSize: "14px",
                      fontWeight: 600,
                      cursor: statisticsLoading ? "not-allowed" : "pointer",
                      display: "flex",
                      alignItems: "center",
                      gap: "8px",
                    }}
                  >
                    <span>🔄</span>
                    {statisticsLoading ? "새로고침 중..." : "새로고침"}
                  </button>
                </div>

                {/* 전체 통계 카드 */}
                <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(200px, 1fr))", gap: "16px", marginBottom: "32px" }}>
                  <div style={{ padding: "20px", backgroundColor: "rgba(59, 130, 246, 0.1)", borderRadius: "12px", border: "1px solid rgba(59, 130, 246, 0.3)" }}>
                    <div style={{ color: "#9ca3af", fontSize: "14px", marginBottom: "8px" }}>전체 방문 수</div>
                    <div style={{ color: "#ffffff", fontSize: "32px", fontWeight: 700 }}>{statistics.totalVisits.toLocaleString()}</div>
                  </div>
                  <div style={{ padding: "20px", backgroundColor: "rgba(16, 185, 129, 0.1)", borderRadius: "12px", border: "1px solid rgba(16, 185, 129, 0.3)" }}>
                    <div style={{ color: "#9ca3af", fontSize: "14px", marginBottom: "8px" }}>오늘 방문</div>
                    <div style={{ color: "#ffffff", fontSize: "32px", fontWeight: 700 }}>{statistics.todayVisits.toLocaleString()}</div>
                  </div>
                  <div style={{ padding: "20px", backgroundColor: "rgba(139, 92, 246, 0.1)", borderRadius: "12px", border: "1px solid rgba(139, 92, 246, 0.3)" }}>
                    <div style={{ color: "#9ca3af", fontSize: "14px", marginBottom: "8px" }}>이번 주 방문</div>
                    <div style={{ color: "#ffffff", fontSize: "32px", fontWeight: 700 }}>{statistics.thisWeekVisits.toLocaleString()}</div>
                  </div>
                  <div style={{ padding: "20px", backgroundColor: "rgba(236, 72, 153, 0.1)", borderRadius: "12px", border: "1px solid rgba(236, 72, 153, 0.3)" }}>
                    <div style={{ color: "#9ca3af", fontSize: "14px", marginBottom: "8px" }}>이번 달 방문</div>
                    <div style={{ color: "#ffffff", fontSize: "32px", fontWeight: 700 }}>{statistics.thisMonthVisits.toLocaleString()}</div>
                  </div>
                </div>

                {/* 최근 방문 내역 */}
                <div style={{ marginBottom: "32px" }}>
                  <h4 style={{ color: "#ffffff", fontSize: "18px", fontWeight: 600, marginBottom: "16px" }}>
                    최근 방문 내역
                  </h4>
                  {statistics.recentVisits && statistics.recentVisits.length > 0 ? (
                    <div style={{ display: "grid", gap: "12px" }}>
                      {statistics.recentVisits.map((visit) => (
                        <div
                          key={visit.logId}
                          style={{
                            padding: "16px",
                            backgroundColor: "rgba(255, 255, 255, 0.05)",
                            borderRadius: "8px",
                            display: "flex",
                            justifyContent: "space-between",
                            alignItems: "center",
                          }}
                        >
                          <div>
                            <div style={{ color: "#ffffff", fontSize: "16px", fontWeight: 600 }}>
                              {visit.centerName}
                            </div>
                            <div style={{ color: "#9ca3af", fontSize: "14px", marginTop: "4px" }}>
                              방문 시간: {new Date(visit.visitedAt).toLocaleString("ko-KR")}
                            </div>
                          </div>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <div style={{ textAlign: "center", padding: "40px", color: "#9ca3af", backgroundColor: "rgba(255, 255, 255, 0.05)", borderRadius: "8px" }}>
                      최근 방문 내역이 없습니다.
                    </div>
                  )}
                </div>

                {/* 볼링장별 통계 */}
                {statistics.centerVisitStatistics && statistics.centerVisitStatistics.length > 0 && (
                  <div>
                    <h4 style={{ color: "#ffffff", fontSize: "18px", fontWeight: 600, marginBottom: "16px" }}>
                      볼링장별 방문 통계
                    </h4>
                    <div style={{ display: "grid", gap: "12px" }}>
                      {statistics.centerVisitStatistics.map((centerStat) => (
                        <div
                          key={centerStat.centerId}
                          style={{
                            padding: "16px",
                            backgroundColor: "rgba(255, 255, 255, 0.05)",
                            borderRadius: "8px",
                          }}
                        >
                          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "8px" }}>
                            <div style={{ color: "#ffffff", fontSize: "16px", fontWeight: 600 }}>
                              {centerStat.centerName}
                            </div>
                            <div style={{ color: "#38bdf8", fontSize: "20px", fontWeight: 700 }}>
                              {centerStat.visitCount.toLocaleString()}회
                            </div>
                          </div>
                          {centerStat.lastVisitedAt && (
                            <div style={{ color: "#9ca3af", fontSize: "14px" }}>
                              마지막 방문: {new Date(centerStat.lastVisitedAt).toLocaleString("ko-KR")}
                            </div>
                          )}
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            ) : (
              <div style={{ textAlign: "center", padding: "40px", color: "#9ca3af" }}>
                방문 통계를 불러올 수 없습니다.
              </div>
            )}
          </div>
        )}
      </section>

      {/* 센터 생성/수정 모달 */}
      {centerModalOpen && typeof window !== "undefined" && (
        createPortal(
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
              zIndex: 10000,
              padding: "20px",
            }}
            onClick={(e) => {
              if (e.target === e.currentTarget) {
                setCenterModalOpen(false);
              }
            }}
          >
            <div
              ref={centerModalRef}
              style={{
                backgroundColor: "#fff",
                borderRadius: "16px",
                width: "100%",
                maxWidth: "500px",
                padding: "24px",
                boxShadow: "0 20px 60px rgba(0, 0, 0, 0.3)",
                maxHeight: "90vh",
                overflow: "auto",
              }}
              onClick={(e) => e.stopPropagation()}
            >
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "20px" }}>
                <h3 style={{ margin: 0, fontSize: "20px", fontWeight: 600, color: "#111827" }}>
                  {isEditing ? "센터 정보 수정" : "센터 등록"}
                </h3>
                <button
                  onClick={() => {
                    setCenterModalOpen(false);
                    setIsEditing(false);
                    setCenterFormData({
                      name: "",
                      state: "",
                      city: "",
                      district: "",
                      detailAddress: "",
                      telNumber: "",
                      laneCount: 0,
                    });
                  }}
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
              <form
                onSubmit={async (e) => {
                  e.preventDefault();
                  setCenterFormLoading(true);
                  setError(null);
                  try {
                    if (isEditing && center) {
                      const updateData: UpdateCenterDto = {
                        name: centerFormData.name,
                        telNumber: centerFormData.telNumber,
                        state: centerFormData.state,
                        city: centerFormData.city,
                        district: centerFormData.district,
                        detailAddress: centerFormData.detailAddress,
                      };
                      await staffApi.updateCenter(updateData);
                    } else {
                      setError("센터 생성 기능은 아직 구현되지 않았습니다. 볼링장 배정 기능을 사용해주세요.");
                      setCenterFormLoading(false);
                      return;
                    }
                    setCenterModalOpen(false);
                    setIsEditing(false);
                    await loadCenter();
                  } catch (err) {
                    setError(err instanceof Error ? err.message : isEditing ? "센터 수정에 실패했습니다." : "센터 생성에 실패했습니다.");
                  } finally {
                    setCenterFormLoading(false);
                  }
                }}
                style={{ display: "grid", gap: "16px" }}
              >
                <div>
                  <label style={{ display: "block", marginBottom: "8px", fontSize: "14px", fontWeight: 600, color: "#374151" }}>
                    센터명 *
                  </label>
                  <input
                    type="text"
                    value={centerFormData.name}
                    onChange={(e) => setCenterFormData({ ...centerFormData, name: e.target.value })}
                    required
                    disabled={centerFormLoading}
                    style={{
                      width: "100%",
                      padding: "10px 12px",
                      border: "1px solid #d1d5db",
                      borderRadius: "8px",
                      fontSize: "14px",
                      outline: "none",
                    }}
                  />
                </div>
                <div>
                  <label style={{ display: "block", marginBottom: "8px", fontSize: "14px", fontWeight: 600, color: "#374151" }}>
                    시/도 *
                  </label>
                  <input
                    type="text"
                    value={centerFormData.state}
                    onChange={(e) => setCenterFormData({ ...centerFormData, state: e.target.value })}
                    required
                    disabled={centerFormLoading}
                    style={{
                      width: "100%",
                      padding: "10px 12px",
                      border: "1px solid #d1d5db",
                      borderRadius: "8px",
                      fontSize: "14px",
                      outline: "none",
                    }}
                  />
                </div>
                <div>
                  <label style={{ display: "block", marginBottom: "8px", fontSize: "14px", fontWeight: 600, color: "#374151" }}>
                    시/군/구 *
                  </label>
                  <input
                    type="text"
                    value={centerFormData.city}
                    onChange={(e) => setCenterFormData({ ...centerFormData, city: e.target.value })}
                    required
                    disabled={centerFormLoading}
                    style={{
                      width: "100%",
                      padding: "10px 12px",
                      border: "1px solid #d1d5db",
                      borderRadius: "8px",
                      fontSize: "14px",
                      outline: "none",
                    }}
                  />
                </div>
                <div>
                  <label style={{ display: "block", marginBottom: "8px", fontSize: "14px", fontWeight: 600, color: "#374151" }}>
                    동/읍/면 *
                  </label>
                  <input
                    type="text"
                    value={centerFormData.district}
                    onChange={(e) => setCenterFormData({ ...centerFormData, district: e.target.value })}
                    required
                    disabled={centerFormLoading}
                    style={{
                      width: "100%",
                      padding: "10px 12px",
                      border: "1px solid #d1d5db",
                      borderRadius: "8px",
                      fontSize: "14px",
                      outline: "none",
                    }}
                  />
                </div>
                <div>
                  <label style={{ display: "block", marginBottom: "8px", fontSize: "14px", fontWeight: 600, color: "#374151" }}>
                    상세 주소 *
                  </label>
                  <input
                    type="text"
                    value={centerFormData.detailAddress}
                    onChange={(e) => setCenterFormData({ ...centerFormData, detailAddress: e.target.value })}
                    required
                    disabled={centerFormLoading}
                    style={{
                      width: "100%",
                      padding: "10px 12px",
                      border: "1px solid #d1d5db",
                      borderRadius: "8px",
                      fontSize: "14px",
                      outline: "none",
                    }}
                  />
                </div>
                <div>
                  <label style={{ display: "block", marginBottom: "8px", fontSize: "14px", fontWeight: 600, color: "#374151" }}>
                    전화번호 *
                  </label>
                  <input
                    type="tel"
                    value={centerFormData.telNumber}
                    onChange={(e) => setCenterFormData({ ...centerFormData, telNumber: e.target.value })}
                    required
                    disabled={centerFormLoading}
                    style={{
                      width: "100%",
                      padding: "10px 12px",
                      border: "1px solid #d1d5db",
                      borderRadius: "8px",
                      fontSize: "14px",
                      outline: "none",
                    }}
                  />
                </div>
                {!isEditing && (
                  <div>
                    <label style={{ display: "block", marginBottom: "8px", fontSize: "14px", fontWeight: 600, color: "#374151" }}>
                      레인 수 *
                    </label>
                    <input
                      type="number"
                      min="1"
                      value={centerFormData.laneCount}
                      onChange={(e) => setCenterFormData({ ...centerFormData, laneCount: parseInt(e.target.value) || 0 })}
                      required
                      disabled={centerFormLoading}
                      style={{
                        width: "100%",
                        padding: "10px 12px",
                        border: "1px solid #d1d5db",
                        borderRadius: "8px",
                        fontSize: "14px",
                        outline: "none",
                      }}
                    />
                  </div>
                )}
                <div style={{ display: "flex", gap: "8px", justifyContent: "flex-end", marginTop: "8px" }}>
                  <button
                    type="button"
                    onClick={() => {
                      setCenterModalOpen(false);
                      setIsEditing(false);
                    }}
                    disabled={centerFormLoading}
                    style={{
                      padding: "10px 20px",
                      border: "1px solid #d1d5db",
                      borderRadius: "8px",
                      background: "#fff",
                      color: "#374151",
                      fontSize: "14px",
                      fontWeight: 600,
                      cursor: centerFormLoading ? "not-allowed" : "pointer",
                    }}
                  >
                    취소
                  </button>
                  <button
                    type="submit"
                    disabled={centerFormLoading}
                    style={{
                      padding: "10px 20px",
                      border: "none",
                      borderRadius: "8px",
                      background: centerFormLoading ? "#9ca3af" : "#3b82f6",
                      color: "#fff",
                      fontSize: "14px",
                      fontWeight: 600,
                      cursor: centerFormLoading ? "not-allowed" : "pointer",
                    }}
                  >
                    {centerFormLoading ? "저장 중..." : isEditing ? "수정" : "등록"}
                  </button>
                </div>
              </form>
            </div>
          </div>,
          document.body
        )
      )}

      {/* 레인 추가 모달 */}
      {laneModalOpen && typeof window !== "undefined" && center && (
        createPortal(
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
              zIndex: 10000,
              padding: "20px",
            }}
            onClick={(e) => {
              if (e.target === e.currentTarget) {
                setLaneModalOpen(false);
              }
            }}
          >
            <div
              ref={laneModalRef}
              style={{
                backgroundColor: "#fff",
                borderRadius: "16px",
                width: "100%",
                maxWidth: "400px",
                padding: "24px",
                boxShadow: "0 20px 60px rgba(0, 0, 0, 0.3)",
              }}
              onClick={(e) => e.stopPropagation()}
            >
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "20px" }}>
                <h3 style={{ margin: 0, fontSize: "20px", fontWeight: 600, color: "#111827" }}>레인 추가</h3>
                <button
                  onClick={() => setLaneModalOpen(false)}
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
              <div style={{ display: "grid", gap: "16px" }}>
                <div>
                  <label style={{ display: "block", marginBottom: "8px", fontSize: "14px", fontWeight: 600, color: "#374151" }}>
                    레인 번호 *
                  </label>
                  <input
                    type="number"
                    min="1"
                    value={newLaneNumber}
                    onChange={(e) => setNewLaneNumber(parseInt(e.target.value) || 1)}
                    required
                    disabled={laneFormLoading}
                    style={{
                      width: "100%",
                      padding: "10px 12px",
                      border: "1px solid #d1d5db",
                      borderRadius: "8px",
                      fontSize: "14px",
                      outline: "none",
                    }}
                  />
                </div>
                <div style={{ display: "flex", gap: "8px", justifyContent: "flex-end", marginTop: "8px" }}>
                  <button
                    type="button"
                    onClick={() => setLaneModalOpen(false)}
                    disabled={laneFormLoading}
                    style={{
                      padding: "10px 20px",
                      border: "1px solid #d1d5db",
                      borderRadius: "8px",
                      background: "#fff",
                      color: "#374151",
                      fontSize: "14px",
                      fontWeight: 600,
                      cursor: laneFormLoading ? "not-allowed" : "pointer",
                    }}
                  >
                    취소
                  </button>
                  <button
                    onClick={async () => {
                      if (!center) return;
                      setLaneFormLoading(true);
                      setError(null);
                      try {
                        await staffApi.createLane({ laneNumber: newLaneNumber });
                        setLaneModalOpen(false);
                        setNewLaneNumber(1);
                        await loadLanes();
                      } catch (err) {
                        setError(err instanceof Error ? err.message : "레인 추가에 실패했습니다.");
                      } finally {
                        setLaneFormLoading(false);
                      }
                    }}
                    disabled={laneFormLoading}
                    style={{
                      padding: "10px 20px",
                      border: "none",
                      borderRadius: "8px",
                      background: laneFormLoading ? "#9ca3af" : "#10b981",
                      color: "#fff",
                      fontSize: "14px",
                      fontWeight: 600,
                      cursor: laneFormLoading ? "not-allowed" : "pointer",
                    }}
                  >
                    {laneFormLoading ? "추가 중..." : "추가"}
                  </button>
                </div>
              </div>
            </div>
          </div>,
          document.body
        )
      )}
    </div>
  );
}
