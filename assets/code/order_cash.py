"""네 주문의 수주 조합과 월별 필요자금. 주문과 계약은 가상이다. 금액 단위는 원.
실행: python order_cash.py            견적 가격 유지, 급등 가정만 계산
      python order_cash.py 시세.csv    관측 경로까지 계산
시세.csv는 month,copper,aluminum,fx 네 열이다(달러/톤, 원/달러). 2025-11부터 차례로 넣는다.
월별 시세는 세계은행과 FRED에서 직접 받아야 한다. 재배포 조건을 확인하지 않아 여기 싣지 않았다.
"""
import csv
import itertools
import sys

# 견적 기준인 2025년 9월 월평균. 구리와 알루미늄은 세계은행, 환율은 FRED EXKOUS
BASE = dict(Cu=9984.0, Al=2653.0, fx=1392.9052)
LIMIT, CAPACITY, MONTHS = 600_000_000, 60, 13   # 자금 한도, 월 가공 톤, 2025-11부터 13개월
# due는 2025-11을 0으로 센 납품월. ap는 공급사 외상 개월, rate와 cap은 가격 연동률과 조정 상한(%)
ORDERS = {
    'A': dict(metal='Cu', tons=30, due=5, lead=2, advance=10, ap=0, rate=100, cap=20, markup=5, premium=40, split=0),
    'B': dict(metal='Cu', tons=30, due=3, lead=1, advance=30, ap=1, rate=95, cap=20, markup=2, premium=60, split=0),
    'C': dict(metal='Al', tons=90, due=6, lead=2, advance=25, ap=1, rate=95, cap=20, markup=1, premium=30, split=1),
    'D': dict(metal='Cu', tons=36, due=8, lead=1, advance=30, ap=2, rate=100, cap=30, markup=1, premium=50, split=1),
}
MODES = {k: '0FHS' if o['split'] else '0F' for k, o in ORDERS.items()}   # 보류, 전량, 절반, 두 번 분납
CODES = [''.join(c) for c in itertools.product(*MODES.values())]          # 2*2*4*4 = 64
PATHS = {'유지': ('flat', 0), '유지, 2개월 지연': ('flat', 2), '급등': ('jump', 0), '급등, 1개월 지연': ('jump', 1),
         '급등, 2개월 지연': ('jump', 2), '관측': ('seen', 0), '관측, 1개월 지연': ('seen', 1), '관측, 2개월 지연': ('seen', 2)}


def price(path, metal, t, seen):
    if path == 'flat':
        return BASE[metal], BASE['fx']
    if path == 'jump':
        return BASE[metal] * 1.2, BASE['fx'] * 1.1
    return seen[t][metal], seen[t]['fx']


def lot(order, tons, due, path, wait, seen):
    """납품 한 번의 월별 필요자금, 가공량, 이익"""
    o = ORDERS[order]
    start = due - o['lead'] - 2                          # 세 달에 나눠 산다
    base = BASE[o['metal']] * BASE['fx'] * tons
    quote = base * 1.02 / 0.62 * (1 + o['markup'] / 100)
    pay, got, work = ([0.0] * MONTHS for _ in range(3))
    index = storage = 0
    for t in range(start, start + 3):
        metal, fx = price(path, o['metal'], t, seen)
        index += tons / 3 * metal * fx
        bill = tons / 3 * (metal + o['premium']) * fx
        storage += bill * (due - t) * 0.02 / 12
        pay[t + o['ap']] += bill
        if t > start:
            pay[t] += 200_000                            # 추가 입고 비용
    if tons < o['tons']:
        pay[start] += 300_000                            # 나눠 납품하는 준비비
    for t in range(due - o['lead'], due):
        work[t] = tons / o['lead']
        pay[t] += 0.30 * quote / o['lead']
    pay[due] += storage
    move = index - base
    bound = quote * o['cap'] / 100
    adjust = max(-bound, min(bound, move * o['rate'] / 100)) if abs(move) >= 0.03 * base else 0
    sales = quote + adjust
    got[0] = quote * o['advance'] / 100
    got[due + wait] = sales - got[0]
    need, balance, interest = [], 0, 0
    for t in range(MONTHS):
        balance += pay[t] - (got[t] if t == 0 else 0)
        need.append(max(balance, 0))                     # 선수금은 이 납품분에만 쓴다
        balance -= got[t] if t else 0
        interest += max(balance, 0) * 0.005
    return need, work, sales - sum(pay) - interest, sales


def combine(code, path, wait, seen):
    lots = []
    for k, mode in zip(ORDERS, code):
        o = ORDERS[k]
        for tons, due in {'0': [], 'F': [(o['tons'], o['due'])], 'H': [(o['tons'] / 2, o['due'])],
                          'S': [(o['tons'] / 2, o['due']), (o['tons'] / 2, o['due'] + 2)]}[mode]:
            lots.append(lot(k, tons, due, path, wait, seen))
    if not lots:
        return dict(net=0, sales=0, peak=0, month=0, ok=True)
    need = [sum(z[0][t] for z in lots) for t in range(MONTHS)]
    work = [sum(z[1][t] for z in lots) for t in range(MONTHS)]
    return dict(net=sum(z[2] for z in lots), sales=sum(z[3] for z in lots), peak=max(need),
                month=need.index(max(need)), ok=max(need) <= LIMIT and max(work) <= CAPACITY)


def month(i):
    return f'{2025 + (10 + i) // 12}-{(10 + i) % 12 + 1:02d}'


def show(title, code, path, wait, seen):
    r = combine(code, path, wait, seen)
    print(f"{title:22} 이익 {r['net']:14,.0f}  최대자금 {r['peak']:14,.0f} ({month(r['month'])}) {'이내' if r['ok'] else '초과'}")


if __name__ == '__main__':
    seen = None
    if len(sys.argv) > 1:
        with open(sys.argv[1], encoding='utf-8-sig') as f:
            seen = [dict(Cu=float(r['copper']), Al=float(r['aluminum']), fx=float(r['fx'])) for r in csv.DictReader(f)]
    paths = {k: v for k, v in PATHS.items() if seen or v[0] != 'seen'}
    print('주문 하나씩, 견적 가격 유지')
    for i, k in enumerate(ORDERS):
        r = combine(''.join('F' if j == i else '0' for j in range(4)), 'flat', 0, seen)
        print(f"  {k} 견적 {r['sales']:,.0f}  마진율 {r['net'] / r['sales']:.2%}  이익 {r['net']:,.0f}  최대자금 {r['peak']:,.0f}")
    good = [c for c in CODES if combine(c, 'flat', 0, seen)['ok']]
    best = max(good, key=lambda c: combine(c, 'flat', 0, seen)['net'])
    print(f'{len(CODES)}개 조합 중 한도 안 {len(good)}개, 이익이 가장 큰 조합 {best}')
    for name, (p, w) in paths.items():
        print(name)
        for title, code in (('A+D', 'F00F'), ('B+C+D', '0FFF'), ('B+D 분납', '0F0S'), ('B+D 절반', '0F0H')):
            show('  ' + title, code, p, w, seen)
    print('D 선수금 비율별 B+D 분납의 최대자금')
    for a in (30, 31.41, 31.42, 32, 35):
        ORDERS['D']['advance'] = a
        top = max(combine('0F0S', p, w, seen)['peak'] for p, w in paths.values())
        print(f'  {a}%  {top:,.0f}  한도까지 {LIMIT - top:,.0f}')
