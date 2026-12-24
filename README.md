# NOSTOS: Đường về Ithaca

Game 2D pixel boss rush kiểu soul-like, chạy trên trình duyệt PC. Phaser 4, TypeScript, Vite.

Năm boss: Enyalios (Sparta khổng lồ), Polyphemus, Anubis, Thor, Poseidon. Mỗi boss có 2 giai đoạn. Thắng một boss thì chọn 1 trong 3 ân huệ.

## Chạy

```bash
npm install
npm run dev       # phát triển
npm run build     # ra một file duy nhất: dist/index.html, mở trực tiếp không cần server
npm test          # luật chiến đấu
npm run balance   # bot đánh thử, in tỉ lệ thắng từng boss
npm run art       # vẽ lại art (Python 3, numpy, scipy, Pillow)
```

## Điều khiển

| Phím | Hành động |
|---|---|
| A D | Di chuyển |
| W / Space | Nhảy |
| J / chuột trái | Đâm giáo, chuỗi 3 đòn |
| K / chuột phải | Đòn nặng |
| L / Shift | Lăn né (có khung bất tử) |
| I / S / chuột giữa | Giơ khiên; giơ đúng lúc là parry |
| E | Uống nectar |
| Esc, M | Tạm dừng, tắt tiếng |

Tay cầm chuẩn cũng dùng được. Lóe trắng: đỡ, parry hoặc lăn. Lóe đỏ: chỉ né được.

## Cấu trúc

- `src/sim/`: luật chơi thuần TypeScript, không phụ thuộc Phaser. `bosses.ts` chứa toàn bộ đòn đánh dưới dạng dữ liệu; thêm boss bắt đầu từ đây.
- `src/view/`: vẽ, tư thế (`pose.ts`), âm thanh tổng hợp (`audio.ts`).
- `art/`: script sinh sprite và nền. `art/src/hero-original.png` là ảnh nhân vật gốc.
- `tests/`: test luật chơi và bot cân bằng.

Font VT323 dùng giấy phép SIL OFL.
