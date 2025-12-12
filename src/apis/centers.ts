import axiosInstance from "./axiosClient";

// API 경로 상수
const PATHS = {
  searchCenters: "/user-api/centers",
  getCenterById: (centerId: string | number) => `/user-api/centers/${centerId}`,
  getFavorites: "/user-api/favorites",
  addFavorite: (centerId: string | number) => `/user-api/centers/${centerId}/favorites`,
  removeFavorite: (centerId: string | number) => `/user-api/centers/${centerId}/favorites`,
  getNote: (centerId: string | number) => `/user-api/centers/${centerId}/notes`,
  saveNote: (centerId: string | number) => `/user-api/centers/${centerId}/notes`,
  getNotes: "/user-api/notes", // 메모 리스트 조회
  // 대기열 관련
  registerQueue: (centerId: string | number) => `/user-api/centers/${centerId}/queues`,
  getCenterQueueStatus: (centerId: string | number) => `/user-api/centers/${centerId}/queues/status`,
  getMyQueue: "/user-api/queues/my",
  cancelQueue: (centerId: string | number) => `/user-api/centers/${centerId}/queues`,
  // 레인 조회
  getCenterLanes: (centerId: string | number) => `/user-api/centers/${centerId}/lanes`,
};

// 볼링장 검색 요청 DTO
export type BowlingCenterSearchDto = {
  keyword?: string; // 검색 키워드
  page?: number; // 페이지 번호 (1부터 시작)
  size?: number; // 페이지 크기
  sort?: string;
  type?: string;
  name?: string;
  state?: string;
  city?: string;
  district?: string;
};

// 볼링장 응답 VO (실제 API 응답 구조)
export type BowlingCenterVo = {
  id: number;
  name: string;
  state: string;
  city: string;
  district: string;
  detailAddress: string;
  telNumber?: string;
  laneCount?: number;
  createdAt: string; // date-time
  updatedAt: string; // date-time
  isMyFavorite?: boolean;
  myNote?: string | null;
};

// 즐겨찾기 응답 VO
export type FavoriteCenterVo = {
  id: number;
  name: string;
  state: string;
  city: string;
  district: string;
  detailAddress: string;
  telNumber: string;
  laneCount: number;
  createdAt: string; // date-time
  updatedAt: string; // date-time
  isMyFavorite: boolean;
  myNote: string;
};

// 페이지네이션 정보
export type Pageable = {
  pageNumber: number;
  pageSize: number;
  sort: {
    empty: boolean;
    sorted: boolean;
    unsorted: boolean;
  };
  offset: number;
  paged: boolean;
  unpaged: boolean;
};

// 볼링장 목록 데이터
export type BowlingCenterListData = {
  content: BowlingCenterVo[];
  pageable: Pageable;
  totalElements: number;
  totalPages: number;
  last: boolean;
  size: number;
  number: number;
  sort: {
    empty: boolean;
    sorted: boolean;
    unsorted: boolean;
  };
  numberOfElements: number;
  first: boolean;
  empty: boolean;
};

// API 응답 래퍼 (실제 API 응답 구조)
export type ApiResponse<T> = {
  success: boolean;
  statusCode: number;
  timestamp: string;
  data: T;
};

// 볼링장 목록 응답 타입
export type BowlingCenterListResponse = ApiResponse<BowlingCenterListData>;

// 즐겨찾기 목록 데이터 (페이지네이션 구조)
export type FavoriteCenterListData = {
  content: FavoriteCenterVo[];
  pageable: Pageable;
  totalElements: number;
  totalPages: number;
  last: boolean;
  size: number;
  number: number;
  sort: {
    empty: boolean;
    sorted: boolean;
    unsorted: boolean;
  };
  numberOfElements: number;
  first: boolean;
  empty: boolean;
};

// 즐겨찾기 목록 응답 타입
export type FavoriteCenterListResponse = ApiResponse<FavoriteCenterListData>;

// 레인 상태 타입 (대문자)
export type UserLaneStatus = "NORMAL" | "ERROR" | "CLOSED";

// 사용자용 레인 응답 VO
export type UserLaneVo = {
  id: number;
  centerId: number;
  laneNumber: number;
  status: UserLaneStatus;
  userId?: number | null; // 배정된 사용자 ID
  createdAt: string;
  updatedAt: string;
};

// 큐 항목 VO
export type QueueItemVo = {
  queueId: number;
  centerId: number;
  name: string;
  userId: number;
  peopleCount: number;
  status: string;
  createdAt: string;
  queueNumber: number;
};

// 센터 큐 조회 응답
export type CenterQueuesResponse = {
  queue: QueueItemVo[];
  shouldWait: boolean;
};

