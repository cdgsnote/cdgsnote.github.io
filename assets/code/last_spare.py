"""마지막 예비품 반출 비교. 모든 공장, 비용, 납기는 가상이다. 금액 단위는 백만원.
실행: python last_spare.py   (numpy 필요, 100만 경로라 수십 초 걸린다)
"""
import itertools
import math
import numpy as np

# 입력값
RATE = 249 / 88_042_105 * 10 * 8000 * 0.5      # 공장 한 곳의 연간 예비품 수요, 건/년
RUN = 8000 / 8760                              # 하루 중 가동하는 비율
HORIZON = 120                                  # 비교 기간, 일
FIRST, SECOND, TRANSFER = 7, 120, 1            # 보충품 두 개의 도착일과 이송 기간, 일
A = dict(mult=3, loss=2)                       # 수요 배수, 시간당 순손실(백만원)
B = dict(mult=1, loss=1)
RESPONSE, FREIGHT = 2, 1                       # 건당 대응비, 운임
# 수리품은 70%가 30일, 30%가 120일 뒤 돌아온다


def area(t, mult, steps=12000):
    """0일부터 t일까지 (평균 미복귀 수, 한 건 이상 미복귀일 확률)를 적분한다."""
    if t == 0:
        return 0.0, 0.0
    s = (np.arange(steps) + 0.5) * t / steps
    m = RATE * mult / 365 * (0.7 * np.minimum(s, 30) + 0.3 * np.minimum(s, 120))
    return m.sum() * t / steps, (-np.expm1(-m)).sum() * t / steps


def expected(policy):
    """policy: hold(거절), A(A 먼저 보충), B(B 먼저 보충)"""
    ta, tb = {'hold': (0, SECOND), 'A': (FIRST, SECOND), 'B': (SECOND, FIRST)}[policy]
    out = []
    for site, empty in ((A, ta), (B, tb)):
        m, q = area(HORIZON, site['mult'])
        h = area(empty, site['mult'])[1]
        days = m - q + h                       # 기대 부족일
        calls = RATE * site['mult'] / 365 * (q + empty - h)
        if site is B:
            days += FIRST if policy == 'hold' else TRANSFER
            calls += policy == 'hold'
        out.append(days * 24 * RUN * site['loss'] + calls * RESPONSE)
    fee = 0 if policy == 'hold' else FREIGHT
    return out[0], out[1], fee, sum(out) + fee


N = 1_000_000


def demand(rng, rate):
    n = rng.poisson(rate * HORIZON / 365, N)
    i = np.repeat(np.arange(N), n)
    t = rng.uniform(0, HORIZON, len(i))
    return i, t, np.minimum(HORIZON, t + np.where(rng.random(len(i)) < 0.7, 30, 120))


def cost(streams, arrive, loss):
    """경로마다 예비품이 arrive일에 채워질 때의 손실과 대응비"""
    i, t, due = (np.concatenate(z) for z in zip(*streams))
    k = np.lexsort((t, i))
    i, t, due = i[k], t[k], due[k]
    z = i * 256.0
    last = np.r_[-1, np.maximum.accumulate(due + z)[:-1]] - z    # 앞선 수요가 모두 복귀한 시각
    start, end = np.maximum(t, last), np.maximum(np.maximum(t, last), due)
    T = arrive[i]
    hour = 24 * loss * RUN
    full = hour * (due - t) + RESPONSE
    saved = hour * (np.maximum(end, T) - np.maximum(start, T)) + RESPONSE * ((t >= last) & (t >= T))
    return np.maximum(0, np.bincount(i, full - saved, N))


def simulate(seed=270103):
    rng = np.random.default_rng(seed)
    common = demand(rng, 0.2 * RATE)           # 두 공장에 함께 생기는 수요
    rng.random(N)
    sa = [common, demand(rng, 2.8 * RATE)]
    sb = [common, demand(rng, 0.8 * RATE)]
    express = np.where(rng.random(N) < 0.97, 2, 10)      # 긴급 조달 도착일
    repair = np.where(rng.random(N) < 0.8, 2, 999)       # 현장 수리 완료일, 20%는 실패
    zero = np.zeros(N)
    a0 = cost(sa, zero, A['loss'])
    for policy, e, f, m in itertools.product(('hold', 'A', 'B'), (0, 1), (0, 1), (0, 1)):
        late = np.minimum(np.minimum(np.full(N, SECOND), express if e else 999), repair if f else 999)
        lo, hi = np.minimum(late, FIRST), np.maximum(late, FIRST)
        a = a0 if policy == 'hold' else cost(sa, hi if policy == 'B' else lo, A['loss'])
        tb = lo if policy == 'B' else hi
        wait = lo if policy == 'hold' else TRANSFER
        b = cost(sb, tb, B['loss']) + 24 * RUN * wait + RESPONSE * (policy == 'hold')
        calls = cost(sb, tb, 0) + RESPONSE * (policy == 'hold')
        b = b - m * 0.4 * (b - calls)          # 만회 생산이 B 손실의 40%를 회복
        fee = (policy != 'hold') * FREIGHT + 12 * e + 6 * f + 8 * m
        yield policy, e, f, m, (a + b).mean() + fee, (a > 500).mean(), (b > 500).mean(), (a - a0 > 100).mean()


if __name__ == '__main__':
    print(f'연간 수요 {RATE:.6f}건')
    for p in ('hold', 'A', 'B'):
        print(p, 'A 공장 %.3f, B 공장 %.3f, 운임 %d, 합계 %.3f' % expected(p))
    for d in (7, 120):
        print(f'{d}일 안에 A에서 한 건 이상 생길 확률 {-math.expm1(-3 * RATE * d / 365):.2%}')
    print('정책, 긴급, 수리, 만회, 평균, A 5억 초과, B 5억 초과, A 추가손실 1억 초과')
    for p, e, f, m, mean, pa, pb, px in simulate():
        print(f'{p:4} {e}{f}{m}  {mean:8.3f}  {pa:.4%}  {pb:.4%}  {px:.4%}')
