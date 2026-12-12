# 2F 圓樓西側香氛試香室｜獨立候選

基準為 [正式 v0.15.21：920c766](https://github.com/Trina0224/palais-crepuscule/commit/920c766ef5f642ce806836fa0996990fa5baddae)，另疊入 [417e124 西側珠寶藝廊](https://github.com/Trina0224/palais-crepuscule/commit/417e124ad41bddce33fd8424c6d7dfb9ba246cf1) 的**試件網格**檢查共同動線。兩個店面均未在正式站開放，正式 2F 人物仍只能到接收區。

- **位置與保護：**西側極角 187.5°（珠寶候選 150°），Y=6.00 m。用實際 v0.15.21 的接收扇區承踩舊地面，不加樓板、不擴 90° 扇區或改既有安全端欄；沒有穿一號樓外殼、空橋或飯店連接。公共帶半徑 7.50–9.70 m，徑向往外走到香氛門洞。
- **用途：**一間 3.80 × 2.87 m 示意試香室，實門洞 1.80 × 2.42 m，兩側做四瓶香氛試聞臺和軟座，保留 1.50 × 1.50 m 轉身區，訪客可停在櫃臺前及座椅前，再原路回到珠寶入口方向。不宣稱已能坐下、開瓶或靠窗看景。
- **在兩區同時裝入時實測：**3,254 組地面和 2.10 m 淨空測點；0.26 m 半徑的人形佔位行經 448 個小步長取樣（往返，每步小於 0.08 m）。實際櫃臺、椅座、背牆、臨時塞住門洞、移除承踩板、走出扇區及正式舊路線終點是負對照。衡量為幾何取樣，不是生產走路控制或手機驗收。
- **交接：**整合者可取 `buildWestFragranceAtelier2F(T,receiver)`，先驗證接收區到珠寶門口和 187.5° 分岔的同一模式，保留 1F↔2F 原步行、罩住實體碰撞、從香氛室原路返回。掛到場景就看得見不等於可走，不可將整個扇區甚至整圈放行。

```sh
git fetch origin 920c766ef5f642ce806836fa0996990fa5baddae 417e124ad41bddce33fd8424c6d7dfb9ba246cf1
npm ci
node --test tests/retail-fragrance-west-2f.test.mjs tests/retail-stair-1f-2f.test.mjs tests/retail-arrival-1f.test.mjs
```
