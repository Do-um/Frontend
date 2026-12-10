"use client"

import { useEffect, useRef, useState } from "react"
import { usePathname, useRouter } from "next/navigation"
import Link from "next/link"
import Image from "next/image"
import { ChevronDown, Menu, X } from "lucide-react"

import { useAdminSession } from "@/hooks/use-admin-session"
import { signOut } from "@/lib/auth"

const introLinks = [
  { href: "/", label: "소개" },
  { href: "/team", label: "운영진" },
]

const activityLinks = [
  { href: "/activities", label: "주요활동" },
  { href: "/activities/projects", label: "프로젝트" },
  { href: "/activities/study", label: "스터디" },
]

const loungeLinks = [
  { href: "/lounge/applications", label: "활동신청" },
  { href: "/bet", label: "아케이드" },
  { href: "/lounge/wall", label: "담벼락" },
]

const adminLinks = [
  { href: "/admin/applications", label: "신청 관리" },
  { href: "/admin/members", label: "회원 관리" },
  { href: "/admin/users", label: "권한 관리" },
]

type DropdownMenu = "intro" | "activities" | "lounge" | "admin"

const dropdownMenus: Record<DropdownMenu, { label: string; links: { href: string; label: string }[] }> = {
  intro: { label: "소개", links: introLinks },
  activities: { label: "활동", links: activityLinks },
  lounge: { label: "멤버 라운지", links: loungeLinks },
  admin: { label: "관리", links: adminLinks },
}

const mainLinks = [
  { href: "/recruit", label: "모집" },
  { href: "/rental", label: "대여" },
]

