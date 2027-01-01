"""합성 성적서 22건에 검토 규칙을 적용하고 기대 판정과 비교한다.

실행: python inspection_rules.py
파이썬만 있으면 된다. 같은 사례와 Excel 수식은 assets/data/inspection-cases.xlsx에 있다.
A 성적서에 적힌 값만 확인한다.
B 시편 원장과 승인된 개정 예외를 대조하고 빈 번호는 원장으로 채운다.
C B와 같지만 빈 번호를 채우지 않고 보류한다.
A에서 B로 갈 때 바뀌는 조건 세 가지(개정 예외, 번호 복원, 원장 대조)를 하나씩 더한 결과도 출력한다.
P 검토 통과, H 보류, R 반려 검토. 기대 판정도 합성 조건이며 현장 정답이 아니다.
작성: AI(Claude)
"""
import csv
from collections import Counter

LOW, HIGH = 9980, 10020  # 허용 범위(um)

# 번호, 개정, 기재 S1, 기재 S2, 측정 S1, 측정 S2, 원장 S1, 원장 S2, 승인 개정, 기대, 조건
CASES = """\
1,B,C1,C2,10000,10000,C1,C2,-,P,"정상"
2,B,C1,C2,9980,10020,C1,C2,-,P,"경계"
3,B,C1,C2,10000,10021,C1,C2,-,R,"초과"
4,B,C1,C2,9979,10000,C1,C2,-,R,"미달"
5,B,C1,C2,,10000,C1,C2,-,H,"실측 없음"
6,B,C1,,10000,,C1,,-,H,"시편 2 없음"
7,B,C1,C1,10000,10000,C1,C1,-,H,"중복, 원장 동일"
8,B,C1,C1,10000,10000,C1,C2,-,H,"원장과 충돌"
9,A,C1,C2,10000,10000,C1,C2,-,H,"구개정"
10,A,C1,C2,10021,10000,C1,C2,-,H,"구개정과 초과"
11,B,,C2,10000,10000,C1,C2,-,P,"빈 번호 복원"
12,B,,,10000,10000,C1,C2,-,P,"두 번호 복원"
13,B,C1,,10000,10021,C1,C2,-,R,"복원 후 이탈"
14,A,C1,C2,10000,10000,C1,C2,A,P,"유효 개정 예외"
15,A,C1,C2,10000,10021,C1,C2,A,R,"유효 예외 후 이탈"
16,B,C1,C2,10000,10000,C2,C1,-,H,"원장 반대"
17,B,C1,C2,10000,10000,,,-,H,"원장 없음"
18,B,C1,C2,10000,10000,C1,C1,-,H,"원장 중복"
19,B,C1,C2,10000,10021,,C2,-,H,"원장 미비와 이탈"
20,B,C2,C1,10000,10000,C2,C1,-,P,"행 순서 반대"
21,B,C3,C2,10000,10000,C3,C2,-,H,"미등록 번호"
22,B,C1,C2,10000,10000,C1,C2,-,H,"공통 오표기, 실제 C1만 두 개"
"""


# 규칙마다 켜는 조건: 승인된 개정 예외, 빈 번호 복원, 원장 대조
RULES = {
    "A": (False, False, False),
    "A + 개정 예외": (True, False, False),
    "A + 개정 예외 + 번호 복원": (True, True, False),
    "B (원장 대조까지)": (True, True, True),
    "C (번호를 채우지 않는 B)": (True, False, True),
}


def judge(case, rule):
    _, rev, s1, s2, v1, v2, l1, l2, approved, _, _ = case
    use_approval, restore, use_ledger = RULES[rule]
    if restore:
        s1, s2 = s1 or l1, s2 or l2
    rev_ok = rev == "B" or (use_approval and rev == "A" and approved == "A")
    scope_ok = sorted([s1, s2]) == ["C1", "C2"]
    ledger_ok = not use_ledger or (s1, s2) == (l1, l2)
    if not (rev_ok and scope_ok and ledger_ok and v1 and v2):
        return "H"
    return "P" if LOW <= min(int(v1), int(v2)) and max(int(v1), int(v2)) <= HIGH else "R"


if __name__ == "__main__":
    cases = list(csv.reader(CASES.splitlines()))
    normal = [c for c in cases if c[9] == "P"]
    print("전체", len(cases), "정상", len(normal), "통과 불가", len(cases) - len(normal))
    for rule in RULES:
        got = {c[0]: judge(c, rule) for c in cases}
        n = Counter(got.values())
        good = sum(got[c[0]] == "P" for c in normal)
        print(rule, "통과", n["P"], "보류", n["H"], "반려 검토", n["R"],
              "| 정상 통과", good, "잘못 통과", n["P"] - good, "사람 확인", n["H"] + n["R"])
