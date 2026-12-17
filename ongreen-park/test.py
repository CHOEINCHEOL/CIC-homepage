from playwright.sync_api import sync_playwright
import os
with sync_playwright() as w:
 b=w.chromium.launch(executable_path='/usr/bin/chromium',args=['--no-sandbox'])
 p=b.new_page(viewport={'width':375,'height':812});errors=[]
 p.on('pageerror',lambda e: print(e) or errors.append(str(e)));p.on('dialog',lambda d:print(d.message) or d.accept())
 p.set_default_timeout(3200);p.goto(os.getenv('APP_URL','http://127.0.0.1:8093/'));p.wait_for_function('ready')
 def c(t):p.get_by_text(t,exact=True).first.click()
 def has(t):p.get_by_text(t,exact=True).first.wait_for()
 def login():
  c('이용 안내');c('관리자 로그인');p.fill('#password',os.environ['ADMIN_PASSWORD']);c('로그인');has('관리자 전용')
 assert p.evaluate("api('admin').then(()=>false).catch(()=>true)")
 login();c('공지 작성');p.fill('#title','잔디 정비 안내');p.fill('#body','오전 안전 확인');c('게시하기');has('잔디 정비 안내')
 c('수정');p.fill('#title','잔디 정비 완료');c('게시하기');has('잔디 정비 완료')
 c('로그아웃');c('공지사항');has('잔디 정비 완료');c('예약하기')
 p.locator('button').filter(has_text='08:00').first.click();c('08:00 · 2명 예약하기');c('4,000원 모의 결제');has('예약 완료');c('QR 입장권 보기');c('닫기')
 c('예약 취소 및 모의 환불');c('취소 확정');has('예약 취소 · 모의 환불 완료')
 c('점수 기록');c('1명');c('점수 기록 시작')
 for i in range(9):
  p.locator('.step').nth(1).click()
  if i<8:c('현재 홀 입력 후 다음 홀')
 c('경기 결과 저장');c('저장 완료');has('33타 (0)')
 login();c('삭제');c('삭제 확인');p.locator('main').get_by_text('잔디 정비 완료',exact=True).wait_for(state='hidden')
 p.get_by_text('휴장 설정',exact=True).nth(1).click();has('휴장 해제');c('예약하기');has('이날은 휴장입니다.')
 c('이용 안내');c('관리자 메뉴');c('휴장 해제');p.get_by_text('휴장 해제').wait_for(state='hidden');c('로그아웃')
 c('큰 글씨');p.set_viewport_size({'width':320,'height':720})
 for i in range(5):
  p.locator('nav button').nth(i).click()
  assert p.evaluate('document.body.scrollWidth<=innerWidth'),i
 assert not errors;print('PASS')
