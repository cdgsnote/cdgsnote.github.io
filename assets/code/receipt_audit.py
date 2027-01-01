"""가상 발주 9건과 재고 이동 18건으로 세 가지 집계 기준을 비교한다.

실행: python receipt_audit.py
파이썬만 있으면 된다. Odoo 18 Community 실습에서 나온 값을 옮겼다. 실제 기업 거래가 아니다.
초기 재고 0, 창고 하나, 단위 하나이며 다른 발주나 생산 투입은 섞이지 않는다.
작성: AI(Claude)
"""
import sqlite3

# 발주행, 발주서에 표시된 입고량, 창고에 남은 수량
PO = [(1, 10, 10), (2, 10, 10), (3, 8, 8), (4, 10, 8), (5, 4, 4),
      (6, 8, 8), (7, 0, 0), (8, 4, 4), (9, 10, 10)]

# 이동, 발주행, 상태, 출발, 도착, 수량, 원이동, 반품을 주문 수량에 반영
S, W = "supplier", "internal"
MOVES = [
    (1, 1, "done", S, W, 10, None, None), (2, 2, "done", S, W, 4, None, None),
    (3, 2, "done", S, W, 6, None, None), (4, 3, "done", S, W, 10, None, None),
    (5, 3, "done", W, S, 2, 4, 1), (6, 4, "done", S, W, 10, None, None),
    (7, 4, "done", W, S, 2, 6, 0), (8, 5, "done", S, W, 4, None, None),
    (9, 5, "cancel", S, W, 0, None, None), (10, 6, "done", S, W, 4, None, None),
    (11, 6, "done", S, W, 6, None, None), (12, 6, "done", W, S, 2, 10, 1),
    (13, 7, "cancel", S, W, 0, None, None), (14, 8, "done", S, W, 4, None, None),
    (15, 8, "assigned", S, W, 6, None, None), (16, 9, "done", S, W, 10, None, None),
    (17, 9, "done", W, S, 2, 16, 1), (18, 9, "done", S, W, 2, 17, 1),
]

IN = "m.src = 'supplier' AND m.dst = 'internal'"
OUT = "m.src = 'internal' AND m.dst = 'supplier'"
DONE = "m.state = 'done'"
COUNTED = "(m.parent IS NULL OR m.to_refund = 1)"

RULES = [
    ("공급사 출발량 전체", "stock", f"CASE WHEN {IN} THEN m.qty ELSE 0 END"),
    ("완료 입고만 합산", "stock", f"CASE WHEN {DONE} AND {IN} THEN m.qty ELSE 0 END"),
    ("완료 입고에서 완료 반품 차감", "stock",
     f"CASE WHEN {DONE} AND {IN} THEN m.qty WHEN {DONE} AND {OUT} THEN -m.qty ELSE 0 END"),
    ("순이동량을 발주서 표시량으로 사용", "shown",
     f"CASE WHEN {DONE} AND {IN} THEN m.qty WHEN {DONE} AND {OUT} THEN -m.qty ELSE 0 END"),
    ("반품의 주문 반영 설정까지 구분", "shown",
     f"CASE WHEN {DONE} AND {IN} AND {COUNTED} THEN m.qty "
     f"WHEN {DONE} AND {OUT} AND {COUNTED} THEN -m.qty ELSE 0 END"),
]

if __name__ == "__main__":
    db = sqlite3.connect(":memory:")
    db.execute("CREATE TABLE po (line_id INTEGER PRIMARY KEY, shown INTEGER, stock INTEGER)")
    db.execute("CREATE TABLE moves (move_id INTEGER PRIMARY KEY, linked_line INTEGER, state TEXT,"
               " src TEXT, dst TEXT, qty INTEGER, parent INTEGER, to_refund INTEGER)")
    db.executemany("INSERT INTO po VALUES (?,?,?)", PO)
    db.executemany("INSERT INTO moves VALUES (?,?,?,?,?,?,?,?)", MOVES)
    for name, target, expr in RULES:
        wrong, gap = db.execute(
            f"SELECT SUM(d <> 0), SUM(ABS(d)) FROM (SELECT SUM({expr}) - p.{target} AS d"
            " FROM po AS p LEFT JOIN moves AS m ON p.line_id = m.linked_line"
            " GROUP BY p.line_id)").fetchone()
        label = "창고 보유량" if target == "stock" else "발주서 표시량"
        print(f"{name} | 비교 대상 {label} | 불일치 {wrong}/9건 | 절대오차 합 {gap}개")
