"use client";

import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import {
  BowlingCenterSearchDto,
  BowlingCenterVo,
  FavoriteCenterVo,
  centerApi,
} from "../apis/centers";
import { useAuth } from "../contexts/AuthContext";

interface BowlingCenterSearchModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSelect: (center: BowlingCenterVo) => void;
  initialTab?: "search" | "favorites";
}

type TabType = "search" | "favorites";

export function BowlingCenterSearchModal({
  isOpen,
  onClose,
  onSelect,
  initialTab = "search",
}: BowlingCenterSearchModalProps) {
  const { isAuthenticated } = useAuth();
  const [activeTab, setActiveTab] = useState<TabType>(initialTab);
  const [searchKeyword, setSearchKeyword] = useState("");
  const [centers, setCenters] = useState<BowlingCenterVo[]>([]);
  const [favorites, setFavorites] = useState<FavoriteCenterVo[]>([]);
  const [loading, setLoading] = useState(false);
  const [favoritesLoading, setFavoritesLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [selectedCenter, setSelectedCenter] = useState<BowlingCenterVo | null>(null);
  const [currentPage, setCurrentPage] = useState(1);
  const [totalPages, setTotalPages] = useState(0);
  const [totalElements, setTotalElements] = useState(0);
  const [noteModalOpen, setNoteModalOpen] = useState(false);
  const [noteCenterId, setNoteCenterId] = useState<number | null>(null);
  const [noteContent, setNoteContent] = useState("");
  const [noteLoading, setNoteLoading] = useState(false);
  const [noteExists, setNoteExists] = useState(false); // 노트 존재 여부
  const [filterModalOpen, setFilterModalOpen] = useState(false);
  const [filterState, setFilterState] = useState<string>("");
  const [filterCity, setFilterCity] = useState<string>("");
  const [filterDistrict, setFilterDistrict] = useState<string>("");
  const modalRef = useRef<HTMLDivElement>(null);
  const noteModalRef = useRef<HTMLDivElement>(null);
  const filterModalRef = useRef<HTMLDivElement>(null);

  // 즐겨찾기 목록 로드
  const loadFavorites = async () => {
    if (!isAuthenticated) return;

    setFavoritesLoading(true);
    setError(null);

    try {
      const response = await centerApi.getFavorites();
      
      console.log("즐겨찾기 API 응답:", response);
      console.log("즐겨찾기 response.data:", response.data);
      
      // API 응답 구조: { success, statusCode, timestamp, data: { content: [...], pageable, ... } }
      let favoritesData: any = response.data;
      
      // 래퍼 구조인 경우 (예: { success, statusCode, data: {...} })
      if (
        favoritesData && 
        typeof favoritesData === 'object' && 
        !Array.isArray(favoritesData) &&
        favoritesData !== null &&
        'data' in favoritesData
      ) {
        console.log("래퍼 구조 감지, data 필드 사용");
        favoritesData = favoritesData.data;
      }
      
      // 페이지네이션 구조인 경우 content 필드 확인 (예: { content: [...], pageable, ... })
      if (
        favoritesData && 
        typeof favoritesData === 'object' && 
        !Array.isArray(favoritesData) &&
        favoritesData !== null &&
        'content' in favoritesData &&
        Array.isArray(favoritesData.content)
      ) {
        console.log("페이지네이션 구조 감지, content 필드 사용");
        favoritesData = favoritesData.content;
      }
      
      console.log("최종 favoritesData:", favoritesData);
      console.log("favoritesData 타입:", typeof favoritesData, Array.isArray(favoritesData));
      
      // 배열인지 확인하고 설정
      if (Array.isArray(favoritesData)) {
        console.log("배열로 설정:", favoritesData.length, "개");
        setFavorites(favoritesData);
      } else if (favoritesData === null || favoritesData === undefined) {
        console.log("null/undefined이므로 빈 배열로 설정");
        setFavorites([]);
      } else {
        console.warn("즐겨찾기 응답이 배열이 아닙니다:", favoritesData);
        setFavorites([]);
      }
    } catch (err) {
      console.error("즐겨찾기 로드 에러:", err);
      setError(err instanceof Error ? err.message : "즐겨찾기를 불러오는 중 오류가 발생했습니다.");
      setFavorites([]); // 에러 시 빈 배열로 설정
    } finally {
      setFavoritesLoading(false);
    }
  };

  // 즐겨찾기 추가/삭제
  const toggleFavorite = async (
    center: BowlingCenterVo | FavoriteCenterVo,
    e: React.MouseEvent
  ) => {
    e.stopPropagation(); // 클릭 이벤트 전파 방지

    if (!isAuthenticated) {
      setError("로그인이 필요합니다.");
      return;
    }

    // id 사용
    const centerId = (center as BowlingCenterVo).id ?? (center as FavoriteCenterVo).id;
    if (!centerId) return;

    const isFavorite =
      (center as BowlingCenterVo).isMyFavorite ||
      (center as FavoriteCenterVo).isMyFavorite ||
      (Array.isArray(favorites) && favorites.some((fav) => fav.id === centerId));

    try {
      if (isFavorite) {
        await centerApi.removeFavorite(centerId);
        // 즐겨찾기 목록에서 제거
        setFavorites((prev) => Array.isArray(prev) ? prev.filter((fav) => fav.id !== centerId) : []);
        // 검색 결과에서도 업데이트
        setCenters((prev) =>
          prev.map((c) => {
            return c.id === centerId ? { ...c, isMyFavorite: false } : c;
          })
        );
      } else {
        await centerApi.addFavorite(centerId);
        // 즐겨찾기 목록 새로고침 (추가된 항목의 전체 정보를 받기 위해)
        await loadFavorites();
        // 검색 결과에서도 업데이트
        setCenters((prev) =>
          prev.map((c) => {
            return c.id === centerId ? { ...c, isMyFavorite: true } : c;
          })
        );
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "즐겨찾기 처리 중 오류가 발생했습니다.");
    }
  };

  // 검색 실행
  const handleSearch = async (page: number = 1) => {
    if (loading) return;

    // page가 1보다 작으면 1로 설정 (최소값 보장)
    const validPage = Math.max(1, page);

    setLoading(true);
    setError(null);

    try {
      const params: BowlingCenterSearchDto = {
        keyword: searchKeyword || undefined,
        page: validPage, // API는 1-based이므로 UI의 1-based 페이지를 그대로 전달
        size: 10,
        state: filterState || undefined,
        city: filterCity || undefined,
        district: filterDistrict || undefined,
      };

      const response = await centerApi.searchCenters(params);
      // 실제 API 응답 구조: { success, statusCode, timestamp, data: { content, totalElements, ... } }
      const responseData = response.data.data; // ApiResponse<BowlingCenterListData>의 data
      const centersData = responseData?.content || [];
      
      // 페이지네이션 정보 저장 (유효한 page 파라미터 사용, UI는 1-based)
      setCurrentPage(validPage);
      setTotalPages(responseData?.totalPages ?? 0);
      setTotalElements(responseData?.totalElements ?? 0);
      
      // 즐겨찾기 상태와 병합 (favorites가 배열인지 확인)
      const favoriteIds = new Set(
        Array.isArray(favorites) ? favorites.map((fav) => fav.id) : []
      );
      const centersWithFavorites = centersData.map((center) => ({
        ...center,
        isMyFavorite: center.isMyFavorite ?? favoriteIds.has(center.id),
      }));
      
      setCenters(centersWithFavorites);
    } catch (err) {
      setError(err instanceof Error ? err.message : "볼링장 검색 중 오류가 발생했습니다.");
      setCenters([]);
      setCurrentPage(1);
      setTotalPages(0);
      setTotalElements(0);
    } finally {
      setLoading(false);
    }
  };

  // 특정 볼링장 상세 정보 조회 및 상세 모달 열기
  const handleCenterClick = async (centerId: string | number) => {
    try {
      const response = await centerApi.getCenterById(centerId);
      // API 응답 구조: response.data는 ApiResponse<BowlingCenterVo> 또는 BowlingCenterVo
      // 실제 응답이 ApiResponse 래퍼 구조인 경우 response.data.data 사용
      const apiResponse = response.data as any;
      const center: BowlingCenterVo = apiResponse.data || apiResponse;

      // 즐겨찾기 상태 확인
      const isFavorite = Array.isArray(favorites) && favorites.some((fav) => fav.id === centerId);
      const centerWithFavorite = { ...center, isMyFavorite: isFavorite };
      
      // 상세 모달을 열기 위해 onSelect 호출
      onSelect(centerWithFavorite);
      // 검색 모달 닫기
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : "볼링장 정보를 불러오는 중 오류가 발생했습니다.");
    }
  };

  // 볼링장 선택
  const handleSelect = () => {
    if (selectedCenter) {
      onSelect(selectedCenter);
      onClose();
      // 상태 초기화
      setSearchKeyword("");
      setCenters([]);
      setSelectedCenter(null);
      setError(null);
      setCurrentPage(1);
      setTotalPages(0);
      setTotalElements(0);
    }
  };

  // Enter 키로 검색
  const handleKeyPress = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "Enter") {
      setCurrentPage(1); // 검색 시 첫 페이지로 리셋
      handleSearch(1);
    }
  };

  // 노트 모달 열기
  const handleNoteClick = async (centerId: number, e: React.MouseEvent) => {
    e.stopPropagation();
    e.preventDefault(); // 추가: 기본 동작 방지
    if (!isAuthenticated) {
      setError("로그인이 필요합니다.");
      return;
    }

    setNoteCenterId(centerId);
    setNoteModalOpen(true);
    setNoteLoading(true);
    setNoteContent(""); // 초기화
    setNoteExists(false); // 초기화

    try {
      const response = await centerApi.getNote(centerId);
      // API 응답 구조: { success, statusCode, timestamp, data: { content } 또는 { myNote } }
      const noteData = response.data.data;
      // content 또는 myNote 필드 확인
      const note = noteData?.content || noteData?.myNote || "";
      setNoteContent(note);
      setNoteExists(!!note); // 노트가 있으면 true
    } catch (err: any) {
      // 노트가 없을 때는 404 에러일 수 있음
      if (err?.response?.status === 404) {
        // 노트가 없는 경우 - 정상적인 상황
        setNoteContent("");
        setNoteExists(false);
      } else {
        // 다른 에러인 경우
        console.error("노트 조회 에러:", err);
        setError("노트를 불러오는 중 오류가 발생했습니다.");
      }
    } finally {
      setNoteLoading(false);
    }
  };

  // 노트 저장 (생성 또는 수정)
  const handleNoteSave = async () => {
    if (!noteCenterId) return;

    setNoteLoading(true);
    try {
      // 노트가 있으면 PUT(수정), 없으면 POST(생성)
      if (noteExists) {
        await centerApi.saveNote(noteCenterId, noteContent); // PUT
      } else {
        await centerApi.createNote(noteCenterId, noteContent); // POST
      }
      
      setNoteModalOpen(false);
      setNoteCenterId(null);
      setNoteContent("");
      setNoteExists(false);

      // 즐겨찾기 목록 새로고침
      if (activeTab === "favorites") {
        await loadFavorites();
      }
      // 검색 결과에서도 노트 업데이트
      setCenters((prev) =>
        prev.map((c) => (c.id === noteCenterId ? { ...c, myNote: noteContent } : c))
      );
    } catch (err) {
      setError(err instanceof Error ? err.message : "노트 저장에 실패했습니다.");
    } finally {
      setNoteLoading(false);
    }
  };

  // 모달이 열릴 때 초기 탭 설정 및 데이터 로드
  useEffect(() => {
    if (isOpen) {
      setActiveTab(initialTab);
      if (initialTab === "favorites" && isAuthenticated) {
        loadFavorites();
      }
    }
  }, [isOpen, initialTab, isAuthenticated]);

  // 탭 변경 시 즐겨찾기 로드
  useEffect(() => {
    if (isOpen && activeTab === "favorites" && isAuthenticated) {
      loadFavorites();
    }
  }, [isOpen, activeTab, isAuthenticated]);

  // 모달 외부 클릭 시 닫기 (노트 모달이나 필터 모달이 열려있을 때는 동작하지 않음)
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      // 노트 모달이나 필터 모달이 열려있으면 메인 모달 닫기 동작을 막음
      if (noteModalOpen || filterModalOpen) return;
      
      if (modalRef.current && !modalRef.current.contains(event.target as Node)) {
        onClose();
      }
    };

    if (isOpen) {
      document.addEventListener("mousedown", handleClickOutside);
      document.body.style.overflow = "hidden"; // 스크롤 방지
    }

    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
      document.body.style.overflow = "unset";
    };
  }, [isOpen, noteModalOpen, filterModalOpen, onClose]);

  // ESC 키로 닫기
  useEffect(() => {
    const handleEscape = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        if (filterModalOpen) {
          setFilterModalOpen(false);
        } else if (noteModalOpen) {
          setNoteModalOpen(false);
          setNoteCenterId(null);
          setNoteContent("");
          setNoteExists(false);
        } else if (isOpen) {
          onClose();
        }
      }
    };

    if (isOpen || noteModalOpen || filterModalOpen) {
      window.addEventListener("keydown", handleEscape);
    }

    return () => {
      window.removeEventListener("keydown", handleEscape);
    };
  }, [isOpen, noteModalOpen, filterModalOpen, onClose]);

  if (!isOpen) return null;

  const currentList: (BowlingCenterVo | FavoriteCenterVo)[] =
    activeTab === "search" ? centers : favorites;
  const currentLoading = activeTab === "search" ? loading : favoritesLoading;

  const mainModal = typeof window !== "undefined"
    ? createPortal(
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
        >
          <div
            ref={modalRef}
            style={{
              backgroundColor: "#fff",
              borderRadius: "16px",
              width: "100%",
              maxWidth: "600px",
              maxHeight: "80vh",
              display: "flex",
              flexDirection: "column",
              boxShadow: "0 20px 60px rgba(0, 0, 0, 0.3)",
            }}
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
                볼링장 검색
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
                onMouseEnter={(e) => {
                  e.currentTarget.style.backgroundColor = "#f3f4f6";
                }}
                onMouseLeave={(e) => {
                  e.currentTarget.style.backgroundColor = "transparent";
                }}
              >
                ×
              </button>
            </div>

            {/* 탭 */}
            <div
              style={{
                display: "flex",
                borderBottom: "1px solid #e5e7eb",
                padding: "0 24px",
              }}
            >
              <button
                onClick={() => setActiveTab("search")}
                style={{
                  padding: "12px 24px",
                  border: "none",
                  background: "none",
                  fontSize: "16px",
                  fontWeight: 600,
                  cursor: "pointer",
                  color: activeTab === "search" ? "#3b82f6" : "#6b7280",
                  borderBottom: activeTab === "search" ? "2px solid #3b82f6" : "2px solid transparent",
                  marginBottom: "-1px",
                }}
              >
                검색
              </button>
              <button
                onClick={() => setActiveTab("favorites")}
                disabled={!isAuthenticated}
                style={{
                  padding: "12px 24px",
                  border: "none",
                  background: "none",
                  fontSize: "16px",
                  fontWeight: 600,
                  cursor: isAuthenticated ? "pointer" : "not-allowed",
                  color: isAuthenticated
                    ? activeTab === "favorites"
                      ? "#3b82f6"
                      : "#6b7280"
                    : "#9ca3af",
                  borderBottom:
                    activeTab === "favorites" ? "2px solid #3b82f6" : "2px solid transparent",
                  marginBottom: "-1px",
                }}
              >
                즐겨찾기
              </button>
            </div>

            {/* 검색 영역 (검색 탭일 때만 표시) */}
            {activeTab === "search" && (
              <div style={{ padding: "24px", borderBottom: "1px solid #e5e7eb" }}>
                <div style={{ display: "flex", gap: "8px" }}>
                  <input
                    type="text"
                    value={searchKeyword}
                    onChange={(e) => setSearchKeyword(e.target.value)}
                    onKeyPress={handleKeyPress}
                    placeholder="볼링장 이름 또는 주소로 검색..."
                    style={{
                      flex: 1,
                      padding: "12px 16px",
                      border: "1px solid #d1d5db",
                      borderRadius: "8px",
                      fontSize: "16px",
                      outline: "none",
                    }}
                  />
                  <button
                    onClick={(e) => {
                      e.preventDefault();
                      e.stopPropagation();
                      setFilterModalOpen(true);
                    }}
                    style={{
                      padding: "12px",
                      backgroundColor: filterState || filterCity || filterDistrict ? "#3b82f6" : "#fff",
                      color: filterState || filterCity || filterDistrict ? "#fff" : "#6b7280",
                      border: "1px solid #d1d5db",
                      borderRadius: "8px",
                      cursor: "pointer",
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "center",
                    }}
                    title="상세 검색"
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
                      <polygon points="22 3 2 3 10 12.46 10 19 14 21 14 12.46 22 3"></polygon>
                    </svg>
                  </button>
                  <button
                    onClick={(e) => {
                      e.preventDefault();
                      setCurrentPage(1); // 검색 시 첫 페이지로 리셋
                      handleSearch(1);
                    }}
                    disabled={loading}
                    style={{
                      padding: "12px 24px",
                      backgroundColor: loading ? "#9ca3af" : "#3b82f6",
                      color: "#fff",
                      border: "none",
                      borderRadius: "8px",
                      fontSize: "16px",
                      fontWeight: 600,
                      cursor: loading ? "not-allowed" : "pointer",
                    }}
                  >
                    {loading ? "검색 중..." : "검색"}
                  </button>
                </div>
                {/* 필터 적용 상태 표시 */}
                {(filterState || filterCity || filterDistrict) && (
                  <div style={{ marginTop: "8px", display: "flex", gap: "8px", flexWrap: "wrap" }}>
                    {filterState && (
                      <span
                        style={{
                          padding: "4px 8px",
                          backgroundColor: "#e0e7ff",
                          color: "#3b82f6",
                          borderRadius: "4px",
                          fontSize: "12px",
                        }}
                      >
                        {filterState}
                      </span>
                    )}
                    {filterCity && (
                      <span
                        style={{
                          padding: "4px 8px",
                          backgroundColor: "#e0e7ff",
                          color: "#3b82f6",
                          borderRadius: "4px",
                          fontSize: "12px",
                        }}
                      >
                        {filterCity}
                      </span>
                    )}
                    {filterDistrict && (
                      <span
                        style={{
                          padding: "4px 8px",
                          backgroundColor: "#e0e7ff",
                          color: "#3b82f6",
                          borderRadius: "4px",
                          fontSize: "12px",
                        }}
                      >
                        {filterDistrict}
                      </span>
                    )}
                    <button
                      onClick={(e) => {
                        e.preventDefault();
                        setFilterState("");
                        setFilterCity("");
                        setFilterDistrict("");
                        setCurrentPage(1);
                        handleSearch(1);
                      }}
                      style={{
                        padding: "4px 8px",
                        backgroundColor: "transparent",
                        color: "#6b7280",
                        border: "none",
                        borderRadius: "4px",
                        fontSize: "12px",
                        cursor: "pointer",
                        textDecoration: "underline",
                      }}
                    >
                      필터 초기화
                    </button>
                  </div>
                )}
              </div>
            )}

            {/* 에러 메시지 */}
            {error && (
              <div
                style={{
                  padding: "16px 24px",
                  backgroundColor: "#fef2f2",
                  color: "#dc2626",
                  fontSize: "14px",
                }}
              >
                {error}
              </div>
            )}

            {/* 콘텐츠 영역 */}
            <div style={{ flex: 1, overflow: "auto", padding: "24px" }}>
              {selectedCenter ? (
                // 선택된 볼링장 상세 정보
                <div>
                  <div
                    style={{
                      display: "flex",
                      justifyContent: "space-between",
                      alignItems: "center",
                      marginBottom: "16px",
                    }}
                  >
                    <h3 style={{ margin: 0, fontSize: "20px", fontWeight: 600, color: "#111827" }}>
                      {selectedCenter.name}
                    </h3>
                    <button
                      onClick={() => setSelectedCenter(null)}
                      style={{
                        padding: "6px 12px",
                        backgroundColor: "#f3f4f6",
                        border: "none",
                        borderRadius: "6px",
                        cursor: "pointer",
                        fontSize: "14px",
                        color: "#374151",
                      }}
                    >
                      목록으로
                    </button>
                  </div>
                  {selectedCenter.state && (
                    <div style={{ marginBottom: "12px" }}>
                      <strong style={{ color: "#6b7280" }}>주소: </strong>
                      <span style={{ color: "#111827" }}>
                        {[selectedCenter.state, selectedCenter.city, selectedCenter.district, selectedCenter.detailAddress]
                          .filter(Boolean)
                          .join(" ")}
                      </span>
                    </div>
                  )}
                  {selectedCenter.telNumber && (
                    <div style={{ marginBottom: "12px" }}>
                      <strong style={{ color: "#6b7280" }}>전화번호: </strong>
                      <span style={{ color: "#111827" }}>{selectedCenter.telNumber}</span>
                    </div>
                  )}
                  {selectedCenter.laneCount && (
                    <div style={{ marginBottom: "12px" }}>
                      <strong style={{ color: "#6b7280" }}>레인 수: </strong>
                      <span style={{ color: "#111827" }}>{selectedCenter.laneCount}개</span>
                    </div>
                  )}
                  {selectedCenter.myNote && (
                    <div style={{ marginBottom: "12px" }}>
                      <strong style={{ color: "#6b7280" }}>메모: </strong>
                      <span style={{ color: "#111827" }}>{selectedCenter.myNote}</span>
                    </div>
                  )}
                  <button
                    onClick={handleSelect}
                    style={{
                      width: "100%",
                      padding: "12px",
                      backgroundColor: "#10b981",
                      color: "#fff",
                      border: "none",
                      borderRadius: "8px",
                      fontSize: "16px",
                      fontWeight: 600,
                      cursor: "pointer",
                      marginTop: "16px",
                    }}
                  >
                    이 볼링장 선택
                  </button>
                </div>
              ) : currentLoading ? (
                <div style={{ textAlign: "center", padding: "40px", color: "#6b7280" }}>
                  {activeTab === "search" ? "검색 중..." : "즐겨찾기 불러오는 중..."}
                </div>
              ) : activeTab === "favorites" && !isAuthenticated ? (
                <div style={{ textAlign: "center", padding: "40px", color: "#6b7280" }}>
                  로그인이 필요합니다.
                </div>
              ) : currentList.length > 0 ? (
                // 볼링장 목록
                <div style={{ display: "flex", flexDirection: "column", gap: "12px" }}>
                  {currentList.map((center) => {
                    // 검색 결과인지 즐겨찾기 목록인지에 따라 다른 처리
                    const isFavoriteItem = activeTab === "favorites";
                    const isFavoriteCenter = activeTab === "search";
                    
                    const centerId = (center as BowlingCenterVo).id ?? (center as FavoriteCenterVo).id;
                    
                    const isFavorite =
                      isFavoriteItem ||
                      (center as BowlingCenterVo).isMyFavorite ||
                      (center as FavoriteCenterVo).isMyFavorite ||
                      (Array.isArray(favorites) && favorites.some((fav) => fav.id === centerId));

                    // 주소 표시 (state, city, district, detailAddress 조합)
                    const address = [
                      (center as BowlingCenterVo).state || (center as FavoriteCenterVo).state,
                      (center as BowlingCenterVo).city || (center as FavoriteCenterVo).city,
                      (center as BowlingCenterVo).district || (center as FavoriteCenterVo).district,
                      (center as BowlingCenterVo).detailAddress || (center as FavoriteCenterVo).detailAddress,
                    ]
                      .filter(Boolean)
                      .join(" ");

                    return (
                      <div
                        key={centerId || center.name}
                        style={{
                          padding: "16px",
                          border: "1px solid #e5e7eb",
                          borderRadius: "8px",
                          display: "flex",
                          alignItems: "center",
                          justifyContent: "space-between",
                          cursor: "pointer",
                          transition: "all 0.2s",
                        }}
                        onMouseEnter={(e) => {
                          e.currentTarget.style.backgroundColor = "#f9fafb";
                          e.currentTarget.style.borderColor = "#3b82f6";
                        }}
                        onMouseLeave={(e) => {
                          e.currentTarget.style.backgroundColor = "#fff";
                          e.currentTarget.style.borderColor = "#e5e7eb";
                        }}
                      >
                        <div
                          onClick={() => centerId && handleCenterClick(centerId)}
                          style={{ flex: 1 }}
                        >
                          <div
                            style={{
                              fontSize: "18px",
                              fontWeight: 600,
                              color: "#111827",
                              marginBottom: "4px",
                            }}
                          >
                            {center.name}
                          </div>
                          {address && (
                            <div style={{ fontSize: "14px", color: "#6b7280" }}>{address}</div>
                          )}
                          {/* 전화번호 표시 */}
                          {((center as BowlingCenterVo).telNumber || (center as FavoriteCenterVo).telNumber) && (
                            <div style={{ fontSize: "14px", color: "#6b7280", marginTop: "4px" }}>
                              전화: {(center as BowlingCenterVo).telNumber || (center as FavoriteCenterVo).telNumber}
                            </div>
                          )}
                          {/* 라인 수 표시 */}
                          {((center as BowlingCenterVo).laneCount !== undefined || (center as FavoriteCenterVo).laneCount !== undefined) && (
                            <div style={{ fontSize: "14px", color: "#6b7280", marginTop: "2px" }}>
                              레인: {(center as BowlingCenterVo).laneCount ?? (center as FavoriteCenterVo).laneCount}개
                            </div>
                          )}
                        </div>
                        {isAuthenticated && (
                          <div style={{ display: "flex", alignItems: "center", gap: "10px" }}>
                            {/* 연필 아이콘 (노트 편집) */}
                            <button
                              onClick={(e) => centerId && handleNoteClick(centerId, e)}
                              style={{
                                background: "none",
                                border: "none",
                                cursor: "pointer",
                                padding: "8px",
                                display: "flex",
                                alignItems: "center",
                                justifyContent: "center",
                                color: "#6b7280",
                              }}
                              title="노트 편집"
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
                                <path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"></path>
                                <path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"></path>
                              </svg>
                            </button>
                            {/* 별 아이콘 (즐겨찾기) */}
                            <button
                              onClick={(e) => toggleFavorite(center, e)}
                              style={{
                                background: "none",
                                border: "none",
                                cursor: "pointer",
                                padding: "8px",
                                fontSize: "24px",
                                color: isFavorite ? "#fbbf24" : "#d1d5db",
                                display: "flex",
                                alignItems: "center",
                                justifyContent: "center",
                              }}
                              title={isFavorite ? "즐겨찾기 해제" : "즐겨찾기 추가"}
                            >
                              ★
                            </button>
                          </div>
                        )}
                      </div>
                    );
                  })}
                  {/* 페이지네이션 (검색 탭일 때만) */}
                  {activeTab === "search" && totalPages > 1 && (
                    <div
                      style={{
                        display: "flex",
                        justifyContent: "center",
                        alignItems: "center",
                        gap: "8px",
                        marginTop: "20px",
                        paddingTop: "20px",
                        borderTop: "1px solid #e5e7eb",
                      }}
                    >
                      <button
                        onClick={(e) => {
                          e.preventDefault();
                          const prevPage = currentPage - 1;
                          handleSearch(prevPage);
                        }}
                        disabled={currentPage === 1 || loading}
                        style={{
                          padding: "8px 16px",
                          border: "1px solid #d1d5db",
                          borderRadius: "6px",
                          background: currentPage === 1 ? "#f3f4f6" : "#fff",
                          color: currentPage === 1 ? "#9ca3af" : "#374151",
                          cursor: currentPage === 1 ? "not-allowed" : "pointer",
                          fontSize: "14px",
                        }}
                      >
                        이전
                      </button>
                      <span style={{ fontSize: "14px", color: "#6b7280" }}>
                        {currentPage} / {totalPages} (총 {totalElements}개)
                      </span>
                      <button
                        onClick={(e) => {
                          e.preventDefault();
                          const nextPage = currentPage + 1;
                          handleSearch(nextPage);
                        }}
                        disabled={currentPage >= totalPages || loading}
                        style={{
                          padding: "8px 16px",
                          border: "1px solid #d1d5db",
                          borderRadius: "6px",
                          background: currentPage >= totalPages ? "#f3f4f6" : "#fff",
                          color: currentPage >= totalPages ? "#9ca3af" : "#374151",
                          cursor: currentPage >= totalPages ? "not-allowed" : "pointer",
                          fontSize: "14px",
                        }}
                      >
                        다음
                      </button>
                    </div>
                  )}
                </div>
              ) : activeTab === "search" && !loading && searchKeyword ? (
                <div style={{ textAlign: "center", padding: "40px", color: "#6b7280" }}>
                  검색 결과가 없습니다.
                </div>
              ) : activeTab === "search" ? (
                <div style={{ textAlign: "center", padding: "40px", color: "#6b7280" }}>
                  볼링장을 검색해주세요.
                </div>
              ) : (
                <div style={{ textAlign: "center", padding: "40px", color: "#6b7280" }}>
                  즐겨찾기한 볼링장이 없습니다.
                </div>
              )}
            </div>
          </div>
        </div>,
        document.body
      )
    : null;

  // 노트 편집 모달
  const NoteEditModal = noteModalOpen && typeof window !== "undefined" ? (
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
          zIndex: 10001,
          padding: "20px",
        }}
        onClick={(e) => {
          if (e.target === e.currentTarget) {
            setNoteModalOpen(false);
          }
        }}
      >
        <div
          ref={noteModalRef}
          style={{
            backgroundColor: "#fff",
            borderRadius: "16px",
            width: "100%",
            maxWidth: "500px",
            padding: "24px",
            boxShadow: "0 20px 60px rgba(0, 0, 0, 0.3)",
          }}
          onClick={(e) => e.stopPropagation()}
        >
          <div
            style={{
              display: "flex",
              justifyContent: "space-between",
              alignItems: "center",
              marginBottom: "20px",
            }}
          >
            <h3 style={{ margin: 0, fontSize: "20px", fontWeight: 600, color: "#111827" }}>
              노트 편집
            </h3>
            <button
              onClick={(e) => {
                e.stopPropagation();
                setNoteModalOpen(false);
                setNoteCenterId(null);
                setNoteContent("");
                setNoteExists(false);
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
          <textarea
            value={noteContent}
            onChange={(e) => setNoteContent(e.target.value)}
            placeholder="메모를 입력하세요..."
            disabled={noteLoading}
            style={{
              width: "100%",
              minHeight: "150px",
              padding: "12px",
              border: "1px solid #d1d5db",
              borderRadius: "8px",
              fontSize: "14px",
              fontFamily: "inherit",
              resize: "vertical",
              outline: "none",
            }}
          />
          <div
            style={{
              display: "flex",
              gap: "8px",
              justifyContent: "flex-end",
              marginTop: "16px",
            }}
          >
            <button
              onClick={(e) => {
                e.stopPropagation();
                setNoteModalOpen(false);
                setNoteCenterId(null);
                setNoteContent("");
                setNoteExists(false);
              }}
              disabled={noteLoading}
              style={{
                padding: "10px 20px",
                border: "1px solid #d1d5db",
                borderRadius: "8px",
                background: "#fff",
                color: "#374151",
                fontSize: "14px",
                fontWeight: 600,
                cursor: noteLoading ? "not-allowed" : "pointer",
              }}
            >
              취소
            </button>
            <button
              onClick={(e) => {
                e.stopPropagation();
                handleNoteSave();
              }}
              disabled={noteLoading}
              style={{
                padding: "10px 20px",
                border: "none",
                borderRadius: "8px",
                background: noteLoading ? "#9ca3af" : "#3b82f6",
                color: "#fff",
                fontSize: "14px",
                fontWeight: 600,
                cursor: noteLoading ? "not-allowed" : "pointer",
              }}
            >
              {noteLoading ? "저장 중..." : "저장"}
            </button>
          </div>
        </div>
      </div>,
      document.body
    )
  ) : null;

  // 필터 모달
  const FilterModal = filterModalOpen && typeof window !== "undefined" ? (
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
          zIndex: 10001,
          padding: "20px",
        }}
        onClick={(e) => {
          if (e.target === e.currentTarget) {
            setFilterModalOpen(false);
          }
        }}
      >
        <div
          ref={filterModalRef}
          style={{
            backgroundColor: "#fff",
            borderRadius: "16px",
            width: "100%",
            maxWidth: "500px",
            padding: "24px",
            boxShadow: "0 20px 60px rgba(0, 0, 0, 0.3)",
          }}
          onClick={(e) => e.stopPropagation()}
        >
          <div
            style={{
              display: "flex",
              justifyContent: "space-between",
              alignItems: "center",
              marginBottom: "20px",
            }}
          >
            <h3 style={{ margin: 0, fontSize: "20px", fontWeight: 600, color: "#111827" }}>
              상세 검색
            </h3>
            <button
              onClick={(e) => {
                e.stopPropagation();
                setFilterModalOpen(false);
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
          <div style={{ display: "flex", flexDirection: "column", gap: "16px" }}>
            <div>
              <label style={{ display: "block", marginBottom: "8px", fontSize: "14px", fontWeight: 600, color: "#374151" }}>
                시/도
              </label>
              <input
                type="text"
                value={filterState}
                onChange={(e) => {
                  setFilterState(e.target.value);
                  // 시/도 변경 시 시/군/구 초기화
                  setFilterCity("");
                  setFilterDistrict("");
                }}
                placeholder="예: 서울특별시, 경기도"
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
                시/군/구
              </label>
              <input
                type="text"
                value={filterCity}
                onChange={(e) => {
                  setFilterCity(e.target.value);
                  // 시/군/구 변경 시 동 초기화
                  setFilterDistrict("");
                }}
                placeholder="예: 강남구, 수원시"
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
                동/읍/면
              </label>
              <input
                type="text"
                value={filterDistrict}
                onChange={(e) => setFilterDistrict(e.target.value)}
                placeholder="예: 역삼동, 영통동"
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
          </div>
          <div
            style={{
              display: "flex",
              gap: "8px",
              justifyContent: "flex-end",
              marginTop: "24px",
            }}
          >
            <button
              onClick={(e) => {
                e.stopPropagation();
                setFilterState("");
                setFilterCity("");
                setFilterDistrict("");
                setFilterModalOpen(false);
              }}
              style={{
                padding: "10px 20px",
                border: "1px solid #d1d5db",
                borderRadius: "8px",
                background: "#fff",
                color: "#374151",
                fontSize: "14px",
                fontWeight: 600,
                cursor: "pointer",
              }}
            >
              초기화
            </button>
            <button
              onClick={(e) => {
                e.stopPropagation();
                setFilterModalOpen(false);
                setCurrentPage(1);
                handleSearch(1);
              }}
              style={{
                padding: "10px 20px",
                border: "none",
                borderRadius: "8px",
                background: "#3b82f6",
                color: "#fff",
                fontSize: "14px",
                fontWeight: 600,
                cursor: "pointer",
              }}
            >
              적용
            </button>
          </div>
        </div>
      </div>,
      document.body
    )
  ) : null;

  return (
    <>
      {mainModal}
      {NoteEditModal}
      {FilterModal}
    </>
  );
}
