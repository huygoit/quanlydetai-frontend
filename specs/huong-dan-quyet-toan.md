# Hướng dẫn sử dụng — Luồng quyết toán kinh phí

Tài liệu dành cho **Chủ nhiệm nhiệm vụ (CNNV)**, **Phòng Khoa học & HTQT (PKH)** và **Kế hoạch – Tài chính (KH-TC)**.

---

## 1. Quyết toán là gì?

Sau khi nhiệm vụ **đạt yêu cầu** (biên bản đánh giá cuối kỳ) hoặc **đã hoàn tất giải trình**, hệ thống mở bước **quyết toán kinh phí**.

CNNV lập hồ sơ quyết toán → PKH kiểm tra → KH-TC xác nhận. Khi KH-TC xác nhận xong, nhiệm vụ chuyển sang **chờ thanh lý hợp đồng**.

---

## 2. Sơ đồ luồng

```
Đạt yêu cầu / Giải trình được Chủ tịch xác nhận
        ↓
  CNNV lập & nộp hồ sơ quyết toán
        ↓
  Chờ PKH kiểm tra  (QT_CHO_PKH)
        ↓
   ┌────┴────┐
   │         │
 Đồng ý    Trả bổ sung → CNNV sửa → nộp lại
   ↓
  Chờ KH-TC thẩm định  (QT_CHO_TC)
        ↓
   ┌────┴────┐
   │         │
 Xác nhận  Trả bổ sung → CNNV sửa → nộp lại (qua PKH)
   ↓
  Đã quyết toán → mở thanh lý
```

### Trạng thái trên màn hình

| Nhãn | Ý nghĩa |
|------|---------|
| Nháp | CNNV đang soạn, chưa nộp |
| Chờ PKH&HTQT | Đã nộp, chờ Phòng Khoa học |
| Chờ KH-TC | PKH đã chuyển, chờ kế toán |
| Cần bổ sung | Bị trả về, CNNV phải sửa và nộp lại |
| Đã quyết toán | KH-TC đã xác nhận |

---

## 3. Điều kiện mở quyết toán

Hồ sơ chỉ mở tab **Quyết toán** khi:

1. Biên bản đánh giá xếp loại **Đạt yêu cầu**, **hoặc**
2. Xếp loại **Cần bổ sung** nhưng đã giải trình và **Chủ tịch hội đồng xác nhận** xong.

Khi đó trạng thái triển khai là **Chờ quyết toán**.

---

## 4. Hướng dẫn theo từng vai trò

### 4.1. Chủ nhiệm nhiệm vụ (CNNV)

**Vào đâu**

- **Nghiệm thu, thanh lý nhiệm vụ** → chọn hợp đồng → tab **Quyết toán**  
  *(hoặc từ thông báo hệ thống có link sẵn)*

**Việc cần làm**

1. Khai số tiền quyết toán theo từng **khoản chi**.
2. Với khoản có số tiền > 0: upload **chứng từ scan** (file đính kèm theo từng dòng).
3. Upload **bảng quyết toán tổng hợp** (Excel/PDF) — bắt buộc khi nộp.
4. Bấm **Lưu nháp** nếu chưa xong, hoặc **Nộp quyết toán** khi đủ hồ sơ.

**Khi bị trả bổ sung**

- Đọc lý do trên banner cảnh báo.
- Sửa số liệu / bổ sung chứng từ / thay bảng tổng hợp.
- Nộp lại → hồ sơ quay về **Chờ PKH**.

**Lưu ý**

- Chỉ sửa được khi trạng thái là **Nháp** hoặc **Cần bổ sung**.
- Sau **Đã quyết toán** không chỉnh sửa nữa.

---

### 4.2. Phòng Khoa học & HTQT (PKH)

**Vào đâu**

- Menu **Đề tài** → **Nghiệm thu, thanh lý nhiệm vụ** (hoặc **Hợp đồng nhiệm vụ**)  
  → mở hồ sơ → tab **Quyết toán**  
- Hoặc bấm link trong thông báo *«Hồ sơ quyết toán chờ PKH&HTQT kiểm tra»*.

**Việc cần làm** khi trạng thái **Chờ PKH&HTQT**

1. Đối chiếu số khai với sổ chi / chứng từ / bảng tổng hợp.
2. Nếu số khai **lệch sổ chi**: bấm **Xác nhận chênh lệch**, nhập lý do — **bắt buộc** trước khi chuyển tiếp.
3. Chọn một trong hai:
   - **Chuyển KH-TC** — hồ sơ sang bước kế toán.
   - **Trả bổ sung** — nhập lý do; CNNV phải sửa và nộp lại.

