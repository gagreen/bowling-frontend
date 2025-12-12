"use client";

import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { centerApi, NoteItemVo } from "../apis/centers";
import { useAuth } from "../contexts/AuthContext";

interface NotesListModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export function NotesListModal({ isOpen, onClose }: NotesListModalProps) {
  const { isAuthenticated } = useAuth();
  const [notes, setNotes] = useState<NoteItemVo[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const modalRef = useRef<HTMLDivElement>(null);
  const [editingNote, setEditingNote] = useState<NoteItemVo | null>(null);
  const [editContent, setEditContent] = useState("");
  const [isEditModalOpen, setIsEditModalOpen] = useState(false);
  const [deletingNoteId, setDeletingNoteId] = useState<number | null>(null);
  const [isDeleteConfirmOpen, setIsDeleteConfirmOpen] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);

  // 메모 리스트 로드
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
    if (isOpen && isAuthenticated) {
      loadNotes();
    }
  }, [isOpen, isAuthenticated]);

  // ESC 키로 모달 닫기
  useEffect(() => {
    const handleEscape = (e: KeyboardEvent) => {
      if (e.key === "Escape" && isOpen) {
        if (isEditModalOpen) {
          handleCancelEdit();
        } else if (isDeleteConfirmOpen) {
          handleCancelDelete();
        } else {
          onClose();
        }
      }
    };
    if (isOpen) {
      window.addEventListener("keydown", handleEscape);
    }
    return () => {
      window.removeEventListener("keydown", handleEscape);
    };
  }, [isOpen, onClose, isEditModalOpen, isDeleteConfirmOpen]);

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

  if (!isOpen) return null;

  return createPortal(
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
        zIndex: 10003,
        padding: "20px",
      }}
      onClick={(e) => {
        if (e.target === e.currentTarget) {
          onClose();
        }
      }}
    >
      <div
        ref={modalRef}
        style={{
          backgroundColor: "#fff",
          borderRadius: "16px",
          width: "100%",
          maxWidth: "800px",
          maxHeight: "90vh",
          display: "flex",
          flexDirection: "column",
          boxShadow: "0 20px 60px rgba(0, 0, 0, 0.3)",
          overflow: "hidden",
        }}
        onClick={(e) => e.stopPropagation()}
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
            센터 메모 목록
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
          >
            ×
          </button>
        </div>

        {/* 콘텐츠 */}
        <div style={{ flex: 1, overflow: "auto", padding: "24px" }}>
          {/* 에러 메시지 */}
          {error && (
            <div
              style={{
                padding: "12px",
                marginBottom: "16px",
                backgroundColor: "#fef2f2",
                color: "#dc2626",
                borderRadius: "8px",
                fontSize: "14px",
              }}
            >
              {error}
            </div>
          )}

          {/* 로그인 필요 메시지 */}
          {!isAuthenticated && (
            <div
              style={{
                padding: "16px",
                backgroundColor: "#fef3c7",
                borderRadius: "8px",
                color: "#92400e",
                textAlign: "center",
              }}
            >
              로그인이 필요합니다.
            </div>
          )}

          {/* 메모 리스트 */}
          {isAuthenticated && (
            <>
              {loading ? (
                <div style={{ textAlign: "center", padding: "40px", color: "#6b7280" }}>
                  메모를 불러오는 중...
                </div>
              ) : notes.length > 0 ? (
                <div style={{ display: "grid", gap: "16px" }}>
                  {notes.map((note) => (
                    <div
                      key={note.id}
                      style={{
                        padding: "16px",
                        border: "1px solid #e5e7eb",
                        borderRadius: "8px",
                        backgroundColor: "#f9fafb",
                      }}
                    >
                      <div
                        style={{
                          display: "flex",
                          justifyContent: "space-between",
                          alignItems: "flex-start",
                          marginBottom: "8px",
                        }}
                      >
                        <div>
                          <div
                            style={{
                              fontSize: "16px",
                              fontWeight: 600,
                              color: "#111827",
                              marginBottom: "4px",
                            }}
                          >
                            {note.centerName || `센터 ID: ${note.centerId}`}
                          </div>
                          <div style={{ fontSize: "12px", color: "#6b7280" }}>
                            작성일: {new Date(note.createdAt).toLocaleString("ko-KR")}
                            {note.updatedAt !== note.createdAt && (
                              <span style={{ marginLeft: "8px" }}>
                                (수정: {new Date(note.updatedAt).toLocaleString("ko-KR")})
                              </span>
                            )}
                          </div>
                        </div>
                      </div>
                      <div
                        style={{
                          fontSize: "14px",
                          color: "#374151",
                          lineHeight: "1.6",
                          whiteSpace: "pre-wrap",
                          wordBreak: "break-word",
                          marginBottom: "12px",
                        }}
                      >
                        {note.content}
                      </div>
                      <div
                        style={{
                          display: "flex",
                          gap: "8px",
                          justifyContent: "flex-end",
                        }}
                      >
                        <button
                          onClick={(e) => handleEditClick(e, note)}
                          style={{
                            padding: "6px 12px",
                            background: "#28a745",
                            color: "white",
                            border: "none",
                            borderRadius: "6px",
                            cursor: "pointer",
                            fontSize: "14px",
                            fontWeight: 500,
                            transition: "background 0.2s",
                          }}
                          onMouseOver={(e) => {
                            e.currentTarget.style.background = "#218838";
                          }}
                          onMouseOut={(e) => {
                            e.currentTarget.style.background = "#28a745";
                          }}
                        >
                          수정
                        </button>
                        <button
                          onClick={(e) => handleDeleteClick(e, note.id)}
                          style={{
                            padding: "6px 12px",
                            background: "#dc3545",
                            color: "white",
                            border: "none",
                            borderRadius: "6px",
                            cursor: "pointer",
                            fontSize: "14px",
                            fontWeight: 500,
                            transition: "background 0.2s",
                          }}
                          onMouseOver={(e) => {
                            e.currentTarget.style.background = "#c82333";
                          }}
                          onMouseOut={(e) => {
                            e.currentTarget.style.background = "#dc3545";
                          }}
                        >
                          삭제
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <div style={{ textAlign: "center", padding: "40px", color: "#6b7280" }}>
                  작성한 메모가 없습니다.
                </div>
              )}
            </>
          )}
        </div>
      </div>

      {/* 메모 수정 모달 */}
      {isEditModalOpen && editingNote && (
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
            zIndex: 10004,
            padding: "20px",
          }}
          onClick={handleCancelEdit}
        >
          <div
            style={{
              backgroundColor: "#fff",
              borderRadius: "12px",
              width: "100%",
              maxWidth: "600px",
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
              <h2 style={{ margin: 0, fontSize: "20px", fontWeight: 700, color: "#111827" }}>
                메모 수정
              </h2>
              <button
                onClick={handleCancelEdit}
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
            <div style={{ marginBottom: "20px" }}>
              <textarea
                value={editContent}
                onChange={(e) => setEditContent(e.target.value)}
                placeholder="메모 내용을 입력하세요"
                disabled={isSaving}
                style={{
                  width: "100%",
                  minHeight: "150px",
                  padding: "12px",
                  border: "1px solid #ddd",
                  borderRadius: "6px",
                  fontSize: "14px",
                  fontFamily: "inherit",
                  resize: "vertical",
                  boxSizing: "border-box",
                }}
              />
            </div>
            <div
              style={{
                display: "flex",
                gap: "12px",
                justifyContent: "flex-end",
              }}
            >
              <button
                onClick={handleCancelEdit}
                disabled={isSaving}
                style={{
                  padding: "10px 20px",
                  background: "#6c757d",
                  color: "white",
                  border: "none",
                  borderRadius: "6px",
                  cursor: isSaving ? "not-allowed" : "pointer",
                  fontSize: "14px",
                  fontWeight: 500,
                  opacity: isSaving ? 0.6 : 1,
                }}
              >
                취소
              </button>
              <button
                onClick={handleSaveEdit}
                disabled={isSaving}
                style={{
                  padding: "10px 20px",
                  background: "#007bff",
                  color: "white",
                  border: "none",
                  borderRadius: "6px",
                  cursor: isSaving ? "not-allowed" : "pointer",
                  fontSize: "14px",
                  fontWeight: 500,
                  opacity: isSaving ? 0.6 : 1,
                }}
              >
                {isSaving ? "저장 중..." : "저장"}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* 삭제 확인 모달 */}
      {isDeleteConfirmOpen && deletingNoteId && (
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
            zIndex: 10004,
            padding: "20px",
          }}
          onClick={handleCancelDelete}
        >
          <div
            style={{
              backgroundColor: "#fff",
              borderRadius: "12px",
              width: "100%",
              maxWidth: "400px",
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
              <h2 style={{ margin: 0, fontSize: "20px", fontWeight: 700, color: "#111827" }}>
                메모 삭제
              </h2>
              <button
                onClick={handleCancelDelete}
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
            <div
              style={{
                marginBottom: "20px",
                color: "#374151",
                lineHeight: "1.6",
              }}
            >
              정말로 이 메모를 삭제하시겠습니까? 이 작업은 되돌릴 수 없습니다.
            </div>
            <div
              style={{
                display: "flex",
                gap: "12px",
                justifyContent: "flex-end",
              }}
            >
              <button
                onClick={handleCancelDelete}
                disabled={isDeleting}
                style={{
                  padding: "10px 20px",
                  background: "#6c757d",
                  color: "white",
                  border: "none",
                  borderRadius: "6px",
                  cursor: isDeleting ? "not-allowed" : "pointer",
                  fontSize: "14px",
                  fontWeight: 500,
                  opacity: isDeleting ? 0.6 : 1,
                }}
              >
                취소
              </button>
              <button
                onClick={handleConfirmDelete}
                disabled={isDeleting}
                style={{
                  padding: "10px 20px",
                  background: "#dc3545",
                  color: "white",
                  border: "none",
                  borderRadius: "6px",
                  cursor: isDeleting ? "not-allowed" : "pointer",
                  fontSize: "14px",
                  fontWeight: 500,
                  opacity: isDeleting ? 0.6 : 1,
                }}
              >
                {isDeleting ? "삭제 중..." : "삭제"}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>,
    document.body
  );
}
