// 공부 계획을 날짜로 계산하는 곳. 계획만들기.js가 불러 쓴다.
// 규칙의 출처: 원본/ 폴더의 지침서 (통합 가이드 2~7장, 영어 지침서 3~8장, 국어·수능 응용·통합사회 지침서 7·8장, 실전 운영 규칙, AI 활용 지침서 4·8장)
// 글 쓰는 법: 한 줄에 한 가지, 짧은 문장, 할 일 먼저, 예외는 뒤. 누가 무엇을 하는지 빼지 않기. 사실을 "·"나 화살표로 잇지 않기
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
    const D42 = CS - 42, D28 = CS - 28, D21 = CS - 21, D7 = CS - 7;
    // 쉬는 날: 그날은 아무것도 없고, 다음 날은 마지막으로 공부한 날에서 이어 간다
    const rest = new Set((c.off || []).map(n)), prevDay = x => { do x--; while (rest.has(x)); return x; };
    const idx = x => { let k = 0; for (let y = S; y < x; y++) if (!rest.has(y)) k++; return k; };
    const week = x => x < S ? 0 : Math.max(1, Math.floor((x - base) / 7) + 1);
    const lastWeek = week(CS);
    const weekRange = w => w === 1 ? [S, base + 6] : [base + (w - 1) * 7, Math.min(base + (w - 1) * 7 + 6, CS)];
    const subjWeek = (s, x) => x < subjStart[s] ? 0 : (s === 'kor' || s === 'eng') ? week(x) : Math.floor((x - subjStart[s]) / 7) + 1;
    const stage = x => x >= E3 ? 3 : x >= E2 ? 2 : 1;

    // 토요일: 전 과목 모의고사와 영어 모의고사. 모의고사 토요일을 쉬면 다음 토요일에 보고, 주기는 실제로 본 날부터 다시 센다
    const sat = {}, first = base + 61;
    let junSat = monday(JUN) + 5, augSat = monday(AUG) + 5;
    if (c.mockHome) { while (rest.has(junSat)) junSat += 7; while (rest.has(augSat)) augSat += 7; }
    const E3 = monday(augSat) + 7;
    for (let i = 0, x = first; x < junSat; x += 7) if (!rest.has(x)) { if (i % 8 === 0) sat[x] = 'all'; else if (i % 8 === 1 || i % 8 === 5) sat[x] = 'eng'; i++; }
    for (let i = 0, x = junSat + 21; x < augSat; x += 7) if (!rest.has(x)) { if (i % 3 === 0) sat[x] = 'all'; else if (i % 3 === 1) sat[x] = 'eng'; i++; }
    for (let x = augSat + 7; x < CS; x += 7) if (!rest.has(x)) sat[x] = 'full';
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
    const KIND = { off: '쉬는 날', prep: '준비', csat: '수능', after: '', mock: '모의평가', all: '전 과목 모의고사', full: '전 과목과 영어 모의고사', eng: '영어 모의고사', review: '모의평가 정리', sat: '듣기와 지문 확인', sun: '점검', week: '' };

    // 7일 뒤 다시 풀기: 그날 풀 문제를 적은 날짜들. 쉰 날에 밀린 것은 하루에 두 날 치씩 따라잡는다
    // 모의고사 날 적은 문제는 다음 주 월·화·수로 옮기므로 그다음 토요일에는 다시 풀 문제가 없다
    const dueOf = {};
    for (const s of ['math', 'sci', 'soc']) {
      const m = dueOf[s] = {}, q = [];
      for (let x = S; x < CS; x++) {
        const d = x - 7, ok = d >= subjStart[s] && !rest.has(d) && !['all', 'full', 'mock'].includes(kind(d));
        if (rest.has(x)) { if (ok) q.push(d); continue; }
        const l = ok ? [d] : []; while (q.length && l.length < 2) l.unshift(q.shift());
        m[x] = l.sort((a, b) => a - b);
      }
    }
    const due = (s, x) => dueOf[s][x] || [];
    const redo = (s, x) => { const l = due(s, x); return !l.length ? '' : l.every(d => d >= D21) ? '기록해 둔 문제 중 다시 풀 날이 오늘인 것을 풀어요.' : l.map(md).join(', ') + '에 적은 문제를 다시 풀어요.'; };
    // 모의고사에서 적은 문제: 수학 월요일, 과학 화요일, 사회 수요일. 그날 쉬면 다음 공부하는 날
    function mockRedo(s, x) {
      const m = x - (dow(x) + 1) % 7; if (!(sat[m] === 'all' || sat[m] === 'full') || m >= D21) return '';
      let t = m + { math: 2, sci: 3, soc: 4 }[s]; while (rest.has(t)) t++;
      return x === t ? '토요일 모의고사에서 적은 문제를 다시 풀어요.' : '';
    }
    const gap = x => { let k = 0; while (rest.has(x - 1 - k)) k++; return k; }; // 바로 앞에 이어서 쉰 날 수
    const lostSun = x => { for (let y = x - 1; rest.has(y); y--) if (dow(y) === 0) return y; return 0; }; // 쉬느라 못 한 일요일
    const TALK = ['*새로 배운 날은 책을 덮어요. 배운 것을 AI에게 5~10분 말해요.', '*시간이 모자라면 AI와 하는 대화부터 빼요.'];

    function subjectBlock(s, x, o) {
      const k = subjWeek(s, x), d = dow(x), last = x - 1, again = redo(s, x), mock = mockRedo(s, x), st = [again, mock];
      const top = again ? '먼저 ' + again : mock ? '먼저 ' + mock : '';
      if (x >= D7 && again) st.push('*못 푼 문제는 옮기지 않아요. 그 자리에서 맞을 때까지 풀어요.');
      if (d === 0 && k >= 3) {
        const after = sat[last] === 'all' || sat[last] === 'full';
        st.push('주간 백지 복습을 ' + (after ? 30 : 40) + '분까지 해요.');
        // 28일 전 일요일부터 그 주 토요일까지 적은 것을 본다. 그 주에 과목을 시작했으면 그때부터 본다
        if (x - 22 >= subjStart[s]) st.push('그중 마지막 5분은 28일 전 한 주의 교정과 개념을 떠올려요.');
        if (x >= D28) st.push('운영 카드 내용을 이름만 보고 적어요.');
        if (after) st.push('어제 모의고사를 정리해요.\n틀린 문제를 다시 풀어요.');
        st.push('학습 노트 주간 점검에서 이번 주 태그와 ✕ 수를 봐요.', '*이름표가 같은 문제가 3개 쌓였으면 원리 정리를 하나 만들어요.', '학습 노트가 고른 의식 교정을 봐요.\n*바꾸고 싶으면 직접 고쳐요.', '다음 주에 집중할 단원을 정해요.', '*시간이 남으면 새 문제를 풀어요.');
        return { name: SUBJ[s], steps: st.filter(Boolean), recall: true, top, sum: '주간 백지 복습, ' + (after ? '모의고사 정리, ' : '') + '주간 점검' };
      }
      const y = lostSun(x), c0 = !(o && o.short);
      if (y && subjWeek(s, y) >= 3) st.push(md(y) + '에 못 한 주간 백지 복습과 점검을 새 문제보다 먼저 해요.');
      const sp = k >= 5 && x < D7 && kind(x) !== 'full' && kind(x) !== 'all' && '*속도 훈련을 시작한 과목이면 새 문제 전에 10분 해요.', mt = c.mathTurn && Math.max(...c.mathTurn.과목.map(t => n(t.끝)));
      if (x >= D21) st.push(sp, '새 문제를 풀어요. \n막히면 다음 문제로 넘어가요.\n막힌 문제는 나중에 5분 더 봐요.', '문제를 채점해요.\n결과를 ○, △, ✕로 나눠요.', '△와 ✕는 힌트, 정리, 다시 풀기까지 그 자리에서 끝내요.', '발상 한 줄을 적어요.\n*이 문제들은 오답 기록 노트에 올리지 않아요.');
      else {
        if (c0) st.push(x >= E3 ? '막힌 개념만 보충해요.' : s === 'math' && x <= mt ? '개념을 점검해요.\n*아는 단원은 문제로 확인만 해요.' : '개념을 공부해요.\n교재를 먼저 읽어요.\n강의는 그다음에 들어요.');
        st.push(sp, (x >= E3 ? '실전처럼 섞인 문제를 풀어요.' : '새 문제를 풀어요.') + ' \n막히면 다음 문제로 넘어가요.\n막힌 문제는 나중에 5분 더 봐요.', '문제를 채점해요.\n결과를 ○, △, ✕로 나눠요.', '✕는 해설을 한 줄씩만 봐요. 한 줄을 볼 때마다 스스로 이어 풀어요.',
          k >= 3 ? '태그와 발상 한 줄을 적어요.\n*조건을 놓친 문제는 교정도 적어요.' : '발상 한 줄을 적어요.', '✕는 풀이를 덮어요.\n그 문제를 처음부터 다시 풀어요.', '△와 ✕를 오답 기록 노트에 적어요.');
      }
      return { name: SUBJ[s], steps: st.filter(Boolean), top, sum: '새 문제' };
    }

    function korBlock(x) {
      if (dow(x) === 0 && idx(x) >= 6) {
        const after = sat[x - 1] === 'all' || sat[x - 1] === 'full', st = [];
        if (after) st.push('어제 모의고사 근거를 해설과 맞대 봐요.\n교정을 적어요.');
        st.push('학습 노트 주간 점검에서 이번 주 숫자를 봐요.', '복기를 해요. ○를 받은 문항의 근거와 판단 순서를 떠올려 적어요.');
        if (x >= D28) st.push('운영 카드 내용을 이름만 보고 적어요.');
        st.push('문법과 문학 개념어를 한 묶음씩 점검해요.');
        if (x - 28 >= S && x < D7) st.push('마지막 5분은 28일 전 한 주의 교정을 이름만 보고 떠올려요.');
        st.push('학습 노트가 고른 의식 태그를 봐요.\n*바꾸고 싶으면 직접 고쳐요.', '*새 문제는 풀지 않아요.');
        return { name: '국어', steps: st, recall: true, sum: (after ? '모의고사 정리, ' : '') + '주간 점검, 복기, 개념 점검' };
      }
      const y = lostSun(x), pace = x >= E3 ? '문항당 약 1.8분이에요.' : week(x) <= 3 ? '시간은 재지 않아요.' : '기준 시간을 정했을 때만 시간을 재요.';
      return { name: '국어', sum: '새 문제', steps: [y && y - S >= 6 && md(y) + '에 못 한 주간 점검과 복기를 새 문제보다 먼저 해요.', '정답을 채점기에 먼저 넣어요.', '새 문제를 풀어요. ' + pace, '채점기로 O와 X만 봐요.', 'X는 5분 더 고민해요. 정답은 아직 안 봐요.', '내 근거를 해설과 맞대 봐요.', '△와 ✕는 교정을 한 줄 적어요.', '새 어휘와 문법을 정리해요.', x < D21 && '*강의는 문제를 푼 다음에 들어요.'].filter(Boolean) };
    }

    function engBlock(x) {
      const i = idx(x), makeup = dow(x) === 6 && i <= 7 && rest.has(x - 1), d = makeup ? 5 : dow(x), w = week(x), g = stage(x); // makeup: 첫 주 금요일을 쉬면 토요일에 한다
      if (i === 0) return { min: 60, sum: '시작 진단 첫날', steps: ['영어 지침서 부록 A를 펴요.\n단어 90개를 25분 동안 봐요.', '2초 안에 뜻이 나오는 단어에만 동그라미를 쳐요.', '부록 D를 펴요.\n문법 16주제를 15분 동안 봐요.', '주제마다 신호와 행동을 말해요.\n주제마다 확인 문장을 해석해요.', '설명과 해석이 모두 되면 그 주제는 통과로 적어요.', '단어 1칸이 27개 미만이면 초등 어휘부터 해요.', '단어 1칸은 27개 이상이고 2칸이 24개 미만이면 기초 단어장부터 해요.', '단어 2칸이 24개 이상이면 바로 수능 단어장부터 해요.', '부록 B의 신호어를 단어 노트에 새 단어로 넣어요.'] };
      if (i === 1) return { min: 60, sum: '시작 진단 둘째 날', steps: ['평가원 기출 듣기 한 회를 25분 동안 풀어요. 한 번만 들어요.', '고2 학력평가에서 10문항을 35분 동안 풀어요.', '번호는 18~24번, 31번, 32번, 36번이에요.', '풀면서 모르는 단어에 밑줄을 그어요.', '틀린 문항은 밑줄 친 단어의 뜻만 찾아요.\n그 문항을 다시 풀어요.', '듣기 맞은 개수, 지문당 밑줄 수, 다시 풀어 맞은 개수를 적어요.', '*듣기를 세 문항 이상 틀렸으면 Claude에게 알려 주세요.\n*다시 풀어 절반도 못 맞혔으면 Claude에게 알려 주세요.'] };
      const listen = '듣기 한 회를 풀어요.', cut = x >= D42 ? 5 : 10;
      if (d === 0) {
        const st = ['학습 노트 주간 점검에서 이번 주 숫자를 봐요. 모두 20분이에요.', '*같은 문제가 2주 이어졌으면 하나만 고쳐요.', x - 28 > S && '졸업한 단어 20개를 꺼내 봐요.'].filter(Boolean);
        return x >= D7 ? { min: 45, at: '13:10', sum: '듣기 한 회, 주간 점검', steps: [listen, ...st] } : { min: 20, sum: '주간 점검', steps: st };
      }
      const wk = kind(x);
      if (d === 6) {
        if (wk === 'review') return { min: 50, sum: '남은 모의평가 처리', steps: ['남은 모의평가 문항을 처리해요.'] };
        if (wk === 'eng') return { min: 85, sum: '영어 모의고사', steps: ['영어 모의고사 45문항을 70분 동안 풀어요.', '오늘은 채점까지만 해요.', '틀린 문항은 월요일과 화요일에 처리해요.'] };
        if (i <= 7) return null;
        return { min: 50, sum: '듣기 한 회, 지문 확인', steps: ['듣기 한 회를 풀어요.\n틀린 문항을 처리해요. 듣기는 모두 25분이에요.', '기본 유형 다섯 문항을 풀어요.\n틀린 문항을 처리해요. 지문은 모두 25분이에요.', '지문당 밑줄 수를 적어요.', '*새 단어와 문법은 쉬어요.'] };
      }
      const mon = monday(x), proc = (x - mon <= 1 && (sat[mon - 2] === 'eng' || sat[mon - 2] === 'full')) || !c.mockHome && [JUN, AUG].some(m => x - m === 1 || x - m === 2);
      const open = '모의고사에서 틀린 문항의 단어 뜻을 찾아요.\n그 문항을 다시 풀어요.', long = gap(x) > 3;
      if (x >= D7) return { min: 45, at: '13:10', sum: '듣기 한 회, 단어 확인', steps: [listen, '최근 4주에 틀린 단어, 신호어, 여러 뜻 단어를 꺼내요.', '*새 단어는 넣지 않아요.', proc && '*시간이 남으면 토요일 모의고사에서 틀린 문항을 봐요.'].filter(Boolean) };
      const lots = g === 2 ? 15 : w <= 4 ? 50 : 30;
      const words = long ? '오래 쉬었으니 오늘은 새 단어를 넣지 않아요.' : x >= D42 || g === 3 ? '지문에서 만난 단어만 ' + cut + '개까지 넣어요.' : '새 단어를 ' + lots + '개까지 넣어요. ' + (g === 2 ? 10 : w <= 4 ? 50 : 25) + '분이에요.';
      const full = !long && g === 1 && '*옮긴 단어까지 합쳐 ' + (w <= 4 ? 70 : 60) + '개를 넘기지 않아요.';
      const gd = i === 2 ? 1 : makeup && i === 3 ? 2 : d, gt = w <= 4 ? 20 : 15;
      const gram = gd === 5 ? ['이번 주와 지난주 문법을 섞어 ' + gt + '분 풀어요.', '적은 지 7일이 지난 막힌 문장을 다시 해석해요.'] : [gd % 2 ? '새 문법 주제를 ' + gt + '분 공부해요.' : (makeup ? '지난번' : '어제') + ' 배운 문법 주제의 문제를 ' + gt + '분 풀어요.'];
      const gs = gd === 5 ? '문법 섞어 풀기' : gd % 2 ? '문법 새 주제' : '문법 문제', ws = long ? '' : '새 단어 ' + (x >= D42 || g === 3 ? cut : lots) + '개까지';
      const sum = (...a) => a.filter(Boolean).join(', ');
      if (g === 1) return proc ? { min: w <= 4 ? 70 : 40, sum: sum('모의고사 틀린 문항', gs), steps: [open, ...gram] } : { min: w <= 4 ? 70 : 40, sum: sum(ws, gs), steps: [words, ...gram, full].filter(Boolean) };
      const read = proc ? [open, '모의고사 틀린 문항'] : g === 2 ? (d === 2 || d === 4 ? ['듣기 한 회를 풀어요.\n틀린 문항을 처리해요. 모두 30분이에요.', '듣기 한 회'] : ['독해 다섯 문항을 풀어요.\n틀린 문항을 처리해요. 모두 30분이에요.', '독해 다섯 문항']) : ['약한 유형이나 읽기 28문항의 절반을 풀어요. 시간은 40분이에요.', '독해와 듣기 40분'];
      return { min: g === 2 ? 50 : 45, sum: sum(read[1], ws), steps: [words, g === 2 ? '약한 문법 주제나 막힌 문장을 10분 봐요.' : x >= D28 ? '막힌 문장을 5분 봐요.' : '막힌 문장이나 어법 한 문항을 5분 봐요.', read[0]] };
    }

    // 아침에 볼 단어 페이지: 가장 최근, 7일 전, 28일 전. 사흘 넘게 쉬었으면 최근 네 페이지만
    function pages(x) {
      if (gap(x) > 3) { const l = []; for (let y = prevDay(x); y >= S && l.length < 4; y = prevDay(y)) l.push(md(y)); return l.join(', '); }
      return [prevDay(x), x - 7, x - 28].filter((d, i, a) => d >= S && !rest.has(d) && a.indexOf(d) === i).map(md).join(', ');
    }
    const names = l => l.join(', ');
    const and = l => l.length < 2 ? l.join('') : l.slice(0, -1).join(', ') + ((l[l.length - 2].charCodeAt(l[l.length - 2].length - 1) - 0xac00) % 28 ? '과 ' : '와 ') + l[l.length - 1];
    const eun = t => t + ((t.charCodeAt(t.length - 1) - 0xac00) % 28 ? '은' : '는');
    const ye = t => t + ((t.charCodeAt(t.length - 1) - 0xac00) % 28 ? '이에요.' : '예요.');
    function started(x) { return names(['kor', 'math', 'sci', 'soc'].filter(s => x >= subjStart[s]).map(s => SUBJ[s])); }

    // 이유 한 줄. 지침서 2장의 원칙에서 가져온다
    function why(b, x) {
      const sun = dow(x) === 0;
      if (b.id === 'exam' && x === CS) return '연습한 대로 해야 시험 날 흔들리지 않아요.';
      if (b.id === 'eng') return idx(x) < 2 ? '지금 실력을 알아야 시작할 자리를 정할 수 있어요.' : sun ? '숫자를 봐야 다음 주 분량을 정할 수 있어요.' : x < D7 && stage(x) === 1 && dow(x) !== 6 ? '영어는 단어를 먼저 쌓아야 문장이 읽혀요.' : '풀어 봐야 단어가 지문에서 통하는지 알 수 있어요.';
      if (SUBJ[b.id]) return b.weekly ? '한 주 기록을 봐야 다음 주에 고칠 것을 정할 수 있어요.' : b.id === 'kor' ? '스스로 찾은 근거가 가장 오래 남아요.' : '못 푼 문제를 다시 풀어야 실력이 돼요.';
      return { am: '시간을 두고 다시 꺼내야 오래 남아요.', engam: '시간을 두고 여러 번 꺼내야 오래 남아요.', engpm: '시간을 두고 여러 번 꺼내야 오래 남아요.', pm: '노트를 먼저 보면 아는 느낌만 남아요.', lec: '먼저 풀어 봐야 강의에서 볼 곳이 보여요.', vall: '먼저 풀어 봐야 강의에서 볼 곳이 보여요.', his: '한국사를 안 보면 수능 성적 전체가 안 나와요.', exam: '시험처럼 풀어야 시간 쓰는 법을 연습할 수 있어요.', first: '정답을 보기 전에 적어야 내 근거가 그대로 남아요.', rest: '다시 풀 날을 지켜야 오래 남아요.', redo: '다시 풀 날을 지켜야 오래 남아요.' }[b.id] || '';
    }

    function blocks(x) {
      const k = kind(x), out = [], st0 = mins(c.study), slp = mins(c.sleep) <= 300 ? mins(c.sleep) + 1440 : mins(c.sleep), end = slp - c.lead;
      // 할 일은 한 줄에 행동 하나로 나눈다. 별표로 시작하는 줄은 예외라서 맨 뒤에 따로 보여 준다
      const add = (id, at, min, name, steps, o) => {
        const l = (steps || []).join('\n').split('\n').map(t => t.trim()).filter(Boolean), b = Object.assign({ id, at: clock(at), end: min ? clock(at + min) : '', min: min || 0, name, steps: l.filter(t => t[0] !== '*'), ex: l.filter(t => t[0] === '*').map(t => t.slice(1)) }, o);
        b.why = b.steps.length + b.ex.length > 1 ? why(b, x) : ''; out.push(b);
      };
      if (k === 'after' || k === 'prep' || k === 'off') return out;
      if (k === 'csat') {
        add('exam', 520, 0, '수능', ['시험마다 그 과목 운영 카드 한 장만 읽어요.\n읽은 카드는 가방에 넣어요.', '4교시 앞에서는 통합사회와 통합과학 카드를 읽어요.', '카드에 정한 순서와 넘기기 기준대로 풀어요.', '마킹 시각이 되면 풀이를 멈춰요.\n답을 전부 마킹해요.', '*쉬는 시간에 답을 맞춰 보지 않아요.', '4교시 한국사도 꼭 봐요. 안 보면 성적 전체가 안 나와요.'], { sum: '국어, 수학, 영어, 한국사, 사회, 과학' });
        return out;
      }
      const shift = st0 - 450; // 시작 시각을 바꾸면 하루 전체가 함께 움직인다
      const am = () => { if (x > S) add('am', st0, 40, '아침 백지 복습', [(rest.has(x - 1) ? md(prevDay(x)) : '어제') + ' “하루 끝” 칸을 덮어요.\n그 내용을 처음부터 전부 적어요. 과목은 ' + ye(started(prevDay(x))), '딱 한 번만 적어요.', '다 적은 뒤에 노트와 비교해요.', x >= D7 ? '못 떠올린 것은 그 자리에서 떠오를 때까지 적어요. 옮기지는 않아요.' : '못 떠올린 것은 오늘 날짜 노트로 옮겨요.', x >= D21 && x < D7 && '*수학, 과학, 사회의 새 문제 발상은 옮기지 않아요. 그 자리에서 다시 적어요.'].filter(Boolean), { recall: true }); };
      const engAm = at => { if (x > S) add('engam', at, 10, '영어 아침 확인', [at > 900 && '*시험이 모두 끝난 뒤에 해요.', '학습 노트에서 ' + pages(x) + ' 단어를 펴요.', '뜻을 가려요.\n단어마다 뜻을 한 번씩 떠올려요.', x >= D7 ? '못 떠올린 단어는 맞을 때까지 다시 봐요. 옮기지는 않아요.' : '*못 떠올린 단어는 학습 노트가 오늘 페이지로 옮겨 줘요.'].filter(Boolean), { subj: 'eng' }); };
      const tail = () => {
        const map = ['math', 'sci', 'soc'].some(s => subjWeek(s, x) >= 3), mocked = dow(x) === 0 && (sat[x - 1] === 'all' || sat[x - 1] === 'full');
        add('engpm', end - 15, 10, '영어 하루 끝 확인', ['오늘 단어의 뜻을 가려요.\n단어마다 뜻을 한 번씩 떠올려요.', '못 떠올린 단어만 한 번 더 봐요.', '*백지 복습 시각이 됐으면 건너뛰어요.'], { subj: 'eng' });
        add('pm', end, c.lead, '하루 끝 백지 복습', ['오늘 노트를 덮어요.\n배운 것을 “하루 끝” 칸에 전부 적어요. 과목은 ' + ye(started(x)), mocked && '어제 모의고사에서 정리한 교정과 발상도 적어요.', '다 적은 뒤에 노트와 비교해요.', '못 떠올린 것은 5분 더 고민해요.\n그래도 안 떠오르면 노트를 봐요.', '노트를 다시 덮어요.\n떠오를 때까지 적어요.', map && '*소단원을 마친 과목은 개념 지도도 그려요.', '*끝난 뒤에는 AI를 열지 않아요.', '*잘 시각이 되면 멈춰요. 남은 것은 노트로 한 번만 봐요.\n*그런 날이 있으면 다음 날부터 30분 일찍 시작해요.'].filter(Boolean), { recall: true });
        add('sleep', slp, 0, '잠', ['남은 것이 있어도 자요.'], { quiet: true });
      };
      if (k === 'mock' || k === 'all' || k === 'full') {
        am();
        const eng = k !== 'all', real = x >= E3 || x === junSat || x === augSat, r = [...new Set(['math', 'sci', 'soc'].map(s => redo(s, x)).filter(Boolean))].slice(0, 1);
        add('exam', 520, 0, k === 'mock' || x === junSat || x === augSat ? '모의평가' : '모의고사', ['시험 전에 정답을 채점기에 넣어요.\n시험지 사본을 남겨요.', x >= E3 && '*운영 카드가 있으면 시험 전에 읽어요.', '8시 40분에 국어를 시작해요. 80분이에요.', '이어서 수학을 100분 동안 풀어요.', eng && '점심 뒤에 영어를 70분 동안 풀어요.', x >= E3 && '*할 수 있으면 한국사 자리에 기출 한 회를 풀어요.', '사회와 과학을 40분씩 풀어요.', '수능 날 쓸 아날로그 시계로 시간을 재요.', real && '쉬는 시간과 점심도 수능처럼 지켜요.', !real && '*안 배운 단원은 건너뛰어요.', 'AI는 하루 종일 닫아요.'].filter(Boolean), { subj: 'exam', sum: '국어, 수학, ' + (eng ? '영어, ' : '') + '사회, 과학' });
        const t = eng ? 1050 : 900;
        add('first', t, 90, '채점과 1차 처리', k === 'mock' ? ['오늘은 채점까지 해요. 정리는 토요일에 해요.'] : ['채점 전에 국어 답과 근거를 한 줄씩 적어요.', x > junSat && (x >= D28 ? '운영 실수를 적어요.' : '헷갈린 문제와 찍은 문제를 운영 기록에 적어요.'), '모든 과목을 채점해요.', '국어 X는 5분 더 고민해요. 정답은 아직 안 봐요.', '수학, 과학, 사회는 ○, △, ✕로 나눠요.\n✕는 힌트까지 봐요.', x < D21 && '*다시 풀 날은 학습 노트가 잡아 줘요.', eng && '영어는 채점까지만 해요.', '*나머지 정리는 내일 해요.'].filter(Boolean), { subj: 'exam', sum: '채점, 국어 5분 재고민, 분류와 힌트' });
        add('rest', eng ? 1170 : 1020, 60, '남은 것', k === 'mock' ? ['다시 풀 날이 오늘인 문제를 풀어요.', '못 하면 내일 이틀 치를 해요.'] : [...r, '국어 어휘와 문법을 정리해요.'], { subj: 'exam', sum: (r.length ? '다시 풀 문제, ' : '') + '국어 어휘와 문법 정리' });
        engAm(eng ? 1235 : 1085);
        tail();
        return out;
      }
      am(); engAm(st0 + 40);
      const sch = school(x);
      // 저녁 마무리 칸. 한국사 인강 기간의 평일에는 앞쪽에 한국사를 넣는다 (기록.json 설정의 history)
      const buf = (at, min) => {
        const hs = c.history, m = hs && k === 'week' && x >= n(hs.시작) && x <= n(hs.끝) ? hs.분 : 0;
        if (m) add('his', at, m, '한국사 인강', ['30일 속성 인강을 하루 치 들어요. 1.5배속이에요.', '백지 복습 시각이 되면 멈춰요.'], { sum: '30일 속성 인강 하루 치' });
        add('buf', at + m, min - m, '남은 것 마무리', ['다 했으면 쉬어요.'], { quiet: true });
      };
      if (sch) {
        const e = engBlock(x), home = mins(sch === 'half' ? sc.낮까지인날집 : sc.집), kb = korBlock(x);
        add('school', mins(sc.수업시작), mins(sch === 'half' ? sc.낮까지인날끝 : sc.수업끝) - mins(sc.수업시작), '학교', ['수업 시간은 임시예요.'], { quiet: true });
        const full = (s, at, min) => { const b = subjectBlock(s, x); add(s, at, min, b.name, b.steps, { subj: s, top: b.top, sum: b.sum }); };
        if (sch === 'half') {
          add('eng', home + 20, e.min, '영어', e.steps, { subj: 'eng', sum: e.sum });
          add('kor', home + 80, 80, '국어', kb.steps, { subj: 'kor', sum: kb.sum });
          full('math', home + 170, 80); full('sci', home + 260, 80); full('soc', home + 390, 80);
          buf(home + 480, 60);
        } else {
          const m = mainSubj(x), rest = ['math', 'sci', 'soc'].filter(s => s !== m && x >= subjStart[s]);
          const re = rest.flatMap(s => [redo(s, x), mockRedo(s, x)].filter(Boolean).map(t => SUBJ[s] + ': ' + t));
          add('kor', home, 60, '국어', [...kb.steps, '새 문제는 한 시간 안에 처리할 만큼만 풀어요.'], { subj: 'kor', sum: kb.sum });
          { const b = subjectBlock(m, x, { short: true }); add(m, home + 100, 70, b.name, b.steps, { subj: m, top: b.top, sum: b.sum }); }
          if (re.length) add('redo', home + 180, 35, '나머지 두 과목 다시 풀기', [...re, '*새 문제는 풀지 않아요.', '*다 못 하면 다음 날 해요.'], { subj: 'redo' });
          add('eng', home + 225, e.min, '영어', e.steps, { subj: 'eng', sum: e.sum });
        }
        tail();
        return out;
      }
      let kb = korBlock(x);
      const alone = x < subjStart.math, learn = b => x < D21 && !b.recall && k !== 'review';
      if (k === 'review') kb = { name: '국어', sum: '모의평가 정리', steps: ['모의평가를 해설과 맞대 보고 교정을 적어요.'] };
      else if (learn(kb)) kb.steps.push(...TALK);
      add('kor', 520 + shift, alone ? 200 : 100, kb.name, kb.steps, { subj: 'kor', weekly: kb.recall, sum: kb.sum });
      const three = (s, at, min) => {
        if (x < subjStart[s]) return;
        const b = k === 'review' ? { name: SUBJ[s], sum: '모의평가 정리', steps: [redo(s, x), '모의평가를 정리해요.\n틀린 문제를 다시 풀어요.'].filter(Boolean) } : subjectBlock(s, x);
        if (learn(b) && (s !== 'math' || dow(x) === 0)) b.steps.push(...TALK);
        add(s, at + shift, min, b.name, b.steps, { subj: s, weekly: b.recall, top: b.top, sum: b.sum });
      };
      three('math', 640, 100);
      const e = engBlock(x);
      if (e) add('eng', e.at ? mins(e.at) : 800 + shift, e.min, '영어', e.steps, { subj: 'eng', weekly: dow(x) === 0 || dow(x) === 6, sum: e.sum });
      // 과학을 시작하기 전 오후는 비워 두고, 국어와 수학이 밀렸을 때 쓴다
      if (x >= subjStart.math && x < subjStart.sci && dow(x) !== 0 && !(c.extra || []).some(t => x >= n(t.시작) && x <= n(t.끝))) add('slack', 890 + shift, 90, '밀린 국어와 수학', ['밀린 것이 없으면 쉬어요.'], { quiet: true });
      // 과학 양이 많아 개념완성이 끝날 때까지 과학을 길게, 사회를 짧게 (기록.json 설정의 sciLong)
      const long = c.sciLong && dow(x) !== 0 && x <= n(c.sciLong.끝) ? c.sciLong.더 : 0;
      three('sci', 890, 90 + long); three('soc', 990 + long, 90 - long);
      // 정한 기간에만 넣는 칸 (기록.json 설정의 extra). 일요일과 모의고사 날에는 없다
      (c.extra || []).forEach(t => { if (dow(x) !== 0 && x >= n(t.시작) && x <= n(t.끝)) add(t.id, mins(t.시각) + shift, t.분, t.이름, t.할일, { subj: t.과목 }); });
      // 수학 강의: 사회를 시작하기 전에는 비어 있는 사회 자리, 그 뒤에는 저녁 60분. 수능 3주 전에 멈춘다
      const lec = dow(x) !== 0 && k !== 'review' && x >= subjStart.math && x < D21, eve = lec && x >= subjStart.soc;
      const lecSteps = ['1.5배속으로 들어요.', '문제가 나오면 강의를 멈춰요.\n그 문제를 먼저 풀어요.', '*못 푼 문제에는 표시해요. 다음 수학 시간에 풀어요.', ...TALK];
      if (lec) add('lec', (eve ? 1170 : 990) + shift, eve ? 60 : 90, '수학 강의', lecSteps, { subj: 'math', sum: '새 강의 이어서 듣기' });
      buf((eve ? 1240 : 1170) + shift, eve ? 85 : 90);
      tail();
      return out;
    }

    // 날짜가 있는 일. nm은 짧은 이름, big이 참이면 주와 달 제목에 쓴다, cal은 달력 칸에 넣는 말
    const ev = [];
    const E = (x, nm, t, big, tone, cal) => { if (x >= S && x <= CS) ev.push({ x, date: iso(x), nm, t, big: big ? nm : '', tone, cal: cal || '' }); };
    const less = '영어는 하루 90분에서 60분으로 줄여요.';
    E(S, '국어와 영어 시작', '국어와 영어를 시작해요. 이틀 동안 영어 시작 진단을 해요.', 1, 'start', '시작');
    E(subjStart.math, '수학 시작', '수학을 시작해요.', 1, 'start', '수학');
    E(subjStart.sci, '과학과 사회 시작', '과학과 사회를 시작해요.' + (subjStart.sci === base + 28 ? ' ' + less : ''), 1, 'start', '과학 사회');
    if (subjStart.sci !== base + 28) E(base + 28, '영어 60분으로', less, 0, 'turn');
    let allN = 0;
    Object.keys(sat).map(Number).sort((a, b) => a - b).forEach(x => {
      if (sat[x] === 'all') { allN++; const nm = (allN === 1 ? '첫 ' : '') + '전 과목 모의고사'; E(x, nm, nm + '를 봐요. 영어는 빼고 네 과목이에요.', allN === 1, 'exam'); }
      if (sat[x] === 'eng') E(x, '영어 모의고사', '영어 모의고사를 봐요.', 0, 'eng');
      if (sat[x] === 'full' && x !== junSat && x !== augSat) E(x, '전 과목과 영어 모의고사', '다섯 과목 모의고사를 봐요.', 0, 'exam');
      if (sat[x] === 'review') E(x, '모의평가 정리', '모의평가를 정리해요.', 0, 'exam');
    });
    terms.forEach(([a, b], i) => {
      E(a, (i + 1) + '학기 시작', (i + 1) + '학기를 시작해요. 한 과목만 들어요. 날짜와 요일은 임시예요.', 0, 'turn');
      E(b, (i + 1) + '학기 끝', (i + 1) + '학기가 끝나요. 날짜는 임시예요.', 0, 'turn');
    });
    E(E2, '영어 2단계 시작', '영어 2단계를 시작해요. 이제 독해와 듣기를 매일 해요.', 1, 'eng');
    [['6월 모의평가', JUN, junSat], ['하반기 모의평가', AUG, augSat]].forEach(([nm, d, t]) => {
      if (c.mockHome) E(t, nm, nm + '를 집에서 봐요. 실제 시험 날짜는 ' + md(d) + '로 어림했어요.', 1, 'exam');
      else E(d, nm, nm + '를 봐요. 날짜는 공고 전이라 어림한 거예요.', 1, 'exam');
    });
    if (c.history) E(n(c.history.시작), '한국사 시작', '한국사 30일 속성 인강을 시작해요. ' + md(n(c.history.끝)) + '까지 평일 저녁마다 들어요.', 0, 'turn');
    E(E3, '매주 실전', '모의고사를 매주 봐요. 다섯 과목 모두 마지막 단계로 넘어가요.', 1, 'start', '매주 실전');
    E(D42, '수능 6주 전', '수능 6주 전이에요. 영어 새 단어는 지문에서 만난 것만 하루 5개까지 넣어요.', 0, 'turn');
    E(D28, '수능 4주 전', '수능 4주 전이에요. 이제 운영 카드의 숫자를 바꾸지 않아요.', 1, 'turn');
    E(D21, '수능 3주 전', '수능 3주 전이에요. 수학, 과학, 사회는 새 오답 기록과 새 개념 강의를 멈춰요.', 0, 'turn');
    E(D7, '마지막 주', '마지막 주예요. 못 떠올린 것을 옮기지 않고 그 자리에서 끝내요.', 1, 'turn');
    E(CS, '수능', '수능 날이에요.', 1, 'exam');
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
      const at = x => x >= a && x <= b, three = ['math', 'sci', 'soc'];
      const who = k => and((k < 3 ? three : ['kor', 'eng', ...three]).filter(s => subjWeek(s, b) === k).map(s => SUBJ[s]));
      if (w === 1) notes.push('이번 주는 국어와 영어만 해요. 비는 시간은 일부러 비워 뒀어요.', '첫날은 아침 백지 복습이 없어요. 하루 끝 백지 복습은 첫날부터 해요.', 'AI는 과목마다 처음 2주 동안 비서로만 써요. 인강 뒤 대화는 첫 주부터 해요.');
      const early = who(1), second = who(2), full3 = and(three.filter(s => subjWeek(s, b) === 3).map(s => SUBJ[s]));
      if (early) notes.push(eun(early) + ' 첫 주라 개념, 새 문제, 발상 한 줄까지만 해요.\n7일 뒤 다시 풀기는 다음 주부터 해요.');
      if (second) notes.push(eun(second) + ' 이번 주부터 7일 뒤 다시 풀기를 해요.');
      if (full3) notes.push(eun(full3) + ' 이번 주부터 전부 해요.\n더하는 것은 태그, 이름표, 교정, 개념 지도예요.\n일요일에는 주간 백지 복습도 더해요.');
      if (who(3)) notes.push(eun(who(3)) + ' 이번 주부터 AI 검사관과 질문자도 써요.');
      if (who(5)) notes.push(eun(who(5)) + ' 이번 주부터 AI 설명자와 출제자도 써요.');
      const offs = []; for (let x = a; x <= b; x++) if (rest.has(x)) offs.push(md(x));
      if (offs.length) notes.push(offs.join(', ') + '에는 쉬어요.\n다음 날 아침에는 마지막으로 공부한 날의 하루 끝 내용을 적어요.');
      if (w === 2) notes.push('하루 끝 백지 복습의 시작 시각을 다시 정해요.\n잘 시각에서 지난주 가장 오래 걸린 시간을 빼요.');
      if (w === 3) notes.push('국어는 지난 2주 평균을 “평소 분량”으로 정해요.');
      if (w === 4) notes.push('국어는 풀이 습관이 잡혔으면 실전의 1.5배쯤으로 시간을 재요.\n2주 동안 ○ 비율이 안 떨어지고 백지 실패가 줄면 잡힌 거예요.');
      if (w === 5) notes.push('영어 새 단어를 하루 50개에서 30개로 줄여요.\n영어 아침 확인에서 28일 전 단어도 봐요.');
      const sch = []; for (let x = a; x <= b; x++) sch.push(school(x));
      const had = w > 1 && [...Array(7)].some((_, i) => school(a - 7 + i));
      if (sch.some(Boolean) && terms.some(([t]) => monday(t) === monday(b))) notes.push('이번 주부터 ' + names(sc.수업요일.map(d => DOW[d] + '요일')) + '에 학교 수업이 있어요. 요일과 시간은 임시예요.', '수업 있는 날도 다섯 과목을 다 해요. 과목마다 조금씩 짧게 해요.');
      if (!sch.some(Boolean) && had) notes.push('이번 주는 학교 수업이 없어요. 평일은 모두 종일 공부해요.');
      const prev = sat[a - 2];
      if (at(E2)) notes.push('영어 새 단어를 하루 15개로 줄여요.', '영어 독해는 월, 수, 금에 30분씩 해요. 듣기는 화, 목에 30분씩 해요.', '영어 지침서 부록 C의 여러 뜻 단어도 새 단어로 넣어요.', '고2 지문에서 모르는 단어가 평균 8개를 넘으면 1단계를 최대 2주 더 해요.');
      if (at(E2 + 14)) notes.push('영어 2단계를 미뤘다면 이번 주에는 넘어가요.\n그때는 새 단어를 20개로 늘려요.\n그때는 독해를 네 문항으로 줄여요.');
      if ((prev === 'all' || prev === 'full') && a - 2 < D21) notes.push('지난 모의고사에서 적은 문제를 다시 풀어요.\n수학은 월요일, 과학은 화요일, 사회는 수요일에 풀어요.');
      if (prev === 'eng' || (prev === 'full' && a < D7)) notes.push('영어 모의고사에서 틀린 문항은 월요일과 화요일에 처리해요.');
      if (c.sciLong && at(n(c.sciLong.끝) + 1)) notes.push('개념을 한 바퀴 돈 과목은 개념과 분석에 절반, 실전에 절반을 써요.');
      if (a === E3) notes.push('국어는 문항당 약 1.8분으로 풀어요.', '수학, 과학, 사회는 실전에 7, 개념과 분석에 3을 써요.', '영어는 45문항을 70분 안에 푸는 연습을 해요.', '시험 운영 측정을 아직 안 했으면 이번 주에는 시작해요.');
      if (at(junSat + 2)) notes.push('모의고사를 이제 3주에 한 번 봐요.', '국어는 늦어도 이번 주부터 제재 태그와 고난도 돌파를 써요.', '수학, 과학, 사회는 다음 모의고사부터 시험 운영 측정을 시작해요.');
      const runs = Object.keys(sat).map(Number).filter(x => x > junSat && (sat[x] === 'all' || sat[x] === 'full')).sort((x, y) => x - y);
      if (runs[2] && at(runs[2] + 2)) notes.push('운영 측정을 세 번 했으면 시간 배분을 고쳐요.\n과목마다 운영 카드를 한 장 적어요.\n다섯 번까지 재고 나서 적어도 돼요.');
      if (at(first) && sat[first] === 'all') notes.push('토요일 8시 40분에 첫 모의고사를 봐요. 안 배운 단원은 건너뛰어요.');
      if (at(D28)) notes.push('일요일에는 운영 카드 내용을 이름만 보고 적어요.');
      if (at(D21)) notes.push('국어, 수학, 과학, 사회의 포장 지도 채우기도 멈춰요.', 'AI 설명자는 다섯 과목 모두 꺼요.', '이미 적어 둔 문제는 날짜대로 다시 풀어요.');
      if (at(D7)) notes.push('속도 훈련과 국어 28일 뒤 확인을 멈춰요.', '영어 듣기는 매일 13시 10분에 한 회 풀어요. 새 단어는 넣지 않아요.', 'AI는 출제자만 써도 돼요. 나머지는 닫아요.', '남는 시간에는 교정, 발상 한 줄, 개념을 백지 복습으로 꺼내요.');
      if (c.mockHome) [[JUN, junSat], [AUG, augSat]].forEach(([d, t]) => {
        if (at(t)) notes.push('토요일 8시 40분부터 집에서 모의평가를 수능 시간표대로 봐요.', '실제 시험은 ' + md(d) + '로 어림했어요. 토요일까지 문제와 등급컷 기사를 보지 않아요.');
      });
      else if (at(JUN) || at(AUG)) notes.push('모의평가 날은 채점까지만 하고 토요일에 정리해요.', '영어 처리는 다음 평일 이틀 동안 해요.');
      const bigs = list.map(e => e.big).filter(Boolean);
      const sEv = list.find(e => dow(e.x) === 6 && e.tone !== 'start' && e.tone !== 'turn');
      let title = bigs.length ? names(bigs.slice(0, 2)) : sEv ? sEv.nm : '평소 순서로';
      if (!bigs.length && !sEv && w > 1) { const k = three.filter(s => subjWeek(s, a) === 2 || subjWeek(s, a) === 3).map(s => SUBJ[s]); if (k.length) title = and(k) + ' 자리 잡기'; }
      if (!notes.length) notes.push('지난주와 같은 순서로 이어 가요.');
      return { w, a, b, key: iso(monday(b)), title, notes: notes.join('\n').split('\n'), events: list };
    }

    function mockCount(a, b) {
      const c = { all: 0, eng: 0, full: 0 };
      Object.keys(sat).map(Number).forEach(x => { if (x !== junSat && x !== augSat && x >= a && x <= b && c[sat[x]] !== undefined) c[sat[x]]++; });
      return c.full ? '매주 다섯 과목 모의고사' : [c.all && '전 과목 모의고사 ' + c.all + '회', c.eng && '영어 모의고사 ' + c.eng + '회'].filter(Boolean).join(', ') || '평소 순서로';
    }
    function months() {
      const out = [], s = new Date(S * DAY), e = new Date(CS * DAY);
      for (let y = s.getUTCFullYear(), m = s.getUTCMonth(); y < e.getUTCFullYear() || (y === e.getUTCFullYear() && m <= e.getUTCMonth()); m === 11 ? (y++, m = 0) : m++) {
        const a = Date.UTC(y, m, 1) / DAY, b = Date.UTC(y, m + 1, 0) / DAY, list = ev.filter(v => v.x >= a && v.x <= b);
        const bigs = list.map(v => v.big).filter(Boolean);
        const weeks = [];
        for (let w = week(Math.max(a, S)); w <= week(Math.min(b, CS)); w++) weeks.push(w);
        out.push({ key: y + '-' + String(m + 1).padStart(2, '0'), y, m: m + 1, a, b, events: list, weeks, title: bigs.length ? names(bigs.slice(0, 3)) : mockCount(a, b) });
      }
      return out;
    }

    return { idx, mathToday, school, mainSubj, D7, D21, stage, subjWeek, cfg: c, S, CS, base, subjStart, week, lastWeek, weekRange, weekInfo, months, blocks, kind, KIND, events: ev, sat };
  }
  root.Plan = { make, DEFAULTS, SUBJ, DOW, n, iso, dow, md, monday, clock, mins };
  if (typeof module !== 'undefined') module.exports = root.Plan;
})(typeof window !== 'undefined' ? window : globalThis);

window.Plan.version = '05104aee';
