# Founder 지급 요청 API (백엔드 요청 명세)

재정권한 분리제: 자금 보관·지급은 Founder, 재정 운용(지출 승인)은 NativeF&A.
FA가 비용 결재를 최종 승인하면 TeamSpace에서 Founder에게 지급 요청을 보내고, Founder가 지급한 뒤 지급 완료로 처리한다.
프론트는 `lib/payouts.ts`, 화면은 `/inhouse/payouts`, `/inhouse/payouts/{id}`, 결재 상세의 "Founder 지급 요청" 카드.

## 흐름

```
비용 결재 최종 승인 (FA)
  → "Founder에게 지급 요청을 보낼까요?" → 양식 작성 → POST /payout-requests      상태: 지급 대기   (Founder 알림)
  → Founder 가 상세를 열면 POST /{id}/read                                       상태: 확인함     (FA 알림)
  → Founder 이체 후 POST /{id}/paid                                              상태: 지급 완료  (FA 알림)
     또는 POST /{id}/hold (사유 필수)                                            상태: 보류       (FA 알림)
         → POST /{id}/resume                                                     상태: 확인함
  → FA 는 지급 완료 전까지 POST /{id}/cancel                                     상태: 취소       (Founder 알림)
```

## 역할

- `ASSIGNABLE_ROLES` 에 `"Founder"` 추가 (Admin 이 /admin/users/{id}/roles 로 부여)
- 요청 생성·취소: `FA`, `Admin`
- 확인·지급 완료·보류·보류 풀기: `Founder` 만
- 목록·상세 조회: `FA`, `Admin`, `Founder` (그 외 403)

## 상태 값 (문자열 그대로)

`지급 대기` · `확인함` · `지급 완료` · `보류` · `취소`

## 객체

```json
{
  "id": "12",
  "code": "PAY-2026-001",
  "approvalId": "34",
  "approvalTitle": "Moil 테스트 기기 구매",
  "title": "Moil 테스트 기기 구매",
  "amount": 420000,
  "purpose": "다음 스프린트 진행에 필요",
  "payee": "홍길동",
  "bankName": "카카오뱅크",
  "accountHolder": "홍길동",
  "accountNumber": "3333011234567",
  "dueDate": "2026-12-23",
  "memo": "",
  "files": [{ "id": "u1", "filename": "견적서.pdf", "size": 120000, "contentType": "application/pdf" }],
  "status": "지급 대기",
  "requestedBy": "김민준", "requestedById": "u-1", "requestedAt": "2026-12-21T09:10:00+09:00",
  "readBy": null, "readAt": null,
  "paidBy": null, "paidAt": null, "paidAmount": null, "paidNote": null, "paidFiles": [],
  "holdReason": null, "heldAt": null,
  "canceledAt": null, "cancelReason": null
}
```

- `code`: `PAY-연도-순번` (records 문서 번호 규칙과 맞춤)
- `paidAt`, `dueDate`: `YYYY-MM-DD`. 나머지 시각은 ISO 8601
- 계좌번호는 FA·Admin·Founder 응답에만 포함

## 엔드포인트

| 메서드 | 경로 | 권한 | 본문 | 비고 |
|---|---|---|---|---|
| GET | `/payout-requests?status=&approvalId=&cursor=&limit=` | FA·Admin·Founder | | `{ items, nextCursor }`, 최신순 |
| GET | `/payout-requests/{id}` | FA·Admin·Founder | | 404 없음 |
| POST | `/payout-requests` | FA·Admin | `approvalId, title, amount, purpose, payee, bankName, accountHolder, accountNumber, dueDate, memo, files[]` | 201. 결재가 `비용 승인` + `승인` 이 아니면 422. 같은 결재에 취소 아닌 요청이 있으면 409 |
| POST | `/payout-requests/{id}/read` | Founder | | `지급 대기`일 때만 `확인함`으로, 그 외엔 그대로 반환 (여러 번 불려도 됨) |
| POST | `/payout-requests/{id}/paid` | Founder | `paidAt, paidAmount, note, files[]` | `지급 대기`·`확인함`일 때만. 그 외 409 |
| POST | `/payout-requests/{id}/hold` | Founder | `reason` (필수) | `지급 대기`·`확인함`일 때만 |
| POST | `/payout-requests/{id}/resume` | Founder | | `보류`일 때만 → `확인함` |
| POST | `/payout-requests/{id}/cancel` | FA·Admin | `reason` (선택) | `지급 완료`·`취소`면 409 |

모든 POST 는 바뀐 객체 전체를 돌려준다.

## 알림 (/notifications, kind `재정`)

| 때 | 받는 사람 | 제목 | href |
|---|---|---|---|
| 요청 생성 | Founder 전원 | 지급 요청이 도착했어요 | `/inhouse/payouts/{id}` |
| 확인 | 요청한 FA | Founder가 지급 요청을 확인했어요 | 같음 |
| 지급 완료 | 요청한 FA | 지급이 완료됐어요 | 같음 |
| 보류 | 요청한 FA | 지급이 보류됐어요 | 같음 |
| 취소 | Founder 전원 | 지급 요청이 취소됐어요 | 같음 |

## 기록

- 지급 완료 시 재무 요약(`/finance/summary`) 지출에 반영하거나, 최소한 지급 요청 이력이 남아 있어야 함 (재정권한 분리제 5조: 모든 지급·거래 내역은 팀스페이스에 기록)
- 삭제 API 는 두지 않음 (취소로만 끝냄)
