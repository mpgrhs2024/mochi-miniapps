/* 저녁거리: 재료 35가지와 그릇 그림. 모두 코드로 그린 SVG라서 바깥 파일이 없다.
   재료 그림은 48×48 칸에 맞춰 그렸고, 그릇 그림 안에 그대로 다시 쓴다. */
var BOARDS = [
  ["채소", "green", ["양파", "대파", "감자", "당근", "애호박", "양배추", "김치", "콩나물", "시금치", "무", "버섯", "가지", "오이", "토마토", "깻잎"]],
  ["고기와 달걀", "red", ["달걀", "두부", "돼지고기", "소고기", "닭고기", "참치캔", "햄", "어묵", "치즈", "만두"]],
  ["해산물", "blue", ["오징어", "새우", "고등어", "바지락", "미역"]],
  ["밥과 면", "yellow", ["찬밥", "라면", "소면", "파스타면", "떡"]]
];

var FOOD = {
  "양파": '<circle cx="24" cy="24" r="20" fill="#C98A3F"/><circle cx="24" cy="24" r="18" fill="#FCF9EE"/><g fill="none" stroke="#C3D59B" stroke-width="1.7"><circle cx="24" cy="24" r="14.3"/><circle cx="24" cy="24" r="10.4"/></g><path d="M19 17.5c-4 4-4 9 0 13 2-4 2-9 0-13zM28 17c-4 5-4 9 0 14 5-4 5-10 0-14z" fill="none" stroke="#B4CB86" stroke-width="1.7"/>',
  "대파": '<g transform="rotate(-42 24 24)"><path d="M-1 19h22v9H-1c-2-3-2-6 0-9z" fill="#FDFCF2"/><path d="M17 19h12v9H17z" fill="#CBE3A4"/><path d="M27 19h10l12-6-6 8 7 2-7 3 6 7-12-5H27z" fill="#4B9447"/><path d="M29 23.5h15" stroke="#7FBC6B" stroke-width="1.8"/><path d="M-2 21l-5-2M-2 23.5h-6M-2 26l-5 2" stroke="#E5DEC4" stroke-width="1.6" stroke-linecap="round"/></g><circle cx="35" cy="36" r="8" fill="#6BAA54"/><circle cx="35" cy="36" r="5.8" fill="#EFF6D8"/><circle cx="35" cy="36" r="3" fill="#A6CF83"/>',
  "감자": '<path d="M8 18C12 6 30 4 39 13c8 9 4 23-8 28C18 45 3 35 8 18z" fill="#A5763F"/><path d="M11 19C15 9 30 8 37 15c6 8 3 19-7 23-11 3-23-5-19-19z" fill="#F5DF9F"/><path d="M15 20c3-6 10-8 16-7" fill="none" stroke="#FFF2C9" stroke-width="2.6" stroke-linecap="round"/><g fill="#D9B868"><circle cx="21" cy="28" r="1.4"/><circle cx="31" cy="24" r="1.2"/><circle cx="27" cy="33" r="1.2"/></g>',
  "당근": '<path d="M15 16C11 11 6 12 3 7c6-1 9 0 12 4-1-4 0-7 4-10 2 5 2 9 0 13z" fill="#4B9447"/><path d="M13 16c4-5 12-4 14 2 3 9 9 17 17 26-11-5-20-9-28-14-6-4-7-10-3-14z" fill="#EE8226"/><path d="M17 17c3-2 6-1 7 2 3 8 7 14 12 20" fill="none" stroke="#FBB165" stroke-width="2.6" stroke-linecap="round"/><path d="M15 25l5-3M22 32l5-3M30 37l3-3" stroke="#C9640F" stroke-width="1.8" stroke-linecap="round"/>',
  "애호박": '<g transform="rotate(-24 22 19)"><rect x="1" y="9" width="40" height="17" rx="8.5" fill="#79AE47"/><path d="M6 14h30M6 20h28" stroke="#B4D77F" stroke-width="2" stroke-linecap="round"/><path d="M41 15h5v5h-5z" fill="#4B7F33"/></g><circle cx="31" cy="32" r="13" fill="#6BA043"/><circle cx="31" cy="32" r="11" fill="#F3F5CE"/><g fill="#D3DC92"><ellipse cx="31" cy="26" rx="1.6" ry="2.8"/><ellipse cx="31" cy="38" rx="1.6" ry="2.8"/><ellipse cx="25" cy="32" rx="2.8" ry="1.6"/><ellipse cx="37" cy="32" rx="2.8" ry="1.6"/></g>',
  "양배추": '<path d="M24 3c13 0 22 9 22 21S37 45 24 45 2 36 2 24 11 3 24 3z" fill="#6FAA4E"/><path d="M6 13C2 24 6 37 17 43c-1-9-1-20 3-29-5-3-10-4-14-1zM42 13c4 11 0 24-11 30 1-9 1-20-3-29 5-3 10-4 14-1z" fill="#A9D480"/><path d="M24 6c9 5 13 13 12 22-1 8-6 14-12 16-6-2-11-8-12-16C11 19 15 11 24 6z" fill="#DDF0B8"/><path d="M24 44V14M24 34l-8-8M24 34l8-8M24 25l-6-7M24 25l6-7" fill="none" stroke="#FFFFF8" stroke-width="2.8" stroke-linecap="round"/><path d="M9 18c0 7 1 13 5 19M39 18c0 7-1 13-5 19" fill="none" stroke="#E6F4CC" stroke-width="2" stroke-linecap="round"/>',
  "김치": '<path d="M4 32C5 17 19 6 41 6c5 9 0 23-10 30-10 6-24 7-27-4z" fill="#CF3A25"/><path d="M34 6c5-1 9 0 11 1 1 6-1 12-4 17-2-6-4-12-7-18z" fill="#7B9C3A"/><path d="M7 33c6-10 14-17 26-21-6 9-12 18-20 25-3 0-5-1-6-4z" fill="#FBE8CE"/><path d="M11 32c6-7 11-12 18-16M16 33c5-6 9-10 13-15" fill="none" stroke="#E8694C" stroke-width="2" stroke-linecap="round"/><path d="M22 36c6-4 12-10 15-18" fill="none" stroke="#EE7A55" stroke-width="2.6" stroke-linecap="round"/><g fill="#8F1D12"><circle cx="17" cy="26" r="1.2"/><circle cx="25" cy="29" r="1.2"/><circle cx="33" cy="22" r="1.2"/><circle cx="29" cy="12" r="1.1"/></g>',
  "콩나물": '<g fill="none" stroke="#E2DABD" stroke-width="5" stroke-linecap="round"><path d="M13 14c3 11-8 17-5 29"/><path d="M27 11c-2 12 7 19 0 33"/><path d="M39 17c-5 8 4 16-3 25"/></g><g fill="none" stroke="#FFFEF6" stroke-width="3" stroke-linecap="round"><path d="M13 14c3 11-8 17-5 29"/><path d="M27 11c-2 12 7 19 0 33"/><path d="M39 17c-5 8 4 16-3 25"/></g><g fill="#F2C230"><ellipse cx="12" cy="11" rx="7" ry="5" transform="rotate(-20 12 11)"/><ellipse cx="27" cy="8" rx="7" ry="5" transform="rotate(12 27 8)"/><ellipse cx="40" cy="14" rx="6" ry="4.6" transform="rotate(30 40 14)"/></g><path d="M7 13l10-4M20.5 6.5l13 3M35 11l10 6" stroke="#B98A12" stroke-width="1.5" stroke-linecap="round"/>',
  "시금치": '<path d="M24 40C9 35 5 18 13 4c11 6 15 21 11 36z" fill="#3D8C41"/><path d="M24 40c-3-15 3-29 13-35 7 13 2 30-13 35z" fill="#2C7436"/><path d="M24 41C12 42 3 34 2 22c12 0 20 8 22 19z" fill="#56A551"/><path d="M24 41c12 1 21-7 22-19-12 0-20 8-22 19z" fill="#479746"/><path d="M24 40C22 28 19 18 14 9M24 40c1-12 5-23 11-30M24 41C18 35 13 30 6 26M24 41c6-6 11-11 18-15" fill="none" stroke="#B7DE9C" stroke-width="1.6" stroke-linecap="round"/><path d="M20 39h8l-2 7h-4z" fill="#D65F79"/>',
  "무": '<path d="M18 11C15 6 16 3 14 0M24 9c0-4 1-6 1-9M30 11c1-4 4-6 7-9" fill="none" stroke="#4B9447" stroke-width="3.6" stroke-linecap="round"/><path d="M9 17c5-9 24-10 30-1 5 10-1 21-9 26-4 3-8 3-12 0C10 37 4 26 9 17z" fill="#E4E4D3"/><path d="M11 18c5-8 21-9 26-1 4 9-1 19-8 23-3 2-6 2-9 0C13 35 7 26 11 18z" fill="#FEFEF9"/><path d="M9 17c5-9 24-10 30-1 1 2 1 4 1 6-9-5-22-5-32 1 0-2 0-4 1-6z" fill="#9CC96D"/><path d="M15 29l7 1M27 33l6-1" stroke="#D9D9C6" stroke-width="1.8" stroke-linecap="round"/>',
  "버섯": '<path d="M3 25C3 12 13 5 24 5s21 7 21 20c0 4-3 5-7 5H10c-4 0-7-1-7-5z" fill="#A9764A"/><path d="M8 24C9 15 16 10 24 10s15 5 16 14z" fill="#F7EAD3"/><path d="M8 24h32v4H8z" fill="#7B4F2F"/><path d="M18 26h12c-1 6 0 10 3 15-5 4-13 4-18 0 3-5 4-9 3-15z" fill="#FDF6E7"/><path d="M27 29c0 5 1 8 3 11" fill="none" stroke="#E2D1B3" stroke-width="2" stroke-linecap="round"/>',
  "가지": '<path d="M12 12c6-5 13-2 16 5 4 9 9 11 14 17 5 7 0 14-9 12C18 43 4 24 12 12z" fill="#55327F"/><path d="M18 16c3 9 9 17 19 24" fill="none" stroke="#9A78C4" stroke-width="3.4" stroke-linecap="round"/><path d="M7 3c4-2 6 1 7 4 5-1 10 1 13 6-5-1-8 0-10 3-2-2-4-3-6-1 0 3-1 5-3 7-4-6-5-13-1-19z" fill="#4B9447"/>',
  "오이": '<g><circle cx="30" cy="18" r="15" fill="#2C7436"/><circle cx="30" cy="18" r="12.8" fill="#D7ECAE"/><circle cx="30" cy="18" r="8.6" fill="#F0F8D9"/></g><circle cx="17" cy="30" r="15" fill="#1F6130"/><circle cx="17" cy="30" r="13.2" fill="#CFE8A2"/><circle cx="17" cy="30" r="9" fill="#F0F8D9"/><g fill="#B4D683"><ellipse cx="17" cy="24.5" rx="1.7" ry="3"/><ellipse cx="17" cy="24.5" rx="1.7" ry="3" transform="rotate(60 17 30)"/><ellipse cx="17" cy="24.5" rx="1.7" ry="3" transform="rotate(120 17 30)"/><ellipse cx="17" cy="24.5" rx="1.7" ry="3" transform="rotate(180 17 30)"/><ellipse cx="17" cy="24.5" rx="1.7" ry="3" transform="rotate(240 17 30)"/><ellipse cx="17" cy="24.5" rx="1.7" ry="3" transform="rotate(300 17 30)"/></g>',
  "토마토": '<circle cx="24" cy="24" r="20.5" fill="#C92B20"/><circle cx="24" cy="24" r="18" fill="#F0644A"/><g fill="#C93A26"><path d="M22 22C13 22 9 18 12 13c4-4 10-2 10 9z"/><path d="M26 22c9 0 13-4 10-9-4-4-10-2-10 9z"/><path d="M22 26c-9 0-13 4-10 9 4 4 10 2 10-9z"/><path d="M26 26c9 0 13 4 10 9-4 4-10 2-10-9z"/></g><g fill="#FFDF94"><circle cx="15.5" cy="15.5" r="1.6"/><circle cx="19" cy="18.5" r="1.6"/><circle cx="32.5" cy="15.5" r="1.6"/><circle cx="29" cy="18.5" r="1.6"/><circle cx="15.5" cy="32.5" r="1.6"/><circle cx="19" cy="29.5" r="1.6"/><circle cx="32.5" cy="32.5" r="1.6"/><circle cx="29" cy="29.5" r="1.6"/></g>',
  "깻잎": '<path d="M24 1c2 3 6 3 8 6 3 1 4 4 7 6 1 3 4 5 4 9 0 3 1 6-2 9-1 3-4 4-6 6-3 1-5 3-8 4l-3 6-3-6c-3-1-5-3-8-4-2-2-5-3-6-6-3-3-2-6-2-9 0-4 3-6 4-9 3-2 4-5 7-6 2-3 6-3 8-6z" fill="#357F3B"/><path d="M24 7v36M24 16l-9-5M24 16l9-5M24 24L10 18M24 24l14-6M24 32l-13-4M24 32l13-4" fill="none" stroke="#9ACB7E" stroke-width="1.7" stroke-linecap="round"/>',

  "달걀": '<path d="M24 3c10 0 17 13 17 24 0 10-7 17-17 17S7 37 7 27C7 16 14 3 24 3z" fill="#DAD3C3"/><path d="M24 5c9 0 15 12 15 22 0 9-6 15-15 15S9 36 9 27C9 17 15 5 24 5z" fill="#FFFFFF"/><circle cx="24" cy="28" r="9.5" fill="#F4AC1F"/><circle cx="21" cy="25" r="2.8" fill="#FFDB85"/>',
  "두부": '<path d="M4 18l9-9h31l-9 9z" fill="#FFFFFF"/><path d="M4 18h31v22H4z" fill="#F7EFE0"/><path d="M35 18l9-9v21l-9 10z" fill="#D3C5AB"/><path d="M8 23v12M12 23v12" stroke="#E6D9C0" stroke-width="1.6" stroke-linecap="round"/>',
  "돼지고기": '<path d="M4 13c10-7 30-7 40 0 2 8 2 15-1 23-9 6-29 6-38 0-3-8-3-15-1-23z" fill="#E9807F"/><path d="M4 20c11 5 29 5 41 0M3.5 28c12 5 29 5 41 0" fill="none" stroke="#FFF0EA" stroke-width="4.2"/><path d="M4 33c11 6 29 6 40 0l-1 4c-9 6-29 6-38 0z" fill="#D9A071"/><path d="M10 13c8-3 20-3 28 0" fill="none" stroke="#F6A9A6" stroke-width="2.4" stroke-linecap="round"/>',
  "소고기": '<path d="M6 12C16 1 35 4 42 14c6 9 1 22-9 28-7 4-13 0-18-5C6 31-1 21 6 12z" fill="#FBE7D8"/><path d="M10 14c8-8 23-6 28 2 5 8 1 17-7 21-5 3-9-1-14-5C10 27 5 21 10 14z" fill="#AE2A35"/><path d="M14 18c5-3 9 1 13-3M16 25c5-2 8 3 14-1M25 33c3-2 6-1 9-5M31 12c-1 4 3 5 4 9" fill="none" stroke="#F1AFA6" stroke-width="2.2" stroke-linecap="round"/>',
  "닭고기": '<path d="M16 32l-7 6c-4-2-7 1-6 4 0 2 2 2 3 2 0 2 2 4 4 3 3-1 3-4 2-6l7-6z" fill="#FFF7EA"/><path d="M17 7C27-1 44 5 45 19c0 12-11 18-20 16-4-1-7 2-9 4l-7-7c2-2 5-5 4-9-1-6-1-12 4-16z" fill="#EDA672"/><path d="M19 10c7-6 20-2 22 8" fill="none" stroke="#FBD3AE" stroke-width="3.6" stroke-linecap="round"/><path d="M17 24c1 4 4 7 8 8" fill="none" stroke="#D08750" stroke-width="2.2" stroke-linecap="round"/>',
  "참치캔": '<path d="M4 16v17c0 6 9 10 20 10s20-4 20-10V16z" fill="#A9B5BD"/><path d="M4 20v11c0 6 9 10 20 10s20-4 20-10V20c0 6-9 10-20 10S4 26 4 20z" fill="#27609E"/><ellipse cx="24" cy="16" rx="20" ry="10" fill="#F2F5F6"/><ellipse cx="24" cy="16" rx="16.5" ry="7.4" fill="#D9917A"/><path d="M13 15c4-2 7 1 11-1s7 1 11-1M15 19c4-2 6 1 9-1s6 1 9-1" fill="none" stroke="#F6CDB9" stroke-width="2" stroke-linecap="round"/><path d="M17 35c3-3 8-3 11 0l4-2.5v5L28 35c-3 3-8 3-11 0z" fill="#FFFFFF"/>',
  "햄": '<rect x="13" y="5" width="32" height="26" rx="7" fill="#CF7470"/><rect x="3" y="14" width="34" height="28" rx="7" fill="#E48A86"/><rect x="5" y="16" width="30" height="24" rx="5.5" fill="#F5AFA7"/><g fill="#FCDCD5"><circle cx="13" cy="23" r="1.7"/><circle cx="23" cy="21" r="1.5"/><circle cx="29" cy="28" r="1.7"/><circle cx="17" cy="32" r="1.5"/><circle cx="25" cy="35" r="1.5"/></g>',
  "어묵": '<path d="M24 1v46" stroke="#A67A42" stroke-width="3" stroke-linecap="round"/><path d="M11 9h25c7 0 7 10 0 10H12c-7 0-7 10 0 10h24c7 0 7 10 0 10H12" fill="none" stroke="#C48E3F" stroke-width="8.4" stroke-linecap="round"/><path d="M11 8.5h25c7 0 7 10 0 10H12c-7 0-7 10 0 10h24c7 0 7 10 0 10H12" fill="none" stroke="#F0C67F" stroke-width="5.6" stroke-linecap="round"/>',
  "치즈": '<path d="M5 6h38v28l-10 9H5z" fill="#F7C62F"/><path d="M43 34H33v9z" fill="#C98F12"/><path d="M9 10h30" stroke="#FFE48C" stroke-width="2.6" stroke-linecap="round"/><g fill="#DDA31C"><circle cx="16" cy="20" r="4"/><circle cx="30" cy="25" r="3"/><circle cx="19" cy="34" r="2.6"/><circle cx="33" cy="15" r="2"/></g>',
  "만두": '<path d="M2 33C2 17 12 8 24 8s22 9 22 25c-6 9-38 9-44 0z" fill="#E1CDA8"/><path d="M4 32C5 18 13 10 24 10s19 8 20 22c-6 7-34 7-40 0z" fill="#FCF5E6"/><path d="M8 21c3 1 5 4 5 8M15 14c3 2 4 6 4 10M24 11v11M33 14c-3 2-4 6-4 10M40 21c-3 1-5 4-5 8" fill="none" stroke="#D4BC90" stroke-width="2.2" stroke-linecap="round"/>',

  "오징어": '<g fill="none" stroke="#E7A6A6" stroke-width="4" stroke-linecap="round"><path d="M17 28c0 7-4 9-6 15"/><path d="M21.5 29c0 7-2 10-2 16"/><path d="M26.5 29c0 7 2 10 2 16"/><path d="M31 28c0 7 4 9 6 15"/></g><path d="M24 1C14 3 7 10 6 18l10-1M24 1c10 2 17 9 18 17l-10-1" fill="#D98C90"/><path d="M24 1c8 6 11 15 10 27-6 4-14 4-20 0C13 16 16 7 24 1z" fill="#F8D3D0"/><path d="M21 9c-3 4-4 9-4 14" fill="none" stroke="#FFF0EE" stroke-width="2.6" stroke-linecap="round"/><circle cx="19.5" cy="26" r="1.9" fill="#2B2F33"/><circle cx="28.5" cy="26" r="1.9" fill="#2B2F33"/>',
  "새우": '<path d="M30 40l12-5-2 6 5 5-12 1z" fill="#C94E2B"/><path d="M37 8C22 1 5 10 5 26c0 11 11 17 26 17l1-9c-9 0-15-3-15-9 0-8 9-11 19-8 5-2 5-7 1-9z" fill="#F0855C"/><path d="M36 9C22 4 9 12 9 26" fill="none" stroke="#FBBB97" stroke-width="3" stroke-linecap="round"/><path d="M7 19l11 3M7 32l11-4M17 41l5-8M16 9l6 7" stroke="#C94E2B" stroke-width="2" stroke-linecap="round"/><path d="M39 11c4 1 6 4 6 8M38 15c2 2 3 4 3 7" fill="none" stroke="#C94E2B" stroke-width="1.8" stroke-linecap="round"/><circle cx="33" cy="12" r="1.9" fill="#2B2F33"/>',
  "고등어": '<path d="M1 25C8 12 25 10 36 21l11-9c-3 8-3 18 0 26l-11-9C25 40 8 38 1 25z" fill="#EAF0F4"/><path d="M1 25C8 12 25 10 36 21l11-9c-2 4-2.6 9-2.4 13z" fill="#2E5B82"/><path d="M14 16c-1 3 2 4 1 8M20 15c-1 3 2 5 1 9M26 16c-1 3 2 4 1 8" fill="none" stroke="#14344F" stroke-width="2" stroke-linecap="round"/><path d="M12 18c3 4 3 10 0 14" fill="none" stroke="#A9BAC6" stroke-width="1.8"/><circle cx="7.5" cy="23" r="2" fill="#FFFFFF"/><circle cx="7.5" cy="23" r="1.1" fill="#14181B"/>',
  "바지락": '<path d="M2 28C3 14 13 6 24 6s21 8 22 22c-6 12-38 12-44 0z" fill="#8D693F"/><path d="M4 27C6 15 14 8 24 8s18 7 20 19c-6 9-34 9-40 0z" fill="#D8B98C"/><path d="M24 34L10 15M24 34l-7-23M24 34V9M24 34l7-23M24 34l14-19" stroke="#A98557" stroke-width="1.7" stroke-linecap="round"/><path d="M9 24c9 5 21 5 30 0M13 17c7 4 15 4 22 0" fill="none" stroke="#F3DDB9" stroke-width="2" stroke-linecap="round"/>',
  "미역": '<g fill="none" stroke-linecap="round"><path d="M11 4c9 7-6 13 2 20s-6 12 1 20" stroke="#1F4A31" stroke-width="9"/><path d="M26 3c9 8-6 14 2 21s-6 13 1 21" stroke="#2D6340" stroke-width="9"/><path d="M39 5c6 7-4 12 1 19s-4 12 0 18" stroke="#1F4A31" stroke-width="8"/><path d="M11 4c9 7-6 13 2 20s-6 12 1 20M26 3c9 8-6 14 2 21s-6 13 1 21M39 5c6 7-4 12 1 19s-4 12 0 18" stroke="#67A072" stroke-width="1.7"/></g>',

  "찬밥": '<path d="M5 23C6 8 42 8 43 23z" fill="#D9D3C4"/><path d="M7 23C9 10 39 10 41 23z" fill="#FFFFFF"/><path d="M14 18l3-1M21 14l3 1M28 17l3-1M34 20l2-2M20 20l3 0M27 21l3-1" stroke="#D5CDBA" stroke-width="1.8" stroke-linecap="round"/><path d="M3 22h42c0 12-7 19-14 20v3H17v-3C10 41 3 34 3 22z" fill="#2F639B"/><path d="M4 27h40" stroke="#FFFFFF" stroke-width="2"/>',
  "라면": '<rect x="4" y="5" width="40" height="38" rx="8" fill="#B9801E"/><rect x="5.5" y="6" width="37" height="35" rx="7" fill="#F3C95A"/><path d="M9 13c3-5 6 5 10 0s6 5 10 0 6 5 10 0M9 20c3-5 6 5 10 0s6 5 10 0 6 5 10 0M9 27c3-5 6 5 10 0s6 5 10 0 6 5 10 0M9 34c3-5 6 5 10 0s6 5 10 0 6 5 10 0" fill="none" stroke="#C78A1E" stroke-width="2.4" stroke-linecap="round"/>',
  "소면": '<path d="M12 2h24l-3 21 3 23H12l3-23z" fill="#CDC3A8"/><path d="M14 2h20l-3 21 3 23H14l3-23z" fill="#FFFDF5"/><path d="M19 3l1 20-1 22M24 3v42M29 3l-1 20 1 22" fill="none" stroke="#DDD3BA" stroke-width="1.5"/><path d="M14.5 19h19v9h-19z" fill="#C92B20"/><path d="M14.5 23.5h19" stroke="#F0A79E" stroke-width="1.4"/>',
  "파스타면": '<g fill="none" stroke-linecap="round"><path d="M5 8l38 32M10 4l28 40M17 2l14 44M24 1v46M31 2L17 46M38 4L10 44M43 8L5 40" stroke="#B4730F" stroke-width="3.8"/><path d="M5 8l38 32M10 4l28 40M17 2l14 44M24 1v46M31 2L17 46M38 4L10 44M43 8L5 40" stroke="#F0B541" stroke-width="2"/></g><path d="M16 20h16v8H16z" fill="#7A2E1D"/><path d="M16 24h16" stroke="#C97A5E" stroke-width="1.4"/>',
  "떡": '<g transform="rotate(-20 24 24)"><rect x="3" y="4" width="38" height="13" rx="6.5" fill="#CFC5B0"/><rect x="3" y="3" width="38" height="12" rx="6" fill="#FFFFFF"/><ellipse cx="37" cy="9" rx="4" ry="6" fill="#EFE8DA"/><rect x="9" y="18" width="38" height="13" rx="6.5" fill="#CFC5B0"/><rect x="9" y="17" width="38" height="12" rx="6" fill="#FFFFFF"/><ellipse cx="43" cy="23" rx="4" ry="6" fill="#EFE8DA"/><rect x="2" y="32" width="38" height="13" rx="6.5" fill="#CFC5B0"/><rect x="2" y="31" width="38" height="12" rx="6" fill="#FFFFFF"/><ellipse cx="36" cy="37" rx="4" ry="6" fill="#EFE8DA"/></g>'
};

