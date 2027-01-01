"""추가 검사의 과검 예산과 표본 수. 생산, 비용, 효과는 가상이다. 금액 단위는 원.
실행: python false_reject.py   (numpy 필요)
"""
import math
import numpy as np

VEHICLES, SCOPE, TAKEUP, UNIT_COST, EVENT = 100_000, 0.26699, 0.80, 10_000_000, 0.01
EFFECT = dict(A=0.25, B=0.55)                  # 사건 손실을 줄이는 비율, 가정
TEST = dict(A=3000, B=9000)                    # 차량당 검사비, 가정
CELLS, SCRAP = 294, 30_000                     # 차량당 셀, 과검 한 건의 폐기비
TARGET = 46e-6


def upper(n):
    """과검 0건일 때 단측 95% 상한"""
    return 1 - 0.05 ** (1 / n)


def tail(k, n, p):
    """이항분포에서 k건 이하일 확률"""
    return sum(math.exp(math.lgamma(n + 1) - math.lgamma(i + 1) - math.lgamma(n - i + 1)
                        + i * math.log(p) + (n - i) * math.log1p(-p)) for i in range(k + 1))


def need(k, p=TARGET):
    """과검 k건까지 허용할 때 상한이 p 이하가 되는 최소 표본"""
    lo, hi = 1, 1_000_000
    while lo < hi:
        mid = (lo + hi) // 2
        lo, hi = (lo, mid) if tail(k, mid, p) <= 0.05 else (mid + 1, hi)
    return lo


def lots(count, p, size=100, corr=0.01, keep=9, share=0):
    """로트 안 결과가 corr만큼 닮을 때 전체 과검 수의 분포(0~keep-1건)
    share는 이웃한 로트 10개가 같은 공정 상태를 공유할 확률. 로트 간 상관은 share * corr다"""
    if share:
        assert count % 10 == 0
        one = (1 - share) * lots(10, p, size, corr, keep) + share * lots(1, p, size * 10, corr, keep)
        return power(one, count // 10, keep)
    a, b = p * (1 - corr) / corr, (1 - p) * (1 - corr) / corr
    one = np.array([math.exp(math.lgamma(size + 1) - math.lgamma(i + 1) - math.lgamma(size - i + 1)
                             + math.lgamma(i + a) + math.lgamma(size - i + b) - math.lgamma(size + a + b)
                             + math.lgamma(a + b) - math.lgamma(a) - math.lgamma(b)) for i in range(keep)])
    return power(one, count, keep)


def power(one, count, keep):
    """같은 분포를 count번 더한 분포"""
    out = np.eye(1, keep)[0]
    while count:
        if count & 1:
            out = np.convolve(out, one)[:keep]
        one = np.convolve(one, one)[:keep]
        count >>= 1
    return out


def pass_rate(p, share=0, plan=((144_000, 0, 6), (270_000, 3, 7), (360_000, 7, 8))):
    """(누적 표본, 합격 상한, 불합격 하한) 순서로 판정할 때 합격 확률"""
    alive, done, accepted = np.array([1.0]), 0, 0.0
    for n, ok, bad in plan:
        now = np.convolve(alive, lots((n - done) // 100, p, share=share))[:bad]
        accepted += now[:ok + 1].sum()
        now[:ok + 1] = 0
        alive, done = now, n
    return accepted


if __name__ == '__main__':
    event = VEHICLES * SCOPE * TAKEUP * UNIT_COST
    per = event * EVENT / VEHICLES
    gain = per * (EFFECT['B'] - EFFECT['A'])
    room = gain - (TEST['B'] - TEST['A'])
    print(f'사건 손실 {event:,.0f}원, 차량당 기대손실 {per:,.1f}원')
    print(f'B가 더 피하는 비용 {gain:,.2f}원, 검사비를 빼면 {room:,.2f}원')
    for c in (240, 294, 360):
        print(f'셀 {c}개면 과검 경계 {room / (c * SCRAP) * 1e6:.4f}ppm')
    for n in (42_000, 65_123, 65_124):
        print(f'{n:,}개 0건의 상한 {upper(n) * 1e6:.6f}ppm')
    for k in (0, 1, 3):
        print(f'{k}건까지 허용하면 {need(k):,}개, 10ppm 공정의 통과율 {tail(k, need(k), 10e-6):.1%}')
    print(f'46ppm 공정이 42,000개에서 0건일 확률, 독립 {(1 - TARGET) ** 42_000:.2%}, 175개씩 240로트에서 로트 상관 {lots(240, TARGET, 175)[0]:.2%}')
    print(f'참값 확인 오류 0.5% 이하를 무오류로 보이는 데 필요한 사례 {math.ceil(math.log(0.05) / math.log(0.995))}건')
    print(f'세 단계 판정의 합격 확률, 46ppm {pass_rate(TARGET):.3%}, 10ppm {pass_rate(10e-6):.3%}')
    print(f'이웃한 로트 10개가 5% 확률로 같은 상태를 공유하면(로트 간 상관 0.0005) 46ppm {pass_rate(TARGET, share=0.05):.3%}')
