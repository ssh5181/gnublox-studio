import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
// 글꼴은 자체 호스팅한다 (외부 CDN 없이 동작, 인쇄 시 글꼴 누락 방지). 쓰이는 글자 범위만 내려받는다.
import 'pretendard/dist/web/variable/pretendardvariable-dynamic-subset.css'
import './index.css'
import App from './App.tsx'

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
)
