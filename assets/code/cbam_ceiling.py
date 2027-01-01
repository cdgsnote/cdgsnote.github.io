"""저탄소 강재에 더 낼 수 있는 금액과 회수 물량. 가격과 계수는 공개값, 나머지는 가정이다.
실행: python cbam_ceiling.py
"""
PRICE = 82.32                                  # 공개값. 2026년 3분기 CBAM 인증서, 유로
FACTOR = {2026: .975, 2027: .95, 2028: .90, 2029: .775, 2030: .515, 2031: .39, 2032: .265, 2033: .14, 2034: 0}  # 공개값
EMIT, BENCH = (2.10, 0.45), (1.30, 0.03)       # 가정. 기존 강재, 저탄소 강재
SHARE, STEEL, YIELD = 0.8, 800, 0.80           # 가정. 귀속률, 기존 강재 유로/톤, 기존 수율
OFFER, ANNUAL, APPROVAL = 25, 5000, 20000      # 가정. 추가 견적, 연간 관리비, 승인비


def ceiling(year=2026, new_yield=YIELD, scrap=0, price=PRICE, share=SHARE):
    """저탄소 강재 1톤에 더 낼 수 있는 금액. 같은 양품 수를 기준으로 비교한다."""
    old = new_yield / YIELD                    # 같은 양품을 만드는 기존 강재의 톤수
    f = FACTOR[year]
    cert = (EMIT[0] - BENCH[0] * f) * old - (EMIT[1] - BENCH[1] * f)
    more_scrap = (1 - new_yield) - (1 - YIELD) * old
    return cert * price * share - STEEL * (1 - old) + scrap * more_scrap


if __name__ == '__main__':
    cap = ceiling()
    gap = cap - OFFER
    print(f'상한 {cap:.6f}, 추가 견적을 빼면 {gap:.6f}')
    for label, cost in (('관리비', ANNUAL), ('승인비', APPROVAL), ('첫해에 둘 다', ANNUAL + APPROVAL)):
        print(f'{label} {cost:,}유로 회수 {cost / gap:,.2f}톤')
    for s in (0, 320, 400):
        print(f'수율 78%, 스크랩 {s}유로: 상한 {ceiling(new_yield=.78, scrap=s):.2f}')
    print('본전이 되는 수율(스크랩 320유로)')
    lo, hi = .78, .80
    for _ in range(50):
        mid = (lo + hi) / 2
        lo, hi = (mid, hi) if ceiling(new_yield=mid, scrap=320) < OFFER else (lo, mid)
    print(f'  {hi:.4%}')
    print(f'본전이 되는 귀속률 {SHARE * OFFER / cap:.2%}, 인증서 가격 {PRICE * OFFER / cap:.2f}유로')
    for y in FACTOR:
        c = ceiling(y)
        print(f'{y}년 계수 {FACTOR[y]:.1%}: 상한 {c:.2f}, 관리비 회수 {ANNUAL / (c - OFFER):,.2f}톤, 수율 78%와 스크랩 320유로면 {ceiling(y, .78, 320):.2f}')