**Không cần** menu inbox riêng cho quyết toán — làm trực tiếp trên hồ sơ hợp đồng / nghiệm thu.

---

### 4.3. Kế hoạch – Tài chính (KH-TC)

**Vào đâu**

1. **Tài chính** → **Nhiệm vụ chờ quyết toán** (danh sách chờ xử lý, mặc định **Chờ KH-TC**), hoặc  
2. Mở hồ sơ nghiệm thu / hợp đồng → tab **Quyết toán**, hoặc  
3. Link trong thông báo *«Quyết toán chờ KH-TC thẩm định»*.

**Việc cần làm** khi trạng thái **Chờ KH-TC**

1. Kiểm tra hồ sơ quyết toán.
2. Nếu còn lệch sổ và chưa ghi nhận: bấm **Xác nhận chênh lệch** (nhập lý do).
3. Chọn một trong hai:
   - **Xác nhận quyết toán** — chọn ngày quyết toán → hệ thống ghi sổ và mở **thanh lý**.
   - **Từ chối / yêu cầu bổ sung** — nhập lý do; CNNV sửa rồi nộp lại (qua PKH).

**Menu liên quan**

| Menu Tài chính | Mục đích |
|----------------|----------|
| Tạm ứng & thanh toán | CNNV lập yêu cầu tạm ứng/thanh toán |
| Danh sách yêu cầu tạm ứng | KH-TC xử lý phiếu tạm ứng (YCKT_TC) |
| Nhiệm vụ chờ quyết toán | KH-TC xử lý quyết toán (QT_CHO_TC) |

---

## 5. Chênh lệch sổ chi

Hệ thống so sánh **số khai quyết toán** với **số đã chi trên sổ**.

- Trùng khớp → duyệt bình thường.
- Lệch → phải **Xác nhận chênh lệch** (kèm lý do) trước khi PKH chuyển KH-TC hoặc KH-TC xác nhận.
- Khi CNNV nộp lại hồ sơ, trạng thái xác nhận chênh lệch được **reset** — nếu vẫn lệch phải xác nhận lại.

---

## 6. Sau khi quyết toán xong

- Trạng thái quyết toán: **Đã quyết toán**.
- Nhiệm vụ chuyển **Chờ thanh lý**.
- PKH lập / trình thanh lý trên tab **Thanh lý hợp đồng**.
- Thông báo gửi PKH và CNNV.

---

## 7. Câu hỏi thường gặp

**Hỏi: Không thấy tab Quyết toán?**  
→ Chưa đạt điều kiện (chưa Đạt / chưa xong giải trình). Kiểm tra tab Đánh giá / Giải trình trước.

**Hỏi: Nộp báo lỗi thiếu bảng tổng hợp?**  
→ Bắt buộc upload file Excel/PDF bảng quyết toán tổng hợp.

**Hỏi: Nộp báo thiếu chứng từ?**  
→ Mọi khoản chi có số tiền > 0 đều phải có ít nhất một file chứng từ.

**Hỏi: PKH bấm Chuyển KH-TC bị chặn?**  
→ Còn chênh lệch sổ chi chưa xác nhận. Bấm **Xác nhận chênh lệch** trước.

**Hỏi: KH-TC không thấy menu Nhiệm vụ chờ quyết toán?**  
→ Tài khoản cần quyền kế toán (`project.budget_confirm` / `finance.view`). Liên hệ admin IAM.

**Hỏi: PKH có thấy menu quyết toán bên Tài chính không?**  
→ Không cần. PKH xử lý trên **Nghiệm thu / Hợp đồng**. Menu **Nhiệm vụ chờ quyết toán** dành cho KH-TC.

---

## 8. Tóm tắt nhanh

| Ai | Làm gì | Ở đâu |
|----|--------|-------|
| CNNV | Lập, nộp, bổ sung hồ sơ QT | Tab Quyết toán trên hồ sơ |
| PKH | Kiểm tra, xác nhận lệch, chuyển TC / trả BS | Nghiệm thu / Hợp đồng → tab Quyết toán |
| KH-TC | Thẩm định, xác nhận QT / trả BS | Tài chính → Nhiệm vụ chờ quyết toán |

---

*Cập nhật theo nghiệp vụ Module 6 — quyết toán kinh phí.*
