// One small illustration per chapter. Shared outlines keep them legible at 44 px.
const pictures = [
  // 새싹
  `<path d="M23 36q3-12-2-18m2 7 6-9"/>
   <path fill="#a6d47b" d="M22 22C12 24 6 18 4 8c12-1 19 3 18 14Z"/>
   <path fill="#82bd72" d="M25 20C25 9 32 4 44 4c-1 12-8 18-19 16Z"/>
   <path d="m14 15 8 7m3-2 10-9" stroke-width="1.8"/>
   <path fill="#cf9568" d="M4 42q1-8 10-8c3-8 16-9 20 0q9 0 10 8c-12 1-28 1-40 0Z"/>
   <path d="M14 39h1m7-5h1m8 4h2" stroke-width="2.7"/>`,

  // 잡초
  `<path fill="#9ec777" d="M14 40C15 30 13 16 7 9c7 2 13 8 15 15C24 12 31 6 37 4c-5 11-6 24-6 36Z"/>
   <path fill="#74b76f" d="M12 41C11 32 7 24 3 21c7 0 14 5 17 10q0-10 5-17c3 5 4 11 4 16 4-8 10-12 16-13-5 7-9 14-9 24Z"/>
   <path fill="#c0dc7a" d="M9 42q-2-7-6-10 9 0 15 6-1-9-3-13 8 2 12 13 4-6 15-7-5 5-7 11Z"/>`,

  // 들꽃
  `<path d="M23 20q-1 12 1 23"/>
   <path fill="#87c375" d="M23 42Q10 43 8 31q12-2 15 11Zm1-2q0-12 16-13-2 13-16 13Z"/>
   <path fill="#fffdf2" d="M17 11C14 1 30-1 30 10c10-5 15 9 4 12 6 9-7 15-11 6-6 9-18 0-10-7C2 18 8 5 17 11Z"/>
   <circle fill="#ffcf58" cx="23" cy="17" r="6.1"/>
   <path stroke="#fff1ad" stroke-width="2" d="m20.6 15.2 1.5-1"/>`,

  // 녹지
  `<circle fill="#ffd16a" cx="36.5" cy="12" r="6"/>
   <path fill="#86bb79" d="M13 39q12-19 28-15 3 8 3 16Z"/>
   <path fill="#bbdf82" d="M3 40q0-7 4-12c10-1 21 4 29 12Z"/>
   <path fill="#cb9763" d="m13 32 1-15h5l1 15q-3 2-7 0Z"/>
   <path fill="#8aca7a" d="M11 24C1 24 0 14 7 11c1-10 15-11 18 0 9 5 4 16-5 13q-5 4-9 0Z"/>
   <path d="M10 15q1-3 4-4" stroke="#d6eea0" stroke-width="3"/>
   <path d="m32 30 1 2 2-3" stroke-width="1.7"/>`,

  // 모종삽
  `<g transform="rotate(44 24 24)">
     <path fill="#adc7d0" d="M12 28c0-7 6-9 12-9s12 2 12 9q0 11-12 22Q12 39 12 28Z"/>
     <path fill="#dce9ed" d="M21 11h6v14l-3 9-3-9Z"/>
     <path fill="#f4a16f" d="M18 14 17 4c0-9 14-9 14 0l-1 10q-6 3-12 0Z"/>
     <path d="M21 4v6" stroke="#ffd4a6" stroke-width="2.6"/>
     <path d="M16 28q0 5 4 10" stroke="#e1f4f5" stroke-width="3"/>
   </g>`,

  // 분무기
  `<path d="M8 10H3m6-4L6 4m3 10-4 2" stroke="#578b9e" stroke-width="2.4"/>
   <path fill="#ffc76a" d="M22 12q0 6-6 9-3 1-2-2 3-3 3-8Z"/>
   <path fill="#83c7be" d="M15 6h17q6 1 9 9l-9-1v6H22v-6l3-3H15Z"/>
   <rect fill="#ffd578" x="12.5" y="5" width="6" height="8" rx="1.6"/>
   <path fill="#a5ded9" d="M22 21h10c0 11 9 6 9 17q0 6-6 6H18q-7 0-6-7c1-7 10-8 10-16Z"/>
   <rect fill="#fbe5a1" x="20" y="17" width="14" height="6" rx="2"/>
   <path fill="#fff7dc" d="M14 32q13 2 25 0 2 3 2 7H12q0-4 2-7Z"/>`,

  // 실험용 플라스크
  `<path fill="#fdfbf3" d="M18 10h11v10l12 17q3 6-4 7H10q-7-1-4-7l12-17Z"/>
   <path fill="#bdafe7" d="M12 28c8-4 14 5 23 0l6 9q3 6-4 7H10q-7-1-4-7Z"/>
   <rect fill="#e1d8f8" x="15.5" y="6" width="16" height="6" rx="2.5"/>
   <path d="M18 17h4m-6 6h4" stroke-width="1.8"/>
   <circle fill="#f0cd87" cx="39" cy="6" r="3.4"/>
   <circle fill="#d6c0e8" cx="36.5" cy="16" r="2.4"/>
   <path stroke="#f9f4ff" d="m16 32-4 6m12 0h.2m5-4h.2" stroke-width="3"/>`,

  // 물방울과 잎
  `<path fill="#8acbeb" d="M17 4C15 10 4 20 4 28c0 17 27 17 27 0C31 20 20 8 17 4Z"/>
   <path stroke="#e7f8ff" d="M12 21q-4 6-2 10" stroke-width="3"/>
   <path fill="#8ac575" d="M21 41c-3-14 5-20 23-21-1 15-9 23-23 21Z"/>
   <path d="m18 44 17-16m-7 7 1-6" stroke-width="1.9"/>
   <path fill="#aedff4" d="M36 4c-1 3-5 6-5 9a5 5 0 0 0 10 0c0-3-4-6-5-9Z"/>`,

  // 계산기
  `<g transform="rotate(-7 24 24)">
     <rect fill="#ffd376" x="7" y="4" width="34" height="40" rx="5"/>
     <rect fill="#e3f1d6" x="12" y="9" width="24" height="10" rx="2"/>
     <path d="M31 13v2m-4-2v2" stroke-width="1.8"/>
     <g stroke-width="1.7" fill="#fffbec">
       <rect x="12" y="23" width="6" height="6" rx="1.6"/>
       <rect x="21" y="23" width="6" height="6" rx="1.6"/>
       <rect x="12" y="32" width="6" height="6" rx="1.6"/>
       <rect x="21" y="32" width="6" height="6" rx="1.6"/>
       <rect x="30" y="23" width="6" height="15" rx="1.6" fill="#fc9881"/>
     </g>
   </g>`,

  // 안전모
  `<path fill="#ffd464" d="M6 30C5 18 13 9 25 9c11 0 17 9 17 21Z"/>
   <path fill="#ffe58b" d="M23 24c0-6-2-11-4-14q3-4 9-2 4 5 4 16"/>
   <path d="M12 24q1-5 4-7" stroke="#fff3bd" stroke-width="3.2"/>
   <path fill="#edac4a" d="M4 30q15-3 38-2 3 0 3 6-10 6-25 6L4 35q-3-1 0-5Z"/>
   <path fill="#ffe589" d="M4 30q12-2 21-2l-5 6-17 1q-2-2 1-5Z"/>
   <path d="M32 33h5"/>`,

  // 구급상자
  `<path fill="#f58f82" d="M15 16V9q0-4 4-4h10q4 0 4 4v7h-5v-6h-8v6Z"/>
   <rect fill="#fff9ed" x="4" y="13" width="40" height="29" rx="5"/>
   <path fill="#f7b3a2" d="M4 24v-6q0-5 5-5h30q5 0 5 5v6Z"/>
   <path fill="#f68176" d="M20 19h8v6h6v7h-6v6h-8v-6h-6v-7h6Z"/>
   <path stroke="#fff9ed" d="M9 18h5" stroke-width="2.5"/>`,

  // 기록지
  `<g transform="rotate(6 24 24)">
     <rect fill="#d6a373" x="7" y="6" width="34" height="38" rx="4"/>
     <rect fill="#fffbee" x="11.5" y="10" width="25" height="30" rx="1" stroke-width="1.8"/>
     <path fill="#a3cccd" d="M16 13V7h4c0-6 8-6 8 0h4v6Z"/>
     <path d="m16 21 2 2 4-5m-6 13 2 2 4-5" stroke="#438051" stroke-width="2.5"/>
     <path d="M26 21h6m-6 10h6" stroke-width="2"/>
   </g>`,
];

export function chapterArt(n) {
  return `<svg xmlns="http://www.w3.org/2000/svg" width="48" height="48" viewBox="0 0 48 48" aria-hidden="true" focusable="false" fill="none" stroke="#47372b" stroke-width="2.2" stroke-linejoin="round" stroke-linecap="round">${pictures[n - 1] ?? ''}</svg>`;
}
