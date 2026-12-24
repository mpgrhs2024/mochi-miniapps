// 기록. 이름은 모두 dubu:로 시작한다. 저장하기 직전에 다시 읽고, 앱을 열기만 해서는 아무것도 적지 않는다.
'use strict';
const Store = {
  ok: true, spare: {},                              // 저장이 막힌 기기에서는 켜 둔 동안만 기억한다
  read(name) {
    if (name in this.spare) return JSON.parse(this.spare[name]);
    try { const v = localStorage.getItem('dubu:' + name); return v ? JSON.parse(v) : null; } catch (e) { return null; }
  },
  write(name, value) {
    const text = JSON.stringify(value);
    try { localStorage.setItem('dubu:' + name, text); delete this.spare[name]; } catch (e) { this.spare[name] = text; this.ok = false; }
    return value;
  },
  update(name, blank, change) { const v = { ...blank, ...(this.read(name) || {}) }; change(v); return this.write(name, v); },
  push(name, item, same) {                          // 최근 20개만 둔다. 같은 것이 있으면 그 자리를 고친다
    const list = this.read(name) || [], i = list.findIndex(same); if (i >= 0) list[i] = { ...list[i], ...item }; else list.unshift(item);
    return this.write(name, list.slice(0, 20));
  },
  clear() {
    this.spare = {}; const dead = [];
    try { for (let i = 0; i < localStorage.length; i++) { const k = localStorage.key(i); if (k && k.startsWith('dubu:')) dead.push(k); } dead.forEach(k => localStorage.removeItem(k)); } catch (e) { this.ok = false; }
  },
};
const ROOM0 = { 처음: 0, 최소: null, 깸: false, 지나감: false, 도장: false };  // 처음 깰 때까지 눌린 횟수, 가장 적게 눌린 횟수
const SET0 = { 천천히: false, 왼손잡이: false, 덜움직임: false, 두부: 'plain' };
const roomRec = n => ({ ...ROOM0, ...(Store.read('room:' + n) || {}) });
const settings = () => ({ ...SET0, ...(Store.read('set') || {}) });
const allRooms = () => ROOMS.map(r => ({ n: r.n, ...roomRec(r.n) }));
const nextRoom = () => { const all = allRooms(); return (all.find(r => !r.깸 && !r.지나감) || all.find(r => !r.깸) || all[0]).n; };
const reach = () => { const all = allRooms(), i = all.findIndex(r => !r.깸 && !r.지나감); return i < 0 ? all.length : i + 1; };
const stamps = () => allRooms().filter(r => r.도장).length;
const RANK = [[12, '각 잡힌 두부'], [36, '모서리 깨진 두부'], [72, '으깬 두부'], [Infinity, '콩비지']];
const rank = sum => RANK.find(([top]) => sum <= top)[1];