export function HeaderNav() {
  const router = useRouter()
  const pathname = usePathname()
  const [openMenu, setOpenMenu] = useState<DropdownMenu | null>(null)
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false)
  const [mobileOpenMenu, setMobileOpenMenu] = useState<DropdownMenu | null>(null)
  const closeTimerRef = useRef<number | null>(null)
  const { isAdmin, isDoumMember, isLoggedIn, loading: sessionLoading } = useAdminSession()

  const clearCloseTimer = () => {
    if (closeTimerRef.current !== null) {
      window.clearTimeout(closeTimerRef.current)
      closeTimerRef.current = null
    }
  }

  const handleMenuOpen = (menu: DropdownMenu) => {
    clearCloseTimer()
    setOpenMenu(menu)
  }

  const handleMenuClose = () => {
    clearCloseTimer()
    closeTimerRef.current = window.setTimeout(() => {
      setOpenMenu(null)
      closeTimerRef.current = null
    }, 120)
  }

  useEffect(() => {
    return () => {
      clearCloseTimer()
    }
  }, [])

  useEffect(() => {
    setOpenMenu(null)
    setMobileMenuOpen(false)
    setMobileOpenMenu(null)
  }, [pathname])

  const handleLogout = async () => {
    try {
      await signOut()
    } finally {
      setOpenMenu(null)
      setMobileMenuOpen(false)
      setMobileOpenMenu(null)
      router.push("/")
      router.refresh()
    }
  }

  const desktopLinkClass =
    "inline-flex h-11 items-center px-3 text-sm font-semibold leading-none text-[#18232d] transition-colors hover:text-[#47708a]"

  const mobileLinkClass =
    "flex min-h-11 items-center justify-between rounded-2xl px-4 py-3 text-sm font-semibold text-[#18232d] transition-colors hover:bg-[#f3f8fc]"

  const renderDesktopDropdown = (menu: DropdownMenu) => (
    <div
      className="relative flex h-11 items-center after:absolute after:left-0 after:top-full after:h-3 after:w-full after:content-['']"
      onMouseEnter={() => handleMenuOpen(menu)}
      onMouseLeave={handleMenuClose}
    >
      <button
        type="button"
        aria-expanded={openMenu === menu}
        onClick={() => setOpenMenu((current) => (current === menu ? null : menu))}
        className={desktopLinkClass}
      >
        {dropdownMenus[menu].label}
        <ChevronDown className={`ml-1 size-4 transition-transform ${openMenu === menu ? "rotate-180" : ""}`} />
      </button>

      {openMenu === menu ? (
        <div className="absolute left-1/2 top-full z-50 -translate-x-1/2 pt-2">
          <div className="min-w-[8.5rem] rounded-2xl border border-[#dbe7ef] bg-white/96 p-1.5 shadow-[0_18px_40px_rgba(36,64,84,0.16)]">
            {dropdownMenus[menu].links.map((item) => (
              <Link
                key={item.href}
                href={item.href}
                onClick={() => setOpenMenu(null)}
                className="flex min-h-9 items-center rounded-xl px-2.5 py-1.5 text-sm font-medium text-[#223541] transition-colors hover:bg-[#f4f9fc]"
              >
                {item.label}
              </Link>
            ))}
          </div>
        </div>
      ) : null}
    </div>
  )

  const renderMobileDropdown = (menu: DropdownMenu) => (
    <div className="rounded-[22px] bg-[#f8fbfd] p-2">
      <button
        type="button"
        onClick={() => setMobileOpenMenu((current) => (current === menu ? null : menu))}
        className="flex min-h-11 w-full items-center justify-between rounded-2xl px-4 py-3 text-left text-sm font-semibold text-[#18232d]"
      >
        <span>{dropdownMenus[menu].label}</span>
        <ChevronDown className={`size-4 transition-transform ${mobileOpenMenu === menu ? "rotate-180" : ""}`} />
      </button>
      {mobileOpenMenu === menu ? (
        <div className="space-y-1 px-1 pb-1">
          {dropdownMenus[menu].links.map((item) => (
            <Link key={item.href} href={item.href} className={mobileLinkClass}>
              {item.label}
            </Link>
          ))}
        </div>
      ) : null}
    </div>
  )

  return (
    <header className="sticky top-0 z-50 w-full border-b border-black/8 bg-white/72 px-4 py-3 backdrop-blur-md sm:px-6 lg:relative lg:top-auto lg:z-40 lg:bg-transparent lg:px-6 xl:px-8">
      <div className="mx-auto flex max-w-[1400px] items-center justify-between gap-4">
        <Link href="/" className="flex h-11 w-11 items-center justify-center transition-opacity hover:opacity-80 sm:h-12 sm:w-12">
          <Image src="/logo.png" alt="DO,UM 로고" width={45} height={45} priority />
        </Link>

        <nav className="hidden items-center gap-4 lg:flex xl:gap-6">
          {renderDesktopDropdown("intro")}
          {renderDesktopDropdown("activities")}

          {mainLinks.map((item) => (
            <Link key={item.href} href={item.href} className={desktopLinkClass}>
              {item.label}
            </Link>
          ))}

          {!sessionLoading && isDoumMember ? renderDesktopDropdown("lounge") : null}

          {sessionLoading ? (
            <span aria-hidden="true" className="inline-flex h-11 min-w-[84px] items-center justify-center rounded-full px-3 opacity-0">
              권한 관리
            </span>
          ) : isAdmin ? (
            <>
              {renderDesktopDropdown("admin")}
            </>
          ) : null}

          {sessionLoading ? (
            <span aria-hidden="true" className="inline-flex h-11 min-w-[72px] items-center justify-center rounded-full px-3 opacity-0">
              로그인
            </span>
          ) : isLoggedIn ? (
            <button type="button" onClick={handleLogout} className={desktopLinkClass}>
              로그아웃
            </button>
          ) : (
            <Link href="/login" className={desktopLinkClass}>
              로그인
            </Link>
          )}
        </nav>

        <button
          type="button"
          aria-expanded={mobileMenuOpen}
          aria-label={mobileMenuOpen ? "메뉴 닫기" : "메뉴 열기"}
          onClick={() => setMobileMenuOpen((current) => !current)}
          className="inline-flex h-11 w-11 items-center justify-center rounded-full border border-[#dbe7ef] bg-white/90 text-[#18232d] shadow-sm transition hover:bg-white lg:hidden"
        >
          {mobileMenuOpen ? <X className="size-5" /> : <Menu className="size-5" />}
        </button>
      </div>

      {mobileMenuOpen ? (
        <div className="mx-auto mt-3 max-w-[1400px] lg:hidden">
          <div className="max-h-[calc(100svh-5.75rem)] overflow-y-auto rounded-[28px] border border-[#dbe7ef] bg-white/96 p-4 shadow-[0_24px_60px_rgba(33,61,82,0.16)]">
            <div className="space-y-2">
              {renderMobileDropdown("intro")}
              {renderMobileDropdown("activities")}

              <div className="grid gap-2 sm:grid-cols-2">
                {mainLinks.map((item) => (
                  <Link key={item.href} href={item.href} className={`${mobileLinkClass} border border-[#e5edf3] bg-white`}>
                    {item.label}
                  </Link>
                ))}
              </div>

              {!sessionLoading && isDoumMember ? renderMobileDropdown("lounge") : null}
            </div>

            <div className="mt-4 border-t border-[#e5edf3] pt-4">
              <div className="grid gap-2 sm:grid-cols-2">
                {sessionLoading ? (
                  <div className="h-11 rounded-2xl bg-[#f4f7f9]" />
                ) : isAdmin ? (
                  <>
                    <div className="sm:col-span-2">{renderMobileDropdown("admin")}</div>
                  </>
                ) : null}

                {sessionLoading ? (
                  <div className="h-11 rounded-2xl bg-[#f4f7f9]" />
                ) : isLoggedIn ? (
                  <button
                    type="button"
                    onClick={handleLogout}
                    className="flex min-h-11 items-center justify-center rounded-2xl bg-[#1f2730] px-4 py-3 text-sm font-semibold text-white"
                  >
                    로그아웃
                  </button>
                ) : (
                  <Link
                    href="/login"
                    className="flex min-h-11 items-center justify-center rounded-2xl bg-[#1f2730] px-4 py-3 text-sm font-semibold text-white"
                  >
                    로그인
                  </Link>
                )}
              </div>
            </div>
          </div>
        </div>
      ) : null}
    </header>
  )
}
