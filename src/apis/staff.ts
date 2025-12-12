import axiosInstance from "./axiosClient";
import { BowlingCenterVo, ApiResponse, WaitingListItem } from "./centers";

// API 경로 상수
const PATHS = {
  // 센터 관리
  getMyCenter: "/staff-api/centers/me", // 배정된 볼링장 조회
  updateCenter: "/staff-api/centers/me", // 배정된 볼링장 수정
  assignCenter: "/staff-api/staffs/me/center", // 볼링장 배정
  
  // 레인 관리
  getLanes: "/staff-api/lanes", // 내 볼링장 레인 목록 조회
  createLane: "/staff-api/lanes", // 레인 추가
  updateLaneStatus: (laneId: string | number) => `/staff-api/lanes/${laneId}/status`,
  
  // 대기열 관리
  getQueues: "/staff-api/waiting/queues", // 대기열 조회
  assignLaneToQueue: "/staff-api/waiting/queues/assign", // 레인 배정
  finishLaneAssignment: "/staff-api/waiting/queues/finish", // 레인 배정 종료
  
  // 방문 통계
  getVisitStatistics: "/staff-api/visit-logs/statistics", // 배정된 볼링장 방문 통계 조회
};

// 레인 상태 타입
export type LaneStatus = "NORMAL" | "ERROR" | "CLOSED";

// 배정된 대기열 정보
export type AssignedQueueVo = {
  id: number;
  peopleCount: number;
  orderNo: number;
  status: string;
  createdAt: string;
  statusDesc: string;
};

// 레인 응답 VO
export type LaneVo = {
  id: number;
  laneNumber: number;
  status: LaneStatus;
  statusDesc?: string;
  isAssigned?: boolean; // 레인 배정 여부
  assignedQueue?: AssignedQueueVo | null; // 배정된 대기열 정보
};

// 대기열 응답 VO (WaitingListItem과 동일)
export type QueueVo = WaitingListItem;

// 레인 배정 요청 DTO
export type LaneAssignmentDto = {
  queueId: number;
  laneId: number;
};

// 레인 배정 종료 요청 DTO
export type LaneAssignmentFinishDto = {
  laneId: number;
};

// 레인 생성 요청 DTO
export type CreateLaneDto = {
  laneNumber: number;
  status?: LaneStatus; // 선택적 필드, 기본값은 NORMAL
};

// 레인 상태 변경 요청 DTO
export type LaneStatusUpdateDto = {
  status: "NORMAL" | "ERROR" | "CLOSED";
};

// 볼링장 배정 요청 DTO
export type StaffAssignCenterDto = {
  centerId: number;
};

// Staff VO (볼링장 배정 응답)
export type StaffVo = {
  id: number;
  center: BowlingCenterVo;
  account: string;
  name: string;
  phoneNumber: string;
  createdAt: string;
  updatedAt: string;
};

// 센터 VO (직원 페이지에서 사용)
export type StaffCenterVo = BowlingCenterVo;

// 센터 생성 요청 DTO (직원 페이지에서 사용 - 실제 API에는 없을 수 있음)
export type CreateCenterDto = {
  name: string;
  state: string;
  city: string;
  district: string;
  detailAddress: string;
  telNumber: string;
  laneCount: number;
};

// 센터 수정 요청 DTO (직원 페이지에서 사용 - 실제 API에는 없을 수 있음)
export type UpdateCenterDto = {
  name?: string;
  telNumber?: string;
  state?: string;
  city?: string;
  district?: string;
  detailAddress?: string;
};

// 방문 통계 관련 타입
export type VisitLogItemDto = {
  logId: number;
  centerId: number;
  centerName: string;
  visitedAt: string;
};

export type CenterVisitStatisticsDto = {
  centerId: number;
  centerName: string;
  visitCount: number;
  lastVisitedAt?: string;
};

export type VisitLogStatisticsDto = {
  totalVisits: number;
  centerId: number;
  centerName: string;
  userId?: number;
  userName?: string;
  todayVisits: number;
  thisWeekVisits: number;
  thisMonthVisits: number;
  recentVisits: VisitLogItemDto[];
  centerVisitStatistics: CenterVisitStatisticsDto[];
};

export const staffApi = {
  // 배정된 볼링장 조회
  getMyCenter: () =>
    axiosInstance.get<ApiResponse<StaffCenterVo>>(PATHS.getMyCenter),

  // 배정된 볼링장 수정
  updateCenter: (data: UpdateCenterDto) =>
    axiosInstance.put<ApiResponse<StaffCenterVo>>(PATHS.updateCenter, data),

  // 볼링장 배정
  assignCenter: (data: StaffAssignCenterDto) =>
    axiosInstance.patch<StaffVo>(PATHS.assignCenter, data),

  // 레인 목록 조회 (내 볼링장)
  getLanes: () =>
    axiosInstance.get<ApiResponse<LaneVo[]>>(PATHS.getLanes),

  // 레인 추가
  createLane: (data: CreateLaneDto) =>
    axiosInstance.post<ApiResponse<LaneVo>>(PATHS.createLane, data),

  // 레인 상태 변경
  updateLaneStatus: (laneId: string | number, data: LaneStatusUpdateDto) =>
    axiosInstance.patch<ApiResponse<LaneVo>>(PATHS.updateLaneStatus(laneId), data),

  // 대기열 조회
  getQueues: () =>
    axiosInstance.get<ApiResponse<QueueVo[]>>(PATHS.getQueues),

  // 레인 배정
  assignLaneToQueue: (data: LaneAssignmentDto) =>
    axiosInstance.post<void>(PATHS.assignLaneToQueue, data),

  // 레인 배정 종료
  finishLaneAssignment: (data: LaneAssignmentFinishDto) =>
    axiosInstance.patch<void>(PATHS.finishLaneAssignment, data),

  // 방문 통계 조회
  getVisitStatistics: () =>
    axiosInstance.get<ApiResponse<VisitLogStatisticsDto>>(PATHS.getVisitStatistics),
};
