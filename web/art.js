// Draw the characters in the same coordinate system so they share a face and pose.
const colours = [
  "#ffe178",
  "#bfb2ff",
  "#ffb4ce",
  "#a6dafa",
  "#bfe7aa",
  "#febb88",
  "#c8c1fb",
];
const bodies = [
  '<path fill="#ff7059" d="M107 44C73 -8 10 42 104 115Q115 124 120 115C198 34 136 1 107 44Z"/>',
  '<path fill="#fffbe9" d="M60 22h88l11 89-91 5Z"/><path d="m68 115 2 7 92-6-3-5M76 22l6 91M57 37h11M59 56h11M61 75h11M63 94h11"/>',
  '<path fill="#fff8ea" d="M83 44C74 3 130 1 121 40C154 -2 185 47 143 58C188 55 179 111 141 89C174 115 119 140 114 102C99 149 51 119 78 91C38 118 17 60 66 66C17 45 75 6 83 44Z"/><circle fill="#ffbb36" cx="107" cy="72" r="35"/>',
  '<path fill="#eeeaff" d="M58 41Q40 51 65 106Q102 126 144 101L156 42Z"/><path fill="#fff" d="M146 62Q176 42 174 69Q172 92 143 95l2-11q20-3 18-15-1-6-15 5Z"/><ellipse fill="#623529" cx="105" cy="42" rx="51" ry="9"/><path d="M88 26q-8-7-1-13M109 26q-6-10 3-19M125 25q8-7 2-13"/>',
  '<path fill="#ffc13e" d="M109 9l13 25 26-12-2 27 26 4-20 22 18 22-27 2-3 26-25-16-18 19-11-26-30 8 8-28-23-13 24-16-9-25 30 6Z"/>',
  '<rect x="61" y="18" width="93" height="102" rx="22" fill="#b9abff"/><rect x="69" y="26" width="77" height="72" rx="16" fill="#fff"/><path d="M99 109h16"/>',
  '<path fill="#fb887c" d="M52 63q0-48 53-48t58 48q0 42-48 42l-33 17 4-19q-34-9-34-40Z"/>',
];
function drawing(index) {
  return `<svg class="drawing" aria-hidden="true" viewBox="0 0 220 170" fill="none" stroke="#191923" stroke-width="3.1" stroke-linecap="round" stroke-linejoin="round">
<ellipse cx="111" cy="156" rx="65" ry="4" fill="#191923" opacity=".2" stroke="none"/>
<path d="M96 95Q99 136 75 140M121 96Q123 109 146 132" stroke-width="7"/>
<path d="M83 136q-5-1-8-4-8 3-9 9-28 12-20-6 2-7 17-1 6-4 8-10 9 0 13 10L80 151q-22 4-40-1-3-4 4-10 7 9 36 4M136 131q9-3 13-9 4 2 6 10 22-9 23 9l-33 9Z" fill="#fffdf4"/>
<path d="M42 150Q66 157 81 151M144 150l35-9 1 5-34 9Z" fill="#191923"/>
<path d="M68 72Q38 63 33 101M151 68Q189 80 187 48" stroke-width="6"/>
<path fill="#fffdf4" d="M28 93l11 3q8 3 5 9 7 13-1 14-4 0-6-7 1 17-8 11-8 0-8-8-4-6 4-15-4-6 3-7ZM177 49l17 5q6-4 1-9 13-11 6-15-3-1-8 5 9-15 2-16-4-1-10 12 3-17-4-14-4 0-4 17-13-11-12-2 2 8 11 11-4 3 1 6Z"/>
<path d="M176 43l19 3M26 101l15 3M29 123l-1-9M178 33q9 3 6 7"/>
<g transform="rotate(-9 108 70)">${bodies[index]}
<g transform="translate(${index === 3 ? "-5 8" : "0 0"})"><g fill="#191923"><ellipse cx="100" cy="62" rx="3.6" ry="9"/><ellipse cx="122" cy="62" rx="3.6" ry="9"/></g>
<path d="M94 78q17 20 34-2M91 79l5-4M125 74l6 3"/></g></g>
<path d="M36 25q2 13 12 14-11 1-12 14-1-13-12-14 11-1 12-14ZM182 98q2 9 10 11-9 1-10 11-2-10-10-11 8-2 10-11Z" fill="white"/>
<path d="M49 18l-2-8M57 21l4-9M205 54l9 4M205 46l10-2"/>
</svg>`;
}
const shuffleIcon =
  '<svg class="icon" aria-hidden="true" viewBox="0 0 24 24"><path d="M3 6h2c7 0 7 12 14 12h2m-3-3 3 3-3 3M3 18h2c2 0 3.5-1.5 5-3.5M14 9c1.5-2 3-3 5-3h2m-3-3 3 3-3 3"/></svg>';
const gridIcon =
  '<svg class="icon" aria-hidden="true" viewBox="0 0 24 24"><rect x="3" y="3" width="7" height="7" rx="1.5"/><rect x="14" y="3" width="7" height="7" rx="1.5"/><rect x="3" y="14" width="7" height="7" rx="1.5"/><rect x="14" y="14" width="7" height="7" rx="1.5"/></svg>';
