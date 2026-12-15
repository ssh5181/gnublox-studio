import type { ReactNode } from 'react'
import { JINU_SRC, type JinuPose } from './jinuAssets'

/** 지누 이미지 (포즈별 역할은 jinuAssets.ts 참고) */
export function Jinu({ pose, className = '' }: { pose: JinuPose; className?: string }) {
  return <img src={JINU_SRC[pose]} alt="" aria-hidden className={className} draggable={false} />
}

/** 웹 화면용: 지누 + 말풍선 한 줄 안내 */
export function JinuSay({ pose, children, className = '' }: { pose: JinuPose; children: ReactNode; className?: string }) {
  return (
    <div className={`flex items-center gap-3 ${className}`}>
      <Jinu pose={pose} className="h-16 w-16 shrink-0 object-contain" />
      <div className="relative min-w-0 rounded-xl border border-ui-line bg-ui-surface px-3.5 py-2 text-[13px] leading-relaxed shadow-sm before:absolute before:top-1/2 before:-left-[7px] before:h-3 before:w-3 before:-translate-y-1/2 before:rotate-45 before:border-b before:border-l before:border-ui-line before:bg-ui-surface">
        {children}
      </div>
    </div>
  )
}