/* 그릇 그림: 위에서 내려다본 냄비, 팬, 접시에 재료를 얹는다. 200×200 칸 */
var POT = (function () {
  "use strict";
  function ring(r, color, extra) { return '<circle cx="100" cy="100" r="' + r + '" fill="' + color + '"' + (extra || "") + "/>"; }
  var PLACE = {
    1: [[100, 100, -8, 108]],
    2: [[72, 86, -14, 78], [130, 116, 12, 78]],
    3: [[70, 74, -14, 68], [134, 84, 14, 68], [96, 137, -5, 68]],
    4: [[68, 70, -14, 60], [131, 68, 12, 60], [136, 130, -8, 60], [72, 134, 10, 60]],
    5: [[100, 56, -6, 52], [146, 90, 14, 52], [128, 142, -10, 52], [72, 142, 12, 52], [54, 90, -16, 52]]
  };
  var under = "";
  function items(names, squeeze) {
    var at = PLACE[Math.min(names.length, 5)] || [];
    return under + names.slice(0, 5).map(function (n, i) {
      var p = at[i], s = p[3] * squeeze / 48, x = 100 + (p[0] - 100) * squeeze, y = 100 + (p[1] - 100) * squeeze;
      return '<g transform="translate(' + x.toFixed(1) + " " + y.toFixed(1) + ") rotate(" + p[2] + ") scale(" + s.toFixed(3) + ') translate(-24 -24)">' + FOOD[n] + "</g>";
    }).join("");
  }
  function onion() {
    return [[58, 122], [104, 98], [150, 62], [92, 40], [160, 112], [112, 166], [44, 96]].map(function (p) {
      return '<circle cx="' + p[0] + '" cy="' + p[1] + '" r="4.6" fill="#4B9447"/><circle cx="' + p[0] + '" cy="' + p[1] + '" r="2.2" fill="#DDF0B8"/>';
    }).join("");
  }
  function pan() {
    return '<path d="M156 156l32 32" stroke="#6B757C" stroke-width="25" stroke-linecap="round"/><path d="M156 156l32 32" stroke="#1B1F22" stroke-width="20" stroke-linecap="round"/><path d="M172 172l15 15" stroke="#59636A" stroke-width="5" stroke-linecap="round"/>' +
      ring(91, "#6B757C") + ring(88.5, "#1B1F22") + ring(83, "#4A535A") + ring(77, "#343B40");
  }
  function strands(color, edge) {
    var d = "M34 88c18-26 42 14 66-8s40-26 66 2M32 108c22-24 44 16 68-4s44-18 68 2M38 128c20-20 40 14 62-2s42-16 62 0M50 146c16-14 32 10 50 0s34-10 50-2M46 68c18-20 36 12 54-6s32-18 54 0M66 48c12-10 24 8 36 0s24-6 32 2";
    return '<g fill="none" stroke-linecap="round"><path d="' + d + '" stroke="' + edge + '" stroke-width="13"/><path d="' + d + '" stroke="' + color + '" stroke-width="9"/></g>';
  }
  function soup(m) {
    if (m.hot) return "#D2432A";
    if (m.names.indexOf("토마토") >= 0) return "#DC5F43";
    return /된장/.test(m.season) ? "#C79B57" : "#EBDDAE";
  }

  /* m: { kind, hot, season, base: 찬밥이나 면 이름, names: 얹을 재료, green: 대파를 뿌릴지 } */
  return function (m) {
    var k = m.kind, body;
    under = m.green ? onion() : "";
    if (k === "국물") body = ring(94, "#2B211D") + ring(86, "#5A463C") + ring(76, "#1E1613") + ring(73, soup(m)) +
      '<path d="M44 78c10-22 30-34 54-36M156 122c-8 20-26 32-48 35" fill="none" stroke="#FFFFFF" stroke-opacity=".34" stroke-width="5" stroke-linecap="round"/>' + items(m.names, .92);
    else if (k === "볶음") body = pan() + items(m.names, 1);
    else if (k === "전") body = pan() + '<path d="M100 32c22-3 44 8 58 27 13 18 12 47 0 66-13 21-36 33-60 32-25 0-47-14-58-35-10-20-8-45 5-64 13-17 33-24 55-26z" fill="#C98A2B"/><path d="M100 39c20-2 39 7 51 24 11 16 10 41 0 58-11 18-31 28-52 27-22 0-41-12-51-30-8-18-7-39 4-55 11-15 29-22 48-24z" fill="#F0C160"/>' + items(m.names, .74);
    else if (k === "조림" || k === "찜") body = '<rect x="0" y="80" width="30" height="40" rx="10" fill="#A97A17"/><rect x="170" y="80" width="30" height="40" rx="10" fill="#A97A17"/>' + ring(86, "#C6921F") + ring(80, "#F4CB58") + ring(72, "#A97A17") + ring(70, m.hot ? "#B4351D" : k === "찜" ? "#E9DDBB" : "#7C4826") + items(m.names, .9);
    else if (k === "밥") body = ring(94, "#1F4C7A") + ring(88, "#FFFFFF") + ring(80, "#2F639B") + ring(74, "#FFFDF6") +
      '<g stroke="#D9D1BD" stroke-width="3" stroke-linecap="round"><path d="M50 74l6-3M92 38l7 1M150 72l3 6M160 104l-1 7M146 142l-5 5M98 164l7 0M50 136l5 4M36 106l1 6M104 92l6-3M88 108l5 4M118 112l6-2M68 54l5-4"/></g>' + items(m.names, .88);
    else if (k === "면") body = ring(94, "#2F5E52") + ring(88, "#7FB3A3") + ring(76, m.hot || m.names.indexOf("토마토") >= 0 ? "#D2432A" : m.base === "파스타면" ? "#F6E7C4" : "#EBDDAE") +
      (m.base === "소면" ? strands("#FFFBEF", "#D8CBA8") : strands("#F6CF66", "#C08A22")) + items(m.names, .8);
    else if (k === "구이") body = ring(95, "#AEB9C0") + ring(93, "#FFFFFF") + '<circle cx="100" cy="100" r="70" fill="#F3F6F7" stroke="#CDD6DB" stroke-width="2.5"/>' + items(m.names, .98);
    else body = ring(94, "#8E9BA3") + ring(89, "#E6ECEF") + ring(78, "#B9C5CC") + ring(74, "#D3DCE1") + items(m.names, .94);
    return '<svg viewBox="0 0 200 200" width="200" height="200" aria-hidden="true">' + body + "</svg>";
  };
})();
