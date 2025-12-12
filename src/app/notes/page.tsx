"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { centerApi, NoteItemVo, BowlingCenterVo } from "@/apis/centers";
import { CenterDetailModal } from "@/components/CenterDetailModal";
import { useAuth } from "@/contexts/AuthContext";
import styles from "./page.module.css";

export default function NotesPage() {
  const router = useRouter();
  const { isAuthenticated } = useAuth();
  const [notes, setNotes] = useState<NoteItemVo[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [selectedCenter, setSelectedCenter] = useState<BowlingCenterVo | null>(null);
  const [isDetailModalOpen, setIsDetailModalOpen] = useState(false);
  const [editingNote, setEditingNote] = useState<NoteItemVo | null>(null);
  const [editContent, setEditContent] = useState("");
  const [isEditModalOpen, setIsEditModalOpen] = useState(false);
  const [deletingNoteId, setDeletingNoteId] = useState<number | null>(null);
  const [isDeleteConfirmOpen, setIsDeleteConfirmOpen] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);

  const loadNotes = async () => {
    if (!isAuthenticated) {
      setError("로그인이 필요합니다.");
      return;
    }

    setLoading(true);
    setError(null);
    try {
      const response = await centerApi.getNotes();
      const data = response.data.data;
      
      // 페이지네이션 구조 또는 배열 구조 처리
      let notesArray: any[] = [];
  
      if (Array.isArray(data)) {
        notesArray = data;
      } else if (data && typeof data === 'object' && 'content' in data && Array.isArray(data.content)) {
        notesArray = data.content;
      }
      
      // CenterNoteVo를 NoteItemVo로 변환
      const mappedNotes: NoteItemVo[] = notesArray.map((note: any) => ({
        id: note.id,
        centerId: note.center?.id || note.centerId,
        centerName: note.center?.name || note.centerName,
        content: note.content || '',
        createdAt: note.createdAt,
        updatedAt: note.updatedAt,
        center: note.center,
      }));
      
      setNotes(mappedNotes);
    } catch (err: any) {
      if (err?.response?.status === 404) {
        setNotes([]);
      } else {
        setError(err instanceof Error ? err.message : "메모 리스트를 불러오는 중 오류가 발생했습니다.");
      }
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (isAuthenticated) {
      loadNotes();
    }
  }, [isAuthenticated]);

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

  const handleNoteClick = async (centerId: number) => {
    try {
      const response = await centerApi.getCenterById(centerId);
      // getCenterById는 ApiResponse<BowlingCenterVo>를 반환하므로 response.data.data 구조
      const center = (response.data as any).data || response.data;
      setSelectedCenter(center);
      setIsDetailModalOpen(true);
    } catch (err: any) {
      console.error("센터 정보 조회 실패:", err);
      setError("센터 정보를 불러오는데 실패했습니다.");
    }
  };

  const handleEditClick = (e: React.MouseEvent, note: NoteItemVo) => {
    e.stopPropagation();
    setEditingNote(note);
    setEditContent(note.content);
    setIsEditModalOpen(true);
  };

  const handleDeleteClick = (e: React.MouseEvent, noteId: number) => {
    e.stopPropagation();
    setDeletingNoteId(noteId);
    setIsDeleteConfirmOpen(true);
  };

  const handleSaveEdit = async () => {
    if (!editingNote || !editContent.trim()) {
      setError("메모 내용을 입력해주세요.");
      return;
    }

    setIsSaving(true);
    setError(null);
    try {
      await centerApi.saveNote(editingNote.centerId, editContent.trim());
      setIsEditModalOpen(false);
      setEditingNote(null);
      setEditContent("");
      await loadNotes();
    } catch (err: any) {
      setError(err instanceof Error ? err.message : "메모 수정 중 오류가 발생했습니다.");
    } finally {
      setIsSaving(false);
    }
  };

  const handleConfirmDelete = async () => {
    if (!deletingNoteId) return;

    const noteToDelete = notes.find((n) => n.id === deletingNoteId);
    if (!noteToDelete) return;

    setIsDeleting(true);
    setError(null);
    try {
      await centerApi.deleteNote(noteToDelete.centerId);
      setIsDeleteConfirmOpen(false);
      setDeletingNoteId(null);
      await loadNotes();
    } catch (err: any) {
      setError(err instanceof Error ? err.message : "메모 삭제 중 오류가 발생했습니다.");
    } finally {
      setIsDeleting(false);
    }
  };

  const handleCancelEdit = () => {
    setIsEditModalOpen(false);
    setEditingNote(null);
    setEditContent("");
  };

  const handleCancelDelete = () => {
    setIsDeleteConfirmOpen(false);
    setDeletingNoteId(null);
  };

  // 로그인 확인
  if (!isAuthenticated) {
    return (
      <div className={styles.container}>
        <div className={styles.errorBox}>
          <h2>로그인이 필요합니다</h2>
          <p>센터 메모를 조회하려면 먼저 로그인해주세요.</p>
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
        <h1>센터 메모 목록</h1>
        <p>볼링 센터에 작성한 메모를 조회하고 관리하세요.</p>
      </div>

      <div className={styles.content}>
        <div className={styles.actions}>
          <button
            onClick={() => router.push("/")}
            className={styles.backButton}
          >
            홈으로 돌아가기
          </button>
          <button
            onClick={loadNotes}
            className={styles.refreshButton}
          >
            새로고침
          </button>
        </div>

        {error && <div className={styles.error}>{error}</div>}

        {loading ? (
          <div className={styles.loading}>메모를 불러오는 중...</div>
        ) : notes.length === 0 ? (
          <div className={styles.empty}>
            <p>작성한 메모가 없습니다.</p>
            <button
              onClick={() => router.push("/")}
              className={styles.emptyButton}
            >
              볼링장 검색하기
            </button>
          </div>
        ) : (
          <div className={styles.notesList}>
            {notes.map((note) => (
              <div
                key={note.id}
                className={styles.noteCard}
                onClick={() => handleNoteClick(note.centerId)}
              >
                <div className={styles.noteHeader}>
                  <h3>{note.centerName || `센터 ID: ${note.centerId}`}</h3>
                  <span className={styles.noteDate}>
                    {formatDate(note.createdAt)}
                  </span>
                </div>
                {note.updatedAt !== note.createdAt && (
                  <div className={styles.noteUpdated}>
                    수정일: {formatDate(note.updatedAt)}
                  </div>
                )}
                <div className={styles.noteContent}>
                  {note.content || "(내용 없음)"}
                </div>
                <div className={styles.noteActions}>
                  <button
                    className={styles.editButton}
                    onClick={(e) => handleEditClick(e, note)}
                  >
                    수정
                  </button>
                  <button
                    className={styles.deleteButton}
                    onClick={(e) => handleDeleteClick(e, note.id)}
                  >
                    삭제
                  </button>
                </div>
                <div className={styles.viewDetail}>센터 정보 보기 →</div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* 센터 상세 정보 모달 */}
      <CenterDetailModal
        isOpen={isDetailModalOpen}
        center={selectedCenter}
        onClose={() => {
          setIsDetailModalOpen(false);
          setSelectedCenter(null);
        }}
      />

      {/* 메모 수정 모달 */}
      {isEditModalOpen && editingNote && (
        <div className={styles.modalOverlay} onClick={handleCancelEdit}>
          <div className={styles.modalContent} onClick={(e) => e.stopPropagation()}>
            <div className={styles.modalHeader}>
              <h2>메모 수정</h2>
              <button className={styles.modalCloseButton} onClick={handleCancelEdit}>
                ×
              </button>
            </div>
            <div className={styles.modalBody}>
              <textarea
                value={editContent}
                onChange={(e) => setEditContent(e.target.value)}
                placeholder="메모 내용을 입력하세요"
                disabled={isSaving}
              />
            </div>
            <div className={styles.modalFooter}>
              <button
                className={`${styles.modalButton} ${styles.modalButtonCancel}`}
                onClick={handleCancelEdit}
                disabled={isSaving}
              >
                취소
              </button>
              <button
                className={`${styles.modalButton} ${styles.modalButtonSave}`}
                onClick={handleSaveEdit}
                disabled={isSaving}
              >
                {isSaving ? "저장 중..." : "저장"}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* 삭제 확인 모달 */}
      {isDeleteConfirmOpen && deletingNoteId && (
        <div className={styles.modalOverlay} onClick={handleCancelDelete}>
          <div
            className={`${styles.modalContent} ${styles.deleteConfirmModal}`}
            onClick={(e) => e.stopPropagation()}
          >
            <div className={styles.modalHeader}>
              <h2>메모 삭제</h2>
              <button className={styles.modalCloseButton} onClick={handleCancelDelete}>
                ×
              </button>
            </div>
            <div className={styles.deleteConfirmMessage}>
              정말로 이 메모를 삭제하시겠습니까? 이 작업은 되돌릴 수 없습니다.
            </div>
            <div className={styles.deleteConfirmButtons}>
              <button
                className={`${styles.deleteConfirmButton} ${styles.deleteConfirmButtonCancel}`}
                onClick={handleCancelDelete}
                disabled={isDeleting}
              >
                취소
              </button>
              <button
                className={`${styles.deleteConfirmButton} ${styles.deleteConfirmButtonDelete}`}
                onClick={handleConfirmDelete}
                disabled={isDeleting}
              >
                {isDeleting ? "삭제 중..." : "삭제"}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
