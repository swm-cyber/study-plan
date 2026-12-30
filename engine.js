// 공부 계획을 날짜로 계산하는 곳. 계획만들기.js가 불러 쓴다.
// 규칙의 출처: 원본/수능_통합_학습_가이드.html 2·4·5·6·7장, 원본/영어_지침서.html 3·4·7·8장
(function (root) {
  const DEFAULTS = {
    start: '2027-01-02', study: '07:30', sleep: '23:30', lead: 60,
    june: '2027-06-02', aug: '2027-08-25', csat: '2027-11-18', eng2: '2027-03-15', school: null, mockHome: false
  };
  const DOW = ['일', '월', '화', '수', '목', '금', '토'];
  const SUBJ = { kor: '국어', math: '수학', eng: '영어', sci: '과학', soc: '사회' };
  const DAY = 864e5;
  const n = s => { const [y, m, d] = s.split('-').map(Number); return Date.UTC(y, m - 1, d) / DAY; };
  const iso = x => new Date(x * DAY).toISOString().slice(0, 10);
  const dow = x => new Date(x * DAY).getUTCDay();
  const md = x => { const d = new Date(x * DAY); return (d.getUTCMonth() + 1) + '/' + d.getUTCDate(); };
  const monday = x => x - (dow(x) + 6) % 7;
  const mins = t => { const [h, m] = t.split(':').map(Number); return h * 60 + m; };
  const clock = m => { m = ((m % 1440) + 1440) % 1440; return String(Math.floor(m / 60)).padStart(2, '0') + ':' + String(m % 60).padStart(2, '0'); };

  function make(cfgIn) {
    const c = Object.assign({}, DEFAULTS, cfgIn);
    const S = n(c.start), CS = n(c.csat), JUN = n(c.june), AUG = n(c.aug), E2 = n(c.eng2);
    // 금·토·일에 시작하면 그 주말까지 1주차에 넣고, 2주차부터 월요일에 시작한다
    const sd = dow(S), base = (sd === 0 || sd >= 5) ? monday(S) + 7 : monday(S);
    const subjStart = { kor: S, eng: S, math: base + 7, sci: c.sciStart ? n(c.sciStart) : base + 14, soc: c.sciStart ? n(c.sciStart) : base + 14 }; // 과학과 사회는 같이 시작 (지침서는 과학 3주차, 사회 5주차)
    const E3 = monday(AUG) + 7;
    const D42 = CS - 42, D28 = CS - 28, D21 = CS - 21, D7 = CS - 7;
    // 쉬는 날: 그날은 아무것도 없고, 다음 날은 마지막으로 공부한 날에서 이어 간다
    const rest = new Set((c.off || []).map(n)), prevDay = x => { do x--; while (rest.has(x)); return x; };
    const idx = x => { let k = 0; for (let y = S; y < x; y++) if (!rest.has(y)) k++; return k; };
    const week = x => x < S ? 0 : Math.max(1, Math.floor((x - base) / 7) + 1);
    const lastWeek = week(CS);
    const weekRange = w => w === 1 ? [S, base + 6] : [base + (w - 1) * 7, Math.min(base + (w - 1) * 7 + 6, CS)];
    const subjWeek = (s, x) => x < subjStart[s] ? 0 : (s === 'kor' || s === 'eng') ? week(x) : Math.floor((x - subjStart[s]) / 7) + 1;
    const stage = x => x >= E3 ? 3 : x >= E2 ? 2 : 1;

    // 토요일: 전 과목 모의고사와 영어 모의고사
    const sat = {};
    const junSat = monday(JUN) + 5, augSat = monday(AUG) + 5, first = base + 61;
    for (let i = 0, x = first; x < junSat; i++, x += 7) if (i % 8 === 0) sat[x] = 'all'; else if (i % 8 === 1 || i % 8 === 5) sat[x] = 'eng';
    for (let i = 0, x = junSat + 21; x < augSat; i++, x += 7) if (x > junSat) { if (i % 3 === 0) sat[x] = 'all'; else if (i % 3 === 1) sat[x] = 'eng'; }
    for (let x = augSat + 7; x < CS; x += 7) sat[x] = 'full';
    // 집에서 보면 시험 날(평일)은 평소대로 지내고, 그 주 토요일에 모의고사처럼 푼다
    sat[junSat] = sat[augSat] = c.mockHome ? 'full' : 'review';

    // 학교: 학기 안의 수업 요일. full은 종일 수업, half는 낮까지만 수업, 빈 문자열은 학교 없는 날
    const sc = c.school, terms = sc ? sc.학기.map(t => t.map(n)) : [], offs = sc ? (sc.쉬는날 || []).map(n) : [];
    function school(x) {
      if (!sc || kind(x) !== 'week' || offs.includes(x) || !terms.some(([a, b]) => x >= a && x <= b)) return '';
      return dow(x) === sc.낮까지인요일 ? 'half' : sc.수업요일.includes(dow(x)) ? 'full' : '';
    }
    // 종일 수업인 날의 중심 과목: 모의고사 문제를 다시 푸는 요일(월 수학, 화 과학)과 맞춘다
    function mainSubj(x) {
      const list = sc.수업요일.filter(d => d !== sc.낮까지인요일).sort();
      const s = ['math', 'sci', 'soc'][list.indexOf(dow(x)) % 3];
      return x >= subjStart[s] ? s : 'math';
    }

    function kind(x) {
      if (x < S) return 'prep';
      if (x === CS) return 'csat';
      if (x > CS) return 'after';
      if (rest.has(x)) return 'off';
      if (!c.mockHome && (x === JUN || x === AUG)) return 'mock';
      if (dow(x) === 6) return sat[x] || 'sat';
      return dow(x) === 0 ? 'sun' : 'week';
    }
    const KIND = { off: '쉬는 날', prep: '준비', csat: '수능', after: '', mock: '모의평가', all: '전 과목 모의고사', full: '전 과목·영어 모의고사', eng: '영어 모의고사', review: '모의평가 정리', sat: '듣기·지문 확인', sun: '점검', week: '' };

    // 모의고사 날 적은 문제는 다음 주 월·화·수로 옮기므로 그다음 토요일에는 다시 풀 문제가 없다
    const redo = (s, x) => x - 7 < subjStart[s] || rest.has(x - 7) || ['all', 'full', 'mock'].includes(kind(x - 7)) ? '' : x - 7 >= D21 ? '기록해 둔 문제 중 오늘이 다시 풀 날인 것' : md(x - 7) + '에 적은 문제 다시 풀기';

    function mockRedo(s, x) {
      const d = dow(x), m = x - d - 1;
      return d === { math: 1, sci: 2, soc: 3 }[s] && (sat[m] === 'all' || sat[m] === 'full') && m < D21;
    }
    function subjectBlock(s, x) {
      const k = subjWeek(s, x), d = dow(x), last = x - 1;
      const st = [];
      if (d === 0 && k >= 3) {
        const after = sat[last] === 'all' || sat[last] === 'full';
        st.push(redo(s, x), '주간 백지 복습 ' + (after ? 30 : 40) + '분까지' + (x - 28 >= subjStart[s] ? ' (마지막 5분은 28일 전 것)' : ''));
        if (after) st.push('어제 모의고사 정리·다시 풀기');
        if (x >= D28) st.push('운영 카드를 이름만 보고 떠올리기');
        st.push('세어 보기', x >= D21 ? '다음 주 정하기' : '원리 정리, 다음 주 정하기');
        return { name: SUBJ[s], steps: st.filter(Boolean), recall: true };
      }
      st.push(redo(s, x));
      if (mockRedo(s, x)) st.push('토요일 모의고사에서 적은 문제 다시 풀기');
      if (x >= D21) st.push('새 문제: 막히면 그 자리에서 끝내기 (새 기록·새 개념 강의 없음)');
      else {
        st.push(x >= E3 ? '실전처럼 섞어 풀기 위주, 막힌 개념만 보충' : s === 'math' ? '개념 점검: 아는 단원은 문제로 확인하고 넘어가기' : '개념 공부', '새 문제');
        st.push(k >= 3 ? '채점·분류, 태그와 발상 한 줄' : '채점·분류, 발상 한 줄');
      }
      return { name: SUBJ[s], steps: st.filter(Boolean) };
    }

    function korBlock(x) {
      if (dow(x) === 0 && idx(x) >= 6) {
        const after = sat[x - 1] === 'all' || sat[x - 1] === 'full';
        const st = [];
        if (after) st.push('어제 모의고사 해설 대조·교정');
        st.push('주간 점검', '복기' + (x >= D28 ? '와 운영 카드 떠올리기' : ''), '개념 점검 한 묶음');
        if (x - 28 >= S && x < D7) st.push('28일 전 교정 5분');
        return { name: '국어', steps: st, recall: true };
      }
      const pace = x >= E3 ? ' (문항당 약 1.8분)' : week(x) <= 2 ? ' (시간 제한 없이)' : '';
      return { name: '국어', steps: ['새 문제' + pace, '채점 후 X는 5분 재고민', '해설 대조, 교정 한 줄', '어휘·문법 정리'] };
    }

    function engBlock(x) {
      const i = idx(x), makeup = dow(x) === 6 && i <= 7 && rest.has(x - 1), d = makeup ? 5 : dow(x), w = week(x), g = stage(x); // makeup: 첫 주 금요일을 쉬면 토요일에 한다
      if (i === 0) return { min: 60, steps: ['시작 진단: 단어 90개 25분, 문법 15분 (영어 지침서 부록 A·D)', '결과로 단어장과 문법 교재 정하기, 부록 B 신호어를 단어 노트에 넣기'] };
      if (i === 1) return { min: 60, steps: ['시작 진단: 평가원 듣기 한 회 25분', '고2 학력평가 10문항 35분 (18~24, 31, 32, 36번)'] };
      if (d === 0) return { min: 20, steps: ['주간 점검: 숫자 여섯 개'] };
      const wk = kind(x);
      if (d === 6) {
        if (wk === 'review') return { min: 50, steps: ['남은 모의평가 처리'] };
        if (wk === 'eng') return { min: 85, steps: ['영어 모의고사 45문항 70분', '오늘은 채점까지만'] };
        if (i <= 7) return null;
        return { min: 50, steps: ['듣기 한 회 25분', '지문 확인 25분'] };
      }
      const mon = monday(x), proc = (x - mon <= 1 && (sat[mon - 2] === 'eng' || sat[mon - 2] === 'full')) || !c.mockHome && [JUN, AUG].some(m => x - m === 1 || x - m === 2);
      if (x >= D7) return { min: 45, at: '13:10', steps: ['듣기 한 회', '최근 4주에 틀린 단어와 신호어. 새 단어 없음', proc && '남는 시간에 토요일 모의고사 틀린 문항'].filter(Boolean) };
      const words = x >= D42 ? '지문에서 만난 단어 5개까지' : g === 3 ? '지문에서 만난 단어 10개까지' : '새 단어 ' + (g === 2 ? 15 : w <= 4 ? 50 : 30) + '개까지';
      const gram = { 1: '문법 새 주제', 2: '어제 문법 주제 문제', 3: '문법 새 주제', 4: '어제 문법 주제 문제', 5: '문법 섞어 풀기, 막힌 문장 다시' }[i === 2 ? 1 : makeup && i === 3 ? 2 : d].replace('어제', makeup ? '지난번' : '어제');
      if (g === 1) return { min: w <= 4 ? 70 : 40, steps: proc ? ['모의고사 틀린 문항: 뜻 열고 다시 풀기', gram] : [words, gram] };
      const read = proc ? '모의고사 틀린 문항: 뜻 열고 다시 풀기' : g === 2 ? (d === 2 || d === 4 ? '듣기 한 회' : '독해 다섯 문항') : '독해·듣기 시간 재고 40분';
      return { min: g === 2 ? 50 : 45, steps: [words, g === 2 ? '약한 문법·막힌 문장 10분' : '막힌 문장·어법 5분', read] };
    }

    function pages(x) {
      return [[x - prevDay(x), rest.has(x - 1) ? '지난번' : '어제'], [7, '7일 전'], [28, '28일 전']].filter(([k]) => x - k >= S && !rest.has(x - k)).map(([k, t]) => t + ' ' + md(x - k)).join(', ');
    }
    function started(x) { return ['kor', 'math', 'sci', 'soc'].filter(s => x >= subjStart[s]).map(s => SUBJ[s]).join('·'); }

    function blocks(x) {
      const k = kind(x), out = [], st0 = mins(c.study), slp = mins(c.sleep) <= 300 ? mins(c.sleep) + 1440 : mins(c.sleep), end = slp - c.lead;
      const add = (id, at, min, name, steps, o) => out.push(Object.assign({ id, at: clock(at), end: min ? clock(at + min) : '', min: min || 0, name, steps: steps || [] }, o));
      if (k === 'after' || k === 'prep' || k === 'off') return out;
      if (k === 'csat') {
        add('exam', 520, 0, '수능', ['과목마다 시험 전 운영 카드 한 장만 읽고 가방에 넣기', '4교시 앞에서는 통합사회와 통합과학 카드 두 장', '카드에 정한 순서와 넘기기 기준대로', '쉬는 시간에 답 맞춰 보지 않기', '4교시 한국사도 꼭 응시하기. 안 보면 성적 전체가 무효']);
        return out;
      }
      const shift = st0 - 450; // 시작 시각을 바꾸면 하루 전체가 함께 움직인다
      const am = () => { if (x > S) add('am', st0, 40, '아침 백지 복습', [(rest.has(x - 1) ? md(prevDay(x)) + ' ' : '어제 ') + '“하루 끝” 칸 전부를 딱 한 번 (' + started(prevDay(x)) + ')', x >= D7 ? '못 쓴 건 그 자리에서 다시' : '못 쓴 건 오늘 날짜로 옮기기'], { recall: true }); };
      const engAm = at => { if (x > S) add('engam', at, 10, '영어 아침 확인', [(at > 900 ? '시험이 끝난 뒤에 해요. ' : '') + pages(x) + ' 단어 페이지'], { subj: 'eng' }); };
      const tail = () => {
        add('engpm', end - 15, 10, '영어 하루 끝 확인', ['오늘 단어 페이지. 백지 복습 시각이 됐으면 건너뛰기'], { subj: 'eng' });
        add('pm', end, c.lead, '하루 끝 백지 복습', ['오늘 노트를 덮고 전부 (' + started(x) + ')', '안 떠오르면 5분 → 노트 확인 → 덮고 다시'], { recall: true });
        add('sleep', slp, 0, '잠', ['남은 게 있어도 멈추기'], { quiet: true });
      };
      if (k === 'mock' || k === 'all' || k === 'full') {
        am();
        const eng = k !== 'all';
        add('exam', 520, 0, k === 'mock' || x === junSat || x === augSat ? '모의평가' : '모의고사', ['국어 80분 (8:40) → 수학 100분 → ' + (eng ? '영어 70분 → ' : '') + '사회·과학 40분씩', x < E3 && k === 'all' ? '안 배운 단원은 건너뛰기' : '쉬는 시간과 점심도 수능처럼', '하루 종일 AI 닫기'], { subj: 'exam' });
        const t = eng ? 1050 : 900;
        add('first', t, 90, '채점과 1차 처리', k === 'mock' ? ['채점까지. 정리는 토요일에'] : ['채점 전에 국어 답과 근거 한 줄 적기', '국어 5분 재고민, 수학·과학·사회 분류와 힌트' + (eng ? ', 영어 채점만' : '')], { subj: 'exam' });
        add('rest', eng ? 1170 : 1020, 60, '남은 것', k === 'mock' ? ['오늘이 다시 풀 날인 문제. 못 하면 내일 이틀 치'] : ['오늘이 다시 풀 날인 문제', '국어 어휘·문법 정리'], { subj: 'exam' });
        engAm(eng ? 1235 : 1085);
        tail();
        return out;
      }
      am(); engAm(st0 + 40);
      const sch = school(x);
      // 저녁 마무리 칸. 한국사 인강 기간의 평일에는 앞쪽에 한국사를 넣는다 (기록.json 설정의 history)
      const buf = (at, min) => {
        const hs = c.history, m = hs && k === 'week' && x >= n(hs.시작) && x <= n(hs.끝) ? hs.분 : 0;
        if (m) add('his', at, m, '한국사 인강', ['30일 속성 인강 하루 치. 1.5배속', '백지 복습 시각에는 멈추기']);
        add('buf', at + m, min - m, '남은 것 마무리', ['다 했으면 쉬기'], { quiet: true });
      };
      if (sch) {
        const e = engBlock(x), home = mins(sch === 'half' ? sc.낮까지인날집 : sc.집), kb = korBlock(x);
        add('school', mins(sc.수업시작), mins(sch === 'half' ? sc.낮까지인날끝 : sc.수업끝) - mins(sc.수업시작), '학교', ['수업 시간은 임시예요'], { quiet: true });
        const full = (s, at, min) => { const b = subjectBlock(s, x); add(s, at, min, b.name, b.steps, { subj: s }); };
        if (sch === 'half') {
          add('eng', home + 20, e.min, '영어', e.steps, { subj: 'eng' });
          add('kor', home + 80, 80, '국어', kb.steps, { subj: 'kor' });
          full('math', home + 170, 80); full('sci', home + 260, 80); full('soc', home + 390, 80);
          buf(home + 480, 60);
        } else {
          const m = mainSubj(x), rest = ['math', 'sci', 'soc'].filter(s => s !== m && x >= subjStart[s]);
          const re = rest.map(s => [redo(s, x), mockRedo(s, x) && '토요일 모의고사에서 적은 문제'].filter(Boolean).map(t => SUBJ[s] + ': ' + t.replace(' 다시 풀기', '')).join(', ')).filter(Boolean);
          add('kor', home, 60, '국어', kb.steps.map((t, i) => i ? t : t.replace('새 문제', '새 문제는 한 시간 안에 처리할 만큼만')), { subj: 'kor' });
          { const b = subjectBlock(m, x); add(m, home + 100, 70, b.name, b.steps.filter(t => t !== '개념 공부' && !t.startsWith('개념 점검')), { subj: m }); }
          if (re.length) add('redo', home + 180, 35, '나머지 두 과목 다시 풀기', [...re, '새 문제는 없어요. 못 다 하면 다음 날로'], { subj: 'redo' });
          add('eng', home + 225, e.min, '영어', e.steps, { subj: 'eng' });
        }
        tail();
        return out;
      }
      let kb = korBlock(x);
      const alone = x < subjStart.math;
      const talk = '인강을 들었으면 책을 덮고 배운 것을 AI에게 먼저 말하기 5~10분. 시간이 모자라면 이것부터 빼기', learn = x < D21 && dow(x) !== 0 && k !== 'review';
      if (learn) kb.steps.push(talk);
      if (k === 'review') kb = { name: '국어', steps: ['모의평가 해설 대조·교정'] };
      add('kor', 520 + shift, alone ? 200 : 100, kb.name, kb.steps, { subj: 'kor', weekly: kb.recall });
      const three = (s, at, min) => {
        if (x < subjStart[s]) return;
        const b = k === 'review' ? { name: SUBJ[s], steps: ['모의평가 정리', redo(s, x)].filter(Boolean) } : subjectBlock(s, x);
        if (learn && s !== 'math') b.steps.push(talk);
        add(s, at + shift, min, b.name, b.steps, { subj: s, weekly: b.recall });
      };
      three('math', 640, 100);
      const e = engBlock(x);
      if (e) add('eng', e.at ? mins(e.at) : 800 + shift, e.min, '영어', e.steps, { subj: 'eng', weekly: dow(x) === 0 || dow(x) === 6 });
      // 과학을 시작하기 전 오후는 비워 두고, 국어와 수학이 밀렸을 때 쓴다
      if (x >= subjStart.math && x < subjStart.sci && dow(x) !== 0 && !(c.extra || []).some(t => x >= n(t.시작) && x <= n(t.끝))) add('slack', 890 + shift, 90, '밀린 국어·수학 (없으면 쉬기)', [], { quiet: true });
      // 과학 양이 많아 개념완성이 끝날 때까지 과학을 길게, 사회를 짧게 (기록.json 설정의 sciLong)
      const long = c.sciLong && dow(x) !== 0 && x <= n(c.sciLong.끝) ? c.sciLong.더 : 0;
      three('sci', 890, 90 + long); three('soc', 990 + long, 90 - long);
      // 정한 기간에만 넣는 칸 (기록.json 설정의 extra). 일요일과 모의고사 날에는 없다
      (c.extra || []).forEach(t => { if (dow(x) !== 0 && x >= n(t.시작) && x <= n(t.끝)) add(t.id, mins(t.시각) + shift, t.분, t.이름, t.할일, { subj: t.과목 }); });
      // 수학 강의: 사회를 시작하기 전에는 비어 있는 사회 자리, 그 뒤에는 저녁 60분. 수능 3주 전에 멈춘다
      const lec = dow(x) !== 0 && k !== 'review' && x >= subjStart.math && x < D21, eve = lec && x >= subjStart.soc;
      const lecSteps = ['1.5배속으로 듣기. 문제가 나오면 멈추고 먼저 풀어 보기', '못 푼 문제는 표시해 두고 다음 수학 시간에 풀기', talk];
      if (lec) add('lec', (eve ? 1170 : 990) + shift, eve ? 60 : 90, '수학 강의', lecSteps, { subj: 'math' });
      buf((eve ? 1240 : 1170) + shift, eve ? 85 : 90);
      tail();
      return out;
    }

    // 날짜가 있는 일. big은 달 제목에 쓰는 짧은 이름
    const ev = [];
    const E = (x, t, big, tone) => { if (x >= S && x <= CS) ev.push({ x, date: iso(x), t, big, tone }); };
    E(S, '국어·영어 시작, 영어 시작 진단 이틀', '국어·영어 시작', 'start');
    E(subjStart.math, '수학 시작', '수학 시작', 'start');
    E(subjStart.sci, '과학과 사회 시작' + (subjStart.sci === base + 28 ? ', 영어는 하루 90분에서 60분으로' : ''), '과학·사회 시작', 'start');
    if (subjStart.sci !== base + 28) E(base + 28, '다섯 과목 모두 제 순서로, 영어는 하루 90분에서 60분으로', '다섯 과목 완성', 'start');
    let allN = 0;
    Object.keys(sat).map(Number).sort((a, b) => a - b).forEach(x => {
      if (sat[x] === 'all') { allN++; E(x, allN === 1 ? '첫 전 과목 모의고사' : '전 과목 모의고사', allN === 1 ? '첫 모의고사' : '', 'exam'); }
      if (sat[x] === 'eng') E(x, '영어 모의고사', '', 'eng');
      if (sat[x] === 'full' && x !== junSat && x !== augSat) E(x, '전 과목·영어 모의고사', '', 'exam');
      if (sat[x] === 'review') E(x, '모의평가 정리하는 날', '', 'exam');
    });
    terms.forEach(([a, b], i) => {
      E(a, (i + 1) + '학기 시작 (임시 날짜), 한 과목만, 수업은 ' + sc.수업요일.map(d => DOW[d]).join('·') + '요일로 어림', i ? '' : '학교 시작', 'turn');
      E(b, (i + 1) + '학기 끝 (임시 날짜)', '', 'turn');
    });
    E(E2, '영어 2단계(지문) 시작. 고2 지문에서 모르는 단어가 평균 8개를 넘으면 최대 2주 미루기', '영어 지문 시작', 'eng');
    if (c.mockHome) {
      E(junSat, '6월 모의평가를 집에서 (실제 시험은 ' + md(JUN) + ' 예정)', '6월 모의평가', 'exam');
      E(augSat, '하반기 모의평가를 집에서 (실제 시험은 ' + md(AUG) + ' 예정)', '하반기 모의평가', 'exam');
    } else {
      E(JUN, '6월 모의평가 (공고 전, 예정)', '6월 모의평가', 'exam');
      E(AUG, '하반기 모의평가 (공고 전, 예정)', '하반기 모의평가', 'exam');
    }
    if (c.history) E(n(c.history.시작), '한국사 30일 속성 인강 시작. ' + md(n(c.history.끝)) + '까지 평일 저녁마다', '', 'turn');
    E(E3, '다섯 과목 모두 마지막 단계로, 모의고사는 매주', '매주 실전', 'start');
    E(D42, '수능 6주 전: 영어 새 단어는 지문에서 만난 것만 하루 5개까지', '', 'turn');
    E(D28, '수능 4주 전: 운영 카드 숫자 고정', '운영 카드 고정', 'turn');
    E(D21, '수능 3주 전: 수학·과학·사회 새 오답 기록과 새 개념 강의 멈추기, AI 설명자 끄기', '', 'turn');
    E(D7, '마지막 주: 새것 없이 꺼내기만', '마지막 주', 'turn');
    E(CS, '수능', '수능', 'exam');
    ev.sort((a, b) => a.x - b.x);

    // 같이 듣는 수학 과목: 수학을 하는 날마다 한 과목씩 차례로. 과목의 끝 날짜가 지나면 차례에서 빠진다
    const turnOf = {}, mt = c.mathTurn;
    if (mt) for (let x = n(mt.시작), i = 0; x < CS; x++) {
      if (!blocks(x).some(b => (b.id === 'math' && !b.weekly) || b.id === 'lec')) continue;
      const left = mt.과목.filter(t => x <= n(t.끝));
      if (!left.length) break;
      while (!left.includes(mt.과목[i % mt.과목.length])) i++;
      turnOf[x] = mt.과목[i++ % mt.과목.length].이름;
    }
    const mathToday = x => turnOf[x] || '';

    function weekInfo(w) {
      const [a, b] = weekRange(w), list = ev.filter(e => e.x >= a && e.x <= b), notes = [];
      if (w === 1) notes.push('국어와 영어만 해요. 비는 시간은 일부러 비워 둔 거예요.', '첫날은 아침 백지 복습이 없고, 하루 끝 백지 복습은 첫날부터 해요.');
      [['math', '수학'], ['sci', '과학'], ['soc', '사회']].forEach(([s, t]) => {
        const k = subjWeek(s, a);
        if (k === 1) notes.push(t + ' 첫 주: 개념, 새 문제, 발상 한 줄까지만 해요. 7일 뒤 다시 풀기는 다음 주부터예요.');
        if (k === 2) notes.push(t + ': 7일 뒤 다시 풀기를 더해요.');
        if (k === 3) notes.push(t + ': 태그, 교정, 개념 지도, 일요일 주간 백지 복습까지 전부 해요.');
      });
      const offs = []; for (let x = a; x <= b; x++) if (rest.has(x)) offs.push(md(x));
      if (offs.length) notes.push(offs.join(', ') + '은 쉬어요. 다음 날 아침 백지 복습은 마지막으로 공부한 날 것을 해요.');
      if (w === 3) notes.push('국어는 지난 2주 평균을 “평소 분량”으로 정해요.');
      if (w === 5) notes.push('영어 새 단어는 하루 50개에서 30개로 줄고, 아침 확인에 28일 전 페이지가 더해져요.');
      const sch = []; for (let x = a; x <= b; x++) sch.push(school(x));
      const had = w > 1 && [...Array(7)].some((_, i) => school(a - 7 + i));
      if (sch.some(Boolean) && !had) notes.push('이번 주부터 ' + sc.수업요일.map(d => DOW[d]).join('·') + '요일에 학교 수업이 있어요. 요일과 시간은 임시예요.', '수업 있는 날도 다섯 과목을 다 하고, 과목마다 조금씩 짧게 해요. 과제는 저녁 마무리 시간에 해요.');
      if (!sch.some(Boolean) && had) notes.push('학교 수업이 없는 기간이에요. 평일은 모두 종일 공부예요.');
      const prev = sat[a - 2];
      if (E2 >= a && E2 <= b) notes.push('영어 2단계: 새 단어는 하루 15개로 줄이고, 월·수·금 독해와 화·목 듣기를 30분씩 해요.', '고2 지문에서 모르는 단어가 평균 8개를 넘으면 1단계를 최대 2주 더 해요.');
      if (E2 + 14 >= a && E2 + 14 <= b) notes.push('영어 2단계를 미뤘다면 늦어도 이번 주에 넘어가요.');
      if ((prev === 'all' || prev === 'full') && a - 2 < D21) notes.push('지난 토요일 모의고사에서 적은 문제는 수학 월요일, 과학 화요일, 사회 수요일에 다시 풀어요.');
      if (prev === 'eng' || (prev === 'full' && a < D7)) notes.push('영어 모의고사 틀린 문항은 월·화에 처리해요.');
      if (a === E3) notes.push('국어는 문항당 약 1.8분, 수학·과학·사회는 실전 7 대 개념 3, 영어는 45문항 70분이 기준이에요.');
      if (w > 1 && a - 1 === junSat + 1) notes.push('늦어도 이번 주부터 국어 제재 태그와 고난도 돌파, 수학·과학·사회 시험 운영 측정을 시작해요.');
      if (list.some(e => e.x === first)) notes.push('토요일 8시 40분에 첫 모의고사를 봐요. 안 배운 단원은 건너뛰어요.');
      if (c.mockHome) [[JUN, junSat], [AUG, augSat]].forEach(([d, t]) => {
        if (t >= a && t <= b) notes.push('모의평가는 토요일 8시 40분부터 집에서 수능 시간표대로 봐요. ' + md(d) + '에 실제 시험이 끝나면 문제와 정답이 공개되니, 토요일까지 문제와 등급컷 기사를 보지 마세요.');
      });
      else if (list.some(e => e.x === JUN || e.x === AUG)) notes.push('모의평가 날은 채점까지만 하고 토요일에 정리해요. 영어 처리는 다음 평일 이틀 동안 해요.');
      const bigs = list.map(e => e.big).filter(Boolean);
      const sEv = list.find(e => dow(e.x) === 6 && e.tone !== 'start' && e.tone !== 'turn');
      let title = bigs.length ? bigs.slice(0, 2).join(' · ') : sEv ? sEv.t : '평소 순서로';
      if (!bigs.length && !sEv && w > 1) { const k = ['math', 'sci', 'soc'].filter(s => subjWeek(s, a) === 2 || subjWeek(s, a) === 3).map(s => SUBJ[s]); if (k.length) title = k.join('·') + ' 자리 잡기'; }
      if (!notes.length) notes.push('지난주와 같은 순서로 이어 가요.');
      return { w, a, b, key: iso(monday(b)), title, notes, events: list };
    }

    function mockCount(a, b) {
      const c = { all: 0, eng: 0, full: 0 };
      Object.keys(sat).map(Number).forEach(x => { if (x !== junSat && x !== augSat && x >= a && x <= b && c[sat[x]] !== undefined) c[sat[x]]++; });
      return c.full ? '매주 전 과목·영어 모의고사' : [c.all && '전 과목 모의고사 ' + c.all + '회', c.eng && '영어 모의고사 ' + c.eng + '회'].filter(Boolean).join(' · ') || '평소 순서로';
    }
    function months() {
      const out = [], s = new Date(S * DAY), e = new Date(CS * DAY);
      for (let y = s.getUTCFullYear(), m = s.getUTCMonth(); y < e.getUTCFullYear() || (y === e.getUTCFullYear() && m <= e.getUTCMonth()); m === 11 ? (y++, m = 0) : m++) {
        const a = Date.UTC(y, m, 1) / DAY, b = Date.UTC(y, m + 1, 0) / DAY, list = ev.filter(v => v.x >= a && v.x <= b);
        const bigs = list.map(v => v.big).filter(Boolean);
        const weeks = [];
        for (let w = week(Math.max(a, S)); w <= week(Math.min(b, CS)); w++) weeks.push(w);
        out.push({ key: y + '-' + String(m + 1).padStart(2, '0'), y, m: m + 1, a, b, events: list, weeks, title: bigs.length ? bigs.slice(0, 3).join(' · ') : mockCount(a, b) });
      }
      return out;
    }

    return { idx, mathToday, school, mainSubj, D7, D21, stage, subjWeek, cfg: c, S, CS, base, subjStart, week, lastWeek, weekRange, weekInfo, months, blocks, kind, KIND, events: ev, sat };
  }
  root.Plan = { make, DEFAULTS, SUBJ, DOW, n, iso, dow, md, monday, clock, mins };
  if (typeof module !== 'undefined') module.exports = root.Plan;
})(typeof window !== 'undefined' ? window : globalThis);

window.Plan.version = '326d24ec';
