"""두 번째 디스크를 끼우는 방법마다 가장 좁은 틈을 계산한다.

실행: python disc_clearance.py          입력축을 5도씩 돌린다
      python disc_clearance.py 0.5      입력축을 0.5도씩 돌린다
파이썬만 있으면 된다. 아래 치수를 바꿔 결과가 어떻게 달라지는지 볼 수 있다.
부품이 휘지 않고 설계 치수대로 나왔다고 본다. 실물을 측정한 값이 아니다.
작성: AI(Claude)
"""
import sys
from math import atan2, cos, hypot, pi, radians, sin

# 설계 치수(mm)
ROLLERS = 16          # 롤러 개수. 디스크 이빨은 하나 적은 15개
ROLLER_CIRCLE = 32.0  # 롤러 중심이 놓인 원의 반지름
ROLLER_R = 4.0        # 롤러 반지름
ECC = 1.0             # 디스크 중심이 축에서 벗어난 거리
TOOTH_GAP = 0.20      # 이빨과 롤러 사이에 둔 틈
PINS = 6              # 출력 핀 개수
PIN_CIRCLE = 19.5     # 출력 핀 중심이 놓인 원의 반지름
PIN_D = 6.0           # 출력 핀 지름
HOLE_D = 8.2          # 디스크의 출력 핀 구멍 지름
DISC_T = 8.0          # 디스크 두께
SEAT = 5.0            # 베어링 자리 깊이

TEETH = ROLLERS - 1


def disc_outline(count=1500):
    """디스크 윤곽의 점. 롤러를 틈만큼 크게 보고 깎은 모양이다."""
    r = ROLLER_R + TOOTH_GAP
    points = []
    for i in range(count):
        t = 2 * pi * i / count
        a = t + atan2(-sin(TEETH * t), ROLLER_CIRCLE / (ECC * ROLLERS) - cos(TEETH * t))
        points.append((ROLLER_CIRCLE * cos(t) - r * cos(a) - ECC * cos(ROLLERS * t),
                       -ROLLER_CIRCLE * sin(t) + r * sin(a) + ECC * sin(ROLLERS * t)))
    return points


def to_segment(p, a, b):
    """점 p에서 선분 ab까지의 거리"""
    dx, dy = b[0] - a[0], b[1] - a[1]
    k = ((p[0] - a[0]) * dx + (p[1] - a[1]) * dy) / (dx * dx + dy * dy)
    k = min(1, max(0, k))
    return hypot(a[0] + k * dx - p[0], a[1] + k * dy - p[1])


def on_circle(count, radius, start=0.0):
    return [(radius * cos(start + 2 * pi * i / count), radius * sin(start + 2 * pi * i / count)) for i in range(count)]


def smallest_gaps(turn, flipped, step):
    """디스크 2를 turn도 돌려 끼우고 입력축을 한 바퀴 돌릴 때 (롤러와의 틈, 출력 핀과의 틈)"""
    outline = disc_outline()
    if flipped:
        outline = [(x, -y) for x, y in outline]
    n = len(outline)
    roller_gap = pin_gap = float("inf")
    for i in range(round(360 / step)):
        shaft = radians(i * step)
        output = -shaft / TEETH                        # 출력은 반대로 천천히 돈다
        cx, cy = -ECC * cos(shaft), -ECC * sin(shaft)  # 디스크 2는 디스크 1의 반대쪽으로 치우친다
        angle = output - radians(turn)

        c, s = cos(angle), sin(angle)
        for x, y in on_circle(ROLLERS, ROLLER_CIRCLE):
            px, py = x - cx, y - cy
            px, py = px * c + py * s, -px * s + py * c  # 디스크에서 본 롤러 중심
            k = min(range(n), key=lambda j: (outline[j][0] - px) ** 2 + (outline[j][1] - py) ** 2)
            near = min(to_segment((px, py), outline[k - 1], outline[k]),
                       to_segment((px, py), outline[k], outline[(k + 1) % n]))
            roller_gap = min(roller_gap, near - ROLLER_R)

        holes = [(cx + x, cy + y) for x, y in on_circle(PINS, PIN_CIRCLE, angle)]
        for x, y in on_circle(PINS, PIN_CIRCLE, output):
            off = min(hypot(hx - x, hy - y) for hx, hy in holes)
            pin_gap = min(pin_gap, (HOLE_D - PIN_D) / 2 - off)
    return roller_gap, pin_gap


if __name__ == "__main__":
    step = float(sys.argv[1]) if len(sys.argv) > 1 else 5.0
    print(f"입력축 {step:g}도 간격, 단위 mm. 음수는 겹친다는 뜻이다.")
    for name, turn, flipped in (("그대로 60도", 60, False), ("그대로 0도", 0, False), ("그대로 12도", 12, False),
                                ("그대로 120도", 120, False), ("뒤집고 60도", 60, True)):
        roller, pin = smallest_gaps(turn, flipped, step)
        shift = DISC_T - SEAT if flipped else 0.0
        verdict = "가능" if roller > 0 and pin > 0 and shift == 0 else "불가"
        print(f"{name}: 롤러 {roller:.2f}, 출력 핀 {pin:.2f}, 베어링 자리 어긋남 {shift:.0f}, 설계상 조립 {verdict}")
