"""BPI Challenge 2019 구매 로그에서 반복 입고와 분기별 후속 취소를 집계한다.

실행: python receipt_cancel_by_quarter.py BPI_Challenge_2019.xes
파이썬만 있으면 된다. 원본은 https://doi.org/10.4121/uuid:d06aff4b-79f0-45e6-8ec8-e19730c248f1 (CC BY 4.0)에서 받는다.
원본 크기는 728,558,522바이트, MD5는 4eb909242351193a61e1c15b9c3cc814다.

비교 규칙
- 분기 시작(UTC 0시) 전 기록만으로 입고가 2회 이상인 품목 행을 검토 대상으로 정한다.
- 그중 과거 취소가 있는 행 수를 k로 둔다. 취소 이력 우선은 그 k행을 모두 고른다.
- 입고 횟수 우선은 과거 입고가 많은 순서로 k행을 고른다. 횟수가 같으면 품목 번호가 작은 것이 먼저다.
- 그 분기에 입고 취소가 한 번이라도 기록되면 후속 취소로 센다. 실제 오류였는지는 알 수 없다.
작성: AI(Claude). 연구 때 쓴 집계 코드에서 글에 나온 숫자를 내는 부분만 정리했다.
"""
import sys
import xml.etree.ElementTree as ET
from collections import defaultdict

KINDS = {"Record Goods Receipt": "R", "Cancel Goods Receipt": "C"}
QUARTERS = [("2018-04", "2018-07"), ("2018-07", "2018-10"), ("2018-10", "2019-01")]


def tag(node):
    return node.tag.rsplit("}", 1)[-1]


def attrs(node):
    return {c.get("key"): c.get("value") for c in node if tag(c) != "event"}


def read(path):
    """품목 행마다 (문서 번호, 유형, 표준 3-way 여부, [(종류, 시각)], 전체 사건 수)를 모은다."""
    items = {}
    for _, node in ET.iterparse(path):
        if tag(node) != "trace":
            continue
        a = attrs(node)
        events = [attrs(e) for e in node if tag(e) == "event"]
        moves = [(KINDS[e["concept:name"]], e["time:timestamp"]) for e in events if e["concept:name"] in KINDS]
        standard = a["Item Type"] == "Standard" and a["Goods Receipt"] == "true" and a["Item Category"].startswith("3-way")
        items[a["concept:name"]] = (a["Purchasing Document"], a["Item Type"], standard, moves, len(events))
        node.clear()
    return items


def count(moves, kind, start="", end="9999"):
    return sum(k == kind and start <= t < end for k, t in moves)


def compare(rows):
    """rows: (품목, 과거 입고, 과거 취소, 후속 취소). 검토 수, 후속 취소, 두 방식이 찾은 수를 돌려준다."""
    rows = sorted(rows, key=lambda r: (-r[1], r[0]))
    k = sum(r[2] > 0 for r in rows)
    return k, sum(r[3] for r in rows), sum(r[3] for r in rows[:k]), sum(r[3] for r in rows if r[2] > 0)


def main(path):
    items = read(path)
    docs = defaultdict(list)
    for po, _, _, moves, _ in items.values():
        docs[po].append(count(moves, "R"))
    repeat = [(standard, moves) for _, _, standard, moves, _ in items.values() if count(moves, "R") >= 2]
    cancelled = sum(count(m, "C") > 0 for _, m in repeat)
    print("이벤트", sum(i[4] for i in items.values()), "발주 문서", len(docs), "품목 행", len(items))
    print("입고 2회 이상 문서", sum(sum(r) >= 2 for r in docs.values()),
          "| 같은 품목 행에서 반복된 문서", sum(max(r) >= 2 for r in docs.values()))
    print("입고 2회 이상 품목 행", len(repeat), "| 취소 있음", cancelled,
          "| 취소 없는 서비스 및 특수", sum(not s and not count(m, "C") for s, m in repeat),
          "| 취소 없는 표준", sum(s and not count(m, "C") for s, m in repeat))
    for start, end in QUARTERS:
        rows = [(i, count(m, "R", end=start), count(m, "C", end=start), count(m, "C", start, end) > 0, kind)
                for i, (_, kind, _, m, _) in items.items()]
        rows = [r for r in rows if r[1] >= 2]
        groups = {"전체": rows}
        if start == "2018-10":
            groups.update({name: [r for r in rows if r[4] == name] for name in ("Service", "Standard")})
        for name, group in groups.items():
            if not group:
                continue
            k, later, by_count, by_cancel = compare(group)
            print(f"{start}부터 {name} | 대상 {len(group)} 검토 {k} 후속 취소 {later}"
                  f" | 입고 횟수 우선 {by_count} 취소 이력 우선 {by_cancel} 무작위 기대값 {k * later / len(group):.2f}")


if __name__ == "__main__":
    if len(sys.argv) != 2:
        sys.exit('사용법: python receipt_cancel_by_quarter.py BPI_Challenge_2019.xes')
    main(sys.argv[1])
