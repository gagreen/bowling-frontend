"use client";

import { BowlingCenterVo } from "@/apis/centers";
import { BowlingCenterSearchModal } from "@/components/BowlingCenterSearchModal";
import { CenterDetailModal } from "@/components/CenterDetailModal";
import { HeroAction } from "@/components/HeroAction";
import { NotesListModal } from "@/components/NotesListModal";
import { useState } from "react";
import styles from "./page.module.css";

type FeatureCard = {
  title: string;
  description: string;
  links: { label: string; href?: string; onClick?: () => void; tone?: "primary" | "secondary" }[];
};

const featureCards: FeatureCard[] = [
  {
    title: "볼링장 검색",
    description: "키워드로 볼링장을 찾고 상세 정보를 확인하세요.",
    links: [
      { label: "검색 페이지", onClick: () => {} },
      { label: "즐겨찾기 보기", onClick: () => {} },
    ],
  },
  {
    title: "메모",
    description: "센터에 메모를 남길 수 있습니다.",
    links: [
      { label: "센터 메모 목록", href: "/notes" },
    ],
  },
  {
    title: "대기열 참여",
    description: "센터 대기열에 참여하고 내 순번을 확인하세요.",
    links: [
      { label: "대기열 참여", href: "/queues" },
      { label: "내 대기 순번", href: "/queues/my" },
      { label: "대기 취소", href: "/queues/cancel" },
    ],
  },
  {
    title: "게임 기록",
    description: "센터별 게임 기록과 점수 상세를 조회합니다.",
    links: [
      { label: "게임 목록", href: "/games" },
      { label: "게임 등록", href: "/games/register" },
    ],
  },
];

export default function Home() {
  const [isSearchModalOpen, setIsSearchModalOpen] = useState(false);
  const [isFavoritesModalOpen, setIsFavoritesModalOpen] = useState(false);
  const [initialTab, setInitialTab] = useState<"search" | "favorites">("search");
  const [selectedCenter, setSelectedCenter] = useState<BowlingCenterVo | null>(null);
  const [isDetailModalOpen, setIsDetailModalOpen] = useState(false);
  const [isNotesModalOpen, setIsNotesModalOpen] = useState(false);

  const handleSelectCenter = (center: BowlingCenterVo) => {
    setSelectedCenter(center);
    setIsDetailModalOpen(true);
    setIsSearchModalOpen(false);
    setIsFavoritesModalOpen(false);
  };

  const handleSearchClick = () => {
    setInitialTab("search");
    setIsSearchModalOpen(true);
  };

  const handleFavoritesClick = () => {
    setInitialTab("favorites");
    setIsFavoritesModalOpen(true);
  };

  const handleNotesClick = () => {
    setIsNotesModalOpen(true);
  };

  return (
    <div className={styles.page}>
      <section className={styles.hero}>
        <div className={styles.overlay} />
        <div className={styles.heroContent}>
          <p className={styles.kicker}>Front Bowling</p>
          <h1 className={styles.title}>볼링장 서비스 홈</h1>
          <HeroAction />
        </div>
      </section>

      <section className={styles.menuSection}>
        <div className={styles.sectionHeader}>
          <h2>사용자 서비스 메뉴</h2>
        </div>
        <div className={styles.grid}>
          {featureCards.map((card) => (
            <div key={card.title} className={styles.card}>
              <h3>{card.title}</h3>
              <p className={styles.cardDesc}>{card.description}</p>
              <div className={styles.linkGroup}>
                {card.links.map((link) => {
                  if (link.onClick) {
                    // 팝업 버튼
                    const handleClick =
                      link.label === "검색 페이지"
                        ? handleSearchClick
                        : link.label === "즐겨찾기 보기"
                        ? handleFavoritesClick
                        : link.label === "센터 메모 보기"
                        ? handleNotesClick
                        : link.onClick;

                    return (
                      <button
                        key={link.label}
                        onClick={handleClick}
                        className={
                          link.tone === "primary"
                            ? `${styles.linkChip} ${styles.linkPrimary}`
                            : `${styles.linkChip} ${styles.linkSecondary}`
                        }
                        style={{
                          cursor: "pointer",
                        }}
                      >
                        {link.label}
                      </button>
                    );
                  }
                  // 일반 링크
                  return (
                    <a
                      key={link.label}
                      href={link.href}
                      className={
                        link.tone === "primary"
                          ? `${styles.linkChip} ${styles.linkPrimary}`
                          : `${styles.linkChip} ${styles.linkSecondary}`
                      }
                    >
                      {link.label}
                    </a>
                  );
                })}
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* 볼링장 검색 모달 */}
      <BowlingCenterSearchModal
        isOpen={isSearchModalOpen}
        onClose={() => setIsSearchModalOpen(false)}
        onSelect={handleSelectCenter}
        initialTab={initialTab}
      />

      {/* 즐겨찾기 모달 (검색 모달과 동일하지만 초기 탭이 favorites) */}
      {isFavoritesModalOpen && (
        <BowlingCenterSearchModal
          isOpen={isFavoritesModalOpen}
          onClose={() => setIsFavoritesModalOpen(false)}
          onSelect={handleSelectCenter}
          initialTab="favorites"
        />
      )}

      {/* 볼링장 상세 정보 모달 */}
      <CenterDetailModal
        isOpen={isDetailModalOpen}
        center={selectedCenter}
        onClose={() => {
          setIsDetailModalOpen(false);
          setSelectedCenter(null);
        }}
      />

      {/* 메모 리스트 모달 */}
      <NotesListModal
        isOpen={isNotesModalOpen}
        onClose={() => setIsNotesModalOpen(false)}
      />
    </div>
  );
}