// 내 대기 순번 응답 (WaitingListItem)
export type WaitingListItem = {
  queueId: number;
  centerId: number;
  name: string;
  userId: number;
  peopleCount: number;
  status: string;
  createdAt: string;
  orderNo: number;
};

// 대기 등록 요청 DTO (WaitingRegisterDto)
export type WaitingRegisterDto = {
  peopleCount: number;
};

// 대기 등록 응답 (WaitingQueueVo)
export type WaitingQueueVo = {
  id: number;
  user: UserVo;
  center: BowlingCenterVo;
  peopleCount: number;
  orderNo: number;
  status: string;
  createdAt: string;
  statusDesc?: string;
};

// 볼링장 대기 상태 응답 (WaitingStatusDto)
export type WaitingStatusDto = {
  waitingTeam: number;
  didRegister: boolean;
  shouldWait: boolean;
};

// UserVo 타입 (기존에 없을 수 있으므로 추가)
export type UserVo = {
  id: number;
  account: string;
  name: string;
  nickname: string;
  phoneNumber: string;
  createdAt: string;
  updatedAt: string;
};

// 메모 항목 VO (API 응답 구조)
export type CenterNoteVo = {
  id: number;
  center: BowlingCenterVo;
  content: string;
  createdAt: string;
  updatedAt: string;
};

// 메모 항목 VO (내부 사용용 - center 객체를 평탄화)
export type NoteItemVo = {
  id: number;
  centerId: number;
  centerName?: string;
  content: string;
  createdAt: string;
  updatedAt: string;
  center?: BowlingCenterVo; // 원본 center 객체도 보관
};

// 메모 리스트 응답 (페이지네이션 또는 배열)
export type NotesListResponse = ApiResponse<CenterNoteVo[] | { content: CenterNoteVo[] }>;

export const centerApi = {
  // 볼링장 검색
  searchCenters: (params?: BowlingCenterSearchDto) =>
    axiosInstance.get<BowlingCenterListResponse>(PATHS.searchCenters, {
      params,
    }),

  // 특정 볼링장 조회
  getCenterById: (centerId: string | number) =>
    axiosInstance.get<BowlingCenterVo>(PATHS.getCenterById(centerId)),

  // 즐겨찾기 목록 조회 (페이지네이션 구조)
  getFavorites: () => axiosInstance.get<FavoriteCenterListResponse>(PATHS.getFavorites),

  // 즐겨찾기 추가
  addFavorite: (centerId: string | number) =>
    axiosInstance.post(PATHS.addFavorite(centerId)),

  // 즐겨찾기 삭제
  removeFavorite: (centerId: string | number) =>
    axiosInstance.delete(PATHS.removeFavorite(centerId)),

  // 노트 조회
  getNote: (centerId: string | number) =>
    axiosInstance.get<ApiResponse<{ content?: string; myNote?: string }>>(PATHS.getNote(centerId)),

  // 노트 생성 (POST)
  createNote: (centerId: string | number, note: string) =>
    axiosInstance.post<ApiResponse<void>>(PATHS.saveNote(centerId), { 
      centerId: typeof centerId === 'string' ? parseInt(centerId, 10) : centerId,
      content: note 
    }),

  // 노트 수정 (PUT)
  saveNote: (centerId: string | number, note: string) =>
    axiosInstance.put<ApiResponse<void>>(PATHS.saveNote(centerId), { 
      centerId: typeof centerId === 'string' ? parseInt(centerId, 10) : centerId,
      content: note 
    }),

  // 노트 삭제 (DELETE)
  deleteNote: (centerId: string | number) =>
    axiosInstance.delete<ApiResponse<void>>(PATHS.saveNote(centerId)),

  // 대기 등록
  registerQueue: (centerId: string | number, data: WaitingRegisterDto) =>
    axiosInstance.post<ApiResponse<WaitingQueueVo>>(PATHS.registerQueue(centerId), data),

  // 볼링장 대기 상태 조회
  getCenterQueueStatus: (centerId: string | number) =>
    axiosInstance.get<ApiResponse<WaitingStatusDto>>(PATHS.getCenterQueueStatus(centerId)),

  // 내 대기 순번 조회
  getMyQueue: () =>
    axiosInstance.get<ApiResponse<WaitingListItem>>(PATHS.getMyQueue),

  // 대기 취소
  cancelQueue: (centerId: string | number) =>
    axiosInstance.delete<ApiResponse<void>>(PATHS.cancelQueue(centerId)),

  // 센터의 레인 조회
  getCenterLanes: (centerId: string | number) =>
    axiosInstance.get<ApiResponse<UserLaneVo[]>>(PATHS.getCenterLanes(centerId)),

  // 메모 리스트 조회
  getNotes: () =>
    axiosInstance.get<NotesListResponse>(PATHS.getNotes),
};
