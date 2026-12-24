# NOSTOS: Đường về Ithaca

Game 2D pixel boss rush kiểu soul-like, chạy trên trình duyệt PC và điện thoại. Phaser 4, TypeScript, Vite.

Năm boss: Enyalios (Sparta khổng lồ), Polyphemus, Anubis, Thor, Poseidon. Mỗi boss mở màn với ít nhất 5 chiêu; mất mỗi 25% máu (75/50/25%) thì có chiêu mới hoặc chiêu cũ được nâng cấp. Thắng một boss thì chọn 1 trong 3 ân huệ.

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

Điện thoại: kéo ở nửa trái màn hình để đi, nút bấm bên phải; chơi được cả ngang lẫn dọc. Tay cầm chuẩn cũng dùng được. Lóe trắng: đỡ, parry hoặc lăn. Lóe đỏ: chỉ né được.

## GitHub Pages

`.github/workflows/pages.yml` chạy test, build và đưa `dist` lên Pages mỗi lần push vào `main`. Bật một lần: Settings → Pages → Source: **GitHub Actions**.

## Cấu trúc

- `src/sim/`: luật chơi thuần TypeScript, không phụ thuộc Phaser. `bosses.ts` chứa toàn bộ đòn đánh dưới dạng dữ liệu; thêm boss bắt đầu từ đây.
- `src/view/`: vẽ, tư thế (`pose.ts`), âm thanh tổng hợp (`audio.ts`).
- `src/touch.ts`: điều khiển cảm ứng.
- `art/`: script Python vẽ toàn bộ sprite và nền; không đọc ảnh nào. Nhân vật chính là lưới ký tự trong `hero.py`, dựa theo thiết kế gốc.
- `tests/`: test luật chơi và bot cân bằng.

Font VT323 dùng giấy phép SIL OFL.
