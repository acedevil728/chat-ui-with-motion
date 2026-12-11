// 예시 시나리오 (과제정의서 §6.7). 모두 합성 데이터이다.
// 백엔드 없이 화면을 시연하기 위한 재생 데이터이며, 실제 Agent 결과가 아니다.
import { Script, rng, series, times } from '@/api/mock/script'
import { type AlarmReport, alarmDisplay } from './alarmReport'

/** 데모용 예시 알람 (mockApi 가 ExampleInput 으로 변환) */
export interface ExampleAlarm {
  id: string
  scenario: string
  label: string
  kind: '장애' | '정상 사유' | '정상 범위' | 'DB' | '리소스'
  input: string
}

export interface Scenario {
  example: ExampleAlarm
  /** 입력 문자열에서 이 시나리오를 고를지 판단 */
  match: (input: string) => boolean
  build: (analysisId: string) => Script
}

const MODEL = { provider: 'claude', model: 'claude-opus-5-5' }

function trace(s: Script, elapsed: number, inTok: number, outTok: number): AlarmReport['trace'] {
  return { ...MODEL, tool_calls: s.toolCalls, elapsed_sec: elapsed, input_tokens: inTok, output_tokens: outTok }
}

// ================================================================ S3 RV seq gap
const s3: Scenario = {
  example: {
    id: 'S3',
    scenario: 'S3',
    label: 'PRC-E-4030 RV 시퀀스 누락',
    kind: '장애',
    input:
      '2026-12-01 09:10:23.456 ERROR [PHT-PRC-01] [prc-p03] [RvResultListener:211] ALARM code=PRC-E-4030 lot=L2612010A eqp=PHT-SCN-02 txid=TX20261201091022-0457 msg="RV sequence gap expected=18232 actual=18240"',
  },
  match: (i) => i.includes('PRC-E-4030'),
  build(id) {
    const s = new Script()
    const r = rng(3)
    const t = times('2026-12-01T08:50:00+09:00', 31, 1)

    s.step('definition', () => {
      s.tool('lookup_alarm', { alarm_code: 'PRC-E-4030' })
      s.evidence({
        id: 'E1',
        kind: 'code',
        title: 'RV 수신 시퀀스 검사',
        summary: '직전 seq + 1이 아니면 PRC-E-4030 발생',
        file: 'processor/src/main/java/com/pht/prc/rv/RvResultListener.java',
        start_line: 203,
        lang: 'java',
        highlight: [211, 212],
        code: `    @Override
    public void onMsg(TibrvListener listener, TibrvMsg msg) {
        long seq = msg.getAsLong("SEQ_NO", -1);
        String lotId = msg.getAsString("LOT_ID", "");
        // 집계 결과 갱신까지 같은 콜백 스레드에서 처리한다
        aggregateService.apply(lotId, toResult(msg));

        long lastSeq = seqStore.last(subject);
        if (seq != lastSeq + 1) {
            alarm.raise("PRC-E-4030", lotId, "RV sequence gap expected=" + (lastSeq + 1) + " actual=" + seq);
        }
        seqStore.update(subject, seq);
    }`,
      })
      s.end('ok', '등록 알람 (E · RV) · 발생 위치 RvResultListener.java:211', 900)
    })

    s.step('code', () => {
      s.tool('read_file', { path: 'processor/src/main/java/com/pht/prc/rv/RvResultListener.java', start: 180, end: 240 })
      s.tool('read_file', { path: 'docs/ops/rv_operation_guide.md' }, 500)
      s.end('ok', '수신 콜백에서 집계까지 동기 처리 → 처리 지연 시 slow consumer 가능 (운영 문서 §3)', 2100)
    })

    s.step('splunk', () => {
      s.tool('splunk_trace', { lot_id: 'L2612010A', around_time: '2026-12-01T09:10:23+09:00' })
      s.tool('splunk_search', {
        spl: 'index=pht_app sourcetype=pht:rv host=PHT-PRC-01 (DATALOSS OR "slow consumer")',
        earliest: '2026-12-01T09:00:00',
        latest: '2026-12-01T09:20:00',
      })
      s.evidence({
        id: 'E2',
        kind: 'log',
        title: 'PHT-PRC-01 RV advisory',
        summary: '09:09~09:11 DATALOSS advisory 3건, slow consumer 경고',
        lines: [
          { ts: '09:08:51.204', level: 'WARN', source: 'pht:rv', text: 'RV.WARN.SYSTEM.CLIENT.SLOWCONSUMER pending=1024 limit=1024 subject=PHT.SCN.RESULT' },
          { ts: '09:09:12.880', level: 'ERROR', source: 'pht:rv', text: 'RV.ERROR.SYSTEM.DATALOSS.INBOUND.BCAST lost=3 host=PHT-PRC-01' },
          { ts: '09:09:47.031', level: 'ERROR', source: 'pht:rv', text: 'RV.ERROR.SYSTEM.DATALOSS.INBOUND.BCAST lost=4 host=PHT-PRC-01' },
          { ts: '09:10:22.517', level: 'ERROR', source: 'pht:rv', text: 'RV.ERROR.SYSTEM.DATALOSS.INBOUND.BCAST lost=1 host=PHT-PRC-01' },
          { ts: '09:10:23.456', level: 'ERROR', source: 'pht:prc', text: 'ALARM code=PRC-E-4030 lot=L2612010A expected=18232 actual=18240' },
        ],
      })
      s.end('warn', 'Lot 추적: SND 송신 정상, PRC-01에서만 DATALOSS 발생', 3400)
    })

    s.step('db', () => {
      s.tool('read_query', { sql: "SELECT SEQ_NO, LOT_ID, RESULT, SEND_DT FROM TB_RV_SEND_HIST WHERE SEQ_NO BETWEEN 18230 AND 18241 ORDER BY SEQ_NO" })
      s.evidence({
        id: 'E3',
        kind: 'query',
        source: 'db',
        title: '송신 이력 (SND)',
        summary: 'seq 18232~18239 모두 송신 성공',
        query: 'SELECT SEQ_NO, LOT_ID, RESULT, SEND_DT\n  FROM TB_RV_SEND_HIST\n WHERE SEQ_NO BETWEEN 18230 AND 18241\n ORDER BY SEQ_NO',
        columns: ['SEQ_NO', 'LOT_ID', 'RESULT', 'SEND_DT'],
        rows: Array.from({ length: 12 }, (_, i) => [18230 + i, 'L2612010A', 'SUCCESS', `09:09:${String(5 + i * 4).padStart(2, '0')}`]),
      })
      s.tool('read_query', { sql: "SELECT RECV_SERVER, COUNT(*) FROM TB_RV_RECV_HIST WHERE SEQ_NO BETWEEN 18232 AND 18239 GROUP BY RECV_SERVER" })
      s.evidence({
        id: 'E4',
        kind: 'query',
        source: 'db',
        title: '수신 이력 대조 (PRC)',
        summary: '같은 seq를 PRC-02는 8건 모두 수신, PRC-01은 0건',
        query: 'SELECT RECV_SERVER, COUNT(*) AS CNT\n  FROM TB_RV_RECV_HIST\n WHERE SEQ_NO BETWEEN 18232 AND 18239\n GROUP BY RECV_SERVER',
        columns: ['RECV_SERVER', 'CNT'],
        rows: [
          ['PHT-PRC-01', 0],
          ['PHT-PRC-02', 8],
        ],
      })
      s.tool('read_query', { sql: "SELECT JOB_ID, SERVER_ID, START_DT, END_DT FROM TB_BATCH_JOB_HIST WHERE START_DT >= '2026-12-01 08:30'" })
      s.evidence({
        id: 'E5',
        kind: 'query',
        source: 'db',
        title: '배치 이력',
        summary: '집계 배치 AGG_HOURLY가 PRC-01에서 09:05~09:14 실행',
        query: "SELECT JOB_ID, SERVER_ID, START_DT, END_DT, STATUS\n  FROM TB_BATCH_JOB_HIST\n WHERE START_DT >= '2026-12-01 08:30'",
        columns: ['JOB_ID', 'SERVER_ID', 'START_DT', 'END_DT', 'STATUS'],
        rows: [
          ['AGG_HOURLY', 'PHT-PRC-01', '09:05:00', '09:14:12', 'SUCCESS'],
          ['PURGE_TMP', 'PHT-PRC-02', '08:30:00', '08:31:40', 'SUCCESS'],
        ],
      })
      s.end('warn', 'SND 송신 성공 · PRC-01만 수신 누락 · 같은 시간대 집계 배치 실행', 2600)
    })

    s.step('resource', () => {
      s.tool('server_snapshot', { server_id: 'PHT-PRC-01', around_time: '2026-12-01T09:10:23+09:00', window_min: 20 })
      s.evidence({
        id: 'E6',
        kind: 'series',
        title: 'PHT-PRC-01 CPU 사용률',
        summary: '배치 시작(09:05) 직후 90% 이상 유지',
        unit: '%',
        threshold: { value: 80, label: '알람 기준 80%' },
        markers: [
          { time: t[15], label: '배치 시작' },
          { time: t[20], label: 'PRC-E-4030' },
        ],
        series: [{ name: 'CPU', points: series(t, (i) => (i >= 15 && i <= 24 ? 88 + r() * 8 : 34 + r() * 10)) }],
      })
      s.end('warn', '배치 실행 구간 CPU 90% 내외 → 수신 콜백 처리 지연과 일치', 1500)
    })

    s.step('cases', () => {
      s.tool('search_similar_cases', { text: 'RV sequence gap DATALOSS slow consumer batch', alarm_code: 'PRC-E-4030' })
      s.evidence({
        id: 'E7',
        kind: 'case',
        title: '과거 조치 사례',
        case_id: 'ACT-2026-0917',
        similarity: 0.86,
        occurred: '2026-09-17',
        root_cause: '집계 배치와 수신 리스너 동시 실행으로 slow consumer → RV 유실',
        action: '누락 seq 재전송 요청, 배치 시간대 분리',
      })
      s.end('ok', '유사 사례 1건 (유사도 0.86)', 1200)
    })

    s.step('report', () => {
      s.end('ok', '원인 후보 1순위 신뢰도 높음', 2200, 200)
    })

    s.report(`## 결론
**집계 배치(AGG_HOURLY)가 PHT-PRC-01에서 RV 수신과 같은 시간대에 실행되어 수신 처리가 밀렸고, slow consumer 상태에서 RV 메시지가 유실**되었습니다. RV는 non-buffered이므로 유실된 seq는 자동 복구되지 않습니다.

## 근거
- 알람은 수신 콜백에서 직전 seq + 1이 아닐 때 발생하며, 같은 콜백 스레드에서 집계까지 처리합니다 [E1]
- 09:09~09:11 사이 PRC-01에서만 DATALOSS advisory 3건과 slow consumer 경고가 있습니다 [E2]
- SND는 seq 18232~18239를 모두 송신했고 [E3], 같은 seq를 PRC-02는 모두 받았지만 PRC-01은 받지 못했습니다 [E4]
- 같은 시간대(09:05~09:14)에 PRC-01에서 집계 배치가 실행됐고 [E5], CPU가 90% 안팎을 유지했습니다 [E6]
- 2026-09-17 같은 유형 사례가 있습니다 [E7]

## 조치
1. 누락 seq **18232~18239** 재전송 요청 (Lot L2612010A)
2. AGG_HOURLY 실행 서버를 수신 서버와 분리하거나 시간대 조정
3. 수신 콜백에서 집계를 비동기 큐로 분리 (RvResultListener.java:208)
`)
    s.done(alarmDisplay({
      analysis_id: id,
      alarm: { alarm_id: 'ALM-20261201-000123', code: 'PRC-E-4030', occur_time: '2026-12-01T09:10:23+09:00', server: 'PHT-PRC-01', lot_id: 'L2612010A', eqp_id: 'PHT-SCN-02' },
      definition: {
        registered: true,
        level: 'E',
        type: 'RV',
        standard_action: '누락 seq 확인 후 재전송 요청',
        code_locations: [{ file: 'processor/.../RvResultListener.java', line: 211, condition: 'seq != lastSeq + 1' }],
      },
      root_cause_candidates: [
        { rank: 1, category: 'RV_RECEIVER_OVERLOAD', cause: '집계 배치로 수신 처리 지연 → slow consumer → RV 유실', confidence: 'high', evidence: ['E1', 'E2', 'E3', 'E4', 'E5', 'E6', 'E7'] },
        { rank: 2, category: 'RV_NETWORK', cause: 'PRC-01 네트워크 구간 패킷 손실', confidence: 'low', evidence: ['E4'] },
      ],
      verdict: 'fault',
      no_action_needed: false,
      actions: ['누락 seq 18232~18239 재전송 요청', '집계 배치 시간대·서버 분리', '수신 콜백의 집계 처리를 비동기로 분리'],
      need_check: ['재전송 후 Lot L2612010A 집계 결과 정합성'],
      masking: [],
      trace: trace(s, 41.2, 48210, 2140),
    }))
    return s
  },
}

// ================================================================ S15 대용량 파일 → swap
const s15: Scenario = {
  example: {
    id: 'S15',
    scenario: 'S15',
    label: 'MON-W-6002 swap 증가 (대용량 파일)',
    kind: '리소스',
    input:
      '2026-12-03 14:22:05.118 WARN [PHT-PRS-02] [mon-agent] [ResourceWatcher:88] ALARM code=MON-W-6002 server=PHT-PRS-02 msg="swap usage 18.4% (threshold 10%) mem=93.1%"',
  },
  match: (i) => i.includes('MON-W-6002') || i.includes('PRS-W-2301'),
  build(id) {
    const s = new Script()
    const r = rng(15)
    const t = times('2026-12-03T13:52:00+09:00', 41, 1)

    s.step('definition', () => {
      s.tool('lookup_alarm', { alarm_code: 'MON-W-6002' })
      s.end('ok', '등록 알람 (W · RES) · swap 사용률 > 메모리의 10%', 800)
    })
    s.step('code', () => {
      s.tool('grep', { pattern: 'assign\\(', path: 'parser/src/main/java/com/pht/prs' })
      s.tool('read_file', { path: 'parser/src/main/java/com/pht/prs/dispatch/FileAssigner.java', start: 30, end: 60 })
      s.evidence({
        id: 'E1',
        kind: 'code',
        title: '파싱 프로세스 할당 로직',
        summary: '라운드로빈 할당, 파일 크기를 고려하지 않음',
        file: 'parser/src/main/java/com/pht/prs/dispatch/FileAssigner.java',
        start_line: 38,
        lang: 'java',
        highlight: [42, 43],
        code: `    public ParserProcess assign(CollectedFile file) {
        List<ParserProcess> alive = registry.alive(serverId);
        // TODO 파일 크기 기반 분배 검토
        int idx = (int) (counter.getAndIncrement() % alive.size());
        ParserProcess p = alive.get(idx);
        p.enqueue(file);          // 파일 전체를 메모리에 적재 후 파싱
        return p;
    }`,
      })
      s.tool('read_file', { path: 'docs/ops/server_resource_guide.md' }, 400)
      s.end('warn', '크기 무관 라운드로빈 할당 → 대용량 파일이 한 서버에 몰릴 수 있음', 2300)
    })
    s.step('splunk', () => {
      s.tool('splunk_search', { spl: 'index=pht_app host=PHT-PRS-02 (sourcetype=pht:prs OR sourcetype=pht:mon) earliest=-30m' })
      s.evidence({
        id: 'E2',
        kind: 'log',
        title: 'PHT-PRS-02 로그',
        summary: 'Full GC 지연과 파싱 지연 경고',
        lines: [
          { ts: '14:12:40.022', level: 'INFO', source: 'pht:prs', text: '[prs-p04] load file=SCN02_EVT_20261203_1410.xml size=4.6GB' },
          { ts: '14:13:02.511', level: 'INFO', source: 'pht:prs', text: '[prs-p11] load file=SCN05_EVT_20261203_1410.xml size=3.9GB' },
          { ts: '14:13:30.090', level: 'INFO', source: 'pht:prs', text: '[prs-p15] load file=SCN01_EVT_20261203_1410.xml size=4.2GB' },
          { ts: '14:19:44.630', level: 'WARN', source: 'pht:prs', text: '[prs-p04] GC pause 8.4s (Full GC) heap=11.8G/12G' },
          { ts: '14:21:10.007', level: 'WARN', source: 'pht:prs', text: 'ALARM code=PRS-W-2301 parse delayed 420s lot=L2612030C' },
        ],
      })
      s.end('warn', '14:12~14:14 사이 3~5GB 파일 3건이 같은 서버에 적재', 2800)
    })
    s.step('db', () => {
      s.tool('read_query', { sql: "SELECT SERVER_ID, PROC_ID, FILE_NAME, FILE_SIZE FROM TB_PARSE_HIST WHERE START_DT BETWEEN '2026-12-03 14:00' AND '2026-12-03 14:25' AND FILE_SIZE > 1e9" })
      s.evidence({
        id: 'E3',
        kind: 'query',
        source: 'db',
        title: '대용량 파일 파싱 할당 (14:00~14:25)',
        summary: '1GB 초과 4건 중 3건이 PRS-02에 할당',
        query: "SELECT SERVER_ID, PROC_ID, FILE_NAME, ROUND(FILE_SIZE/1e9,1) AS GB, PEAK_MEM_MB\n  FROM TB_PARSE_HIST\n WHERE START_DT BETWEEN '2026-12-03 14:00' AND '2026-12-03 14:25'\n   AND FILE_SIZE > 1e9",
        columns: ['SERVER_ID', 'PROC_ID', 'FILE_NAME', 'GB', 'PEAK_MEM_MB'],
        rows: [
          ['PHT-PRS-02', 'prs-p04', 'SCN02_EVT_20261203_1410.xml', 4.6, 11820],
          ['PHT-PRS-02', 'prs-p11', 'SCN05_EVT_20261203_1410.xml', 3.9, 10240],
          ['PHT-PRS-02', 'prs-p15', 'SCN01_EVT_20261203_1410.xml', 4.2, 11010],
          ['PHT-PRS-01', 'prs-p07', 'SCN03_EVT_20261203_1410.xml', 1.4, 3920],
        ],
      })
      s.end('warn', '같은 서버에 대용량 파일 3건 동시 할당 확인', 1900)
    })
    s.step('resource', () => {
      s.tool('server_snapshot', { server_id: 'PHT-PRS-02', around_time: '2026-12-03T14:22:05+09:00', window_min: 30 })
      s.evidence({
        id: 'E4',
        kind: 'series',
        title: 'PHT-PRS-02 메모리 · swap',
        summary: '14:13 이후 메모리 90% 초과, swap 18%까지 증가',
        unit: '%',
        threshold: { value: 10, label: 'swap 기준 10%' },
        markers: [
          { time: t[21], label: '대용량 3건 적재' },
          { time: t[30], label: 'MON-W-6002' },
        ],
        series: [
          { name: '메모리', points: series(t, (i) => (i < 20 ? 61 + r() * 4 : Math.min(95, 66 + (i - 20) * 3.2 + r() * 2))) },
          { name: 'swap', points: series(t, (i) => (i < 22 ? 1 + r() * 0.6 : Math.min(19, 1.5 + (i - 22) * 2.1 + r()))) },
        ],
      })
      s.end('fail', '메모리 93% · swap 18% · CPU 일시 85%', 1700)
    })
    s.step('cases', () => {
      s.tool('search_similar_cases', { text: 'swap 증가 대용량 파일 동시 파싱', alarm_code: 'MON-W-6002' })
      s.evidence({
        id: 'E5',
        kind: 'case',
        title: '과거 조치 사례',
        case_id: 'ACT-2026-1104',
        similarity: 0.79,
        occurred: '2026-11-04',
        root_cause: '정시 Scanner 이벤트 파일 다수가 한 서버에 할당되어 swap 발생',
        action: '해당 서버 프로세스 일부 재기동, 대용량 파일 전용 큐 검토 등록',
      })
      s.end('ok', '유사 사례 1건 (유사도 0.79)', 1100)
    })
    s.step('report', () => s.end('ok', '원인 후보 1순위 신뢰도 높음', 2000, 200))

    s.report(`## 결론
**3~5GB Scanner 이벤트 파일 3건이 크기와 무관한 라운드로빈 할당으로 PHT-PRS-02에 동시에 몰려** 메모리가 부족해졌고 swap이 증가했습니다. 일시적인 CPU 초과가 아니라 실제 처리 지연(PRS-W-2301)으로 이어진 상태입니다.

## 근거
- 할당 로직이 파일 크기를 보지 않고 파일 전체를 메모리에 올립니다 [E1]
- 14:12~14:14 사이 4.6GB, 3.9GB, 4.2GB 파일이 같은 서버에 적재됐고 Full GC 지연이 이어졌습니다 [E2] [E3]
- 메모리 93%, swap 18%로 기준(10%)을 넘었습니다 [E4]
- 2026-11-04 같은 유형 사례가 있습니다 [E5]

## 조치
1. 처리 중인 Lot **L2612030C** 파싱 완료 여부 확인 후, 지연이 계속되면 prs-p04 재기동 및 재처리
2. FileAssigner에 크기 기반 분배 추가 (1GB 초과 파일은 서버별 동시 처리 1~2건 제한)
3. 정시 Scanner 파일 수집 시각 분산 검토
`)
    s.done(alarmDisplay({
      analysis_id: id,
      alarm: { code: 'MON-W-6002', occur_time: '2026-12-03T14:22:05+09:00', server: 'PHT-PRS-02' },
      definition: { registered: true, level: 'W', type: 'RES', standard_action: '프로세스별 메모리 확인 후 필요 시 재기동', code_locations: [{ file: 'monitor/.../ResourceWatcher.java', line: 88, condition: 'swapPct > 10' }] },
      root_cause_candidates: [
        { rank: 1, category: 'RES_MEMORY_LARGE_FILE', cause: '대용량 파일 동시 할당으로 메모리 부족 → swap', confidence: 'high', evidence: ['E1', 'E2', 'E3', 'E4', 'E5'] },
      ],
      verdict: 'fault',
      no_action_needed: false,
      actions: ['L2612030C 파싱 완료 확인 · 필요 시 prs-p04 재기동', '크기 기반 분배 추가', '정시 수집 시각 분산'],
      need_check: ['PRC 측 Lot 수신 지연 여부'],
      masking: [],
      trace: trace(s, 37.8, 41020, 1880),
    }))
    return s
  },
}

// ================================================================ S18 EDI 재시도 (정상 범위)
const s18: Scenario = {
  example: {
    id: 'S18',
    scenario: 'S18',
    label: 'COL-W-1102 EDI 재시도 다발',
    kind: '정상 범위',
    input:
      '2026-12-04 10:41:17.302 WARN [PHT-COL-01] [col-p02] [HttpEdiCollector:156] ALARM code=COL-W-1102 lot=L2612040B eqp=PHT-TRK-05 msg="EDI request retry attempt=2 cause=SocketTimeoutException"',
  },
  match: (i) => i.includes('COL-W-1102'),
  build(id) {
    const s = new Script()
    s.step('definition', () => {
      s.tool('lookup_alarm', { alarm_code: 'COL-W-1102' })
      s.evidence({
        id: 'E1',
        kind: 'code',
        title: 'EDI 재시도 로직',
        summary: '최초 1회 + 재시도 2회, 재시도마다 경고 발생',
        file: 'collector/src/main/java/com/pht/col/edi/HttpEdiCollector.java',
        start_line: 148,
        lang: 'java',
        highlight: [156],
        code: `        for (int attempt = 1; attempt <= 1 + retryCnt; attempt++) {
            try {
                return client.get(eqp.ediUrl(), timeout);
            } catch (SocketTimeoutException | ConnectException e) {
                last = e;
                if (attempt <= retryCnt) {
                    alarm.raise("COL-W-1102", lotId,
                        "EDI request retry attempt=" + (attempt + 1) + " cause=" + e.getClass().getSimpleName());
                    sleep(backoff(attempt));
                }
            }
        }
        alarm.raise("COL-E-1103", lotId, "EDI retry exhausted");`,
      })
      s.end('ok', '등록 알람 (W · SYS) · 재시도 소진 시에만 COL-E-1103', 900)
    })
    s.step('code', () => {
      s.tool('read_file', { path: 'docs/ops/collection_guide.md' })
      s.end('ok', '운영 문서: EDI는 2~3회 안에 성공하면 조치 불필요', 1200)
    })
    s.step('splunk', () => {
      s.tool('splunk_trace', { lot_id: 'L2612040B', eqp_id: 'PHT-TRK-05' })
      s.end('ok', '3번째 시도에서 응답 수신 → 파싱·전송 정상 진행', 2200)
    })
    s.step('db', () => {
      s.tool('read_query', { sql: "SELECT EQP_ID, COUNT(*), SUM(CASE WHEN RESULT='SUCCESS' THEN 1 ELSE 0 END), MAX(ATTEMPT_CNT) FROM TB_FILE_COLLECT_HIST WHERE COLLECT_METHOD='HTTP' AND COLLECT_DT >= '2026-12-04 09:40' GROUP BY EQP_ID" })
      s.evidence({
        id: 'E2',
        kind: 'query',
        source: 'db',
        title: 'EDI 수집 결과 (최근 1시간)',
        summary: '재시도 건 모두 3회 이내 성공, 소진(1103) 0건',
        query: "SELECT EQP_ID, COUNT(*) AS TOTAL,\n       SUM(CASE WHEN ATTEMPT_CNT > 1 THEN 1 ELSE 0 END) AS RETRIED,\n       SUM(CASE WHEN RESULT = 'SUCCESS' THEN 1 ELSE 0 END) AS OK,\n       MAX(ATTEMPT_CNT) AS MAX_ATTEMPT\n  FROM TB_FILE_COLLECT_HIST\n WHERE COLLECT_METHOD = 'HTTP' AND COLLECT_DT >= '2026-12-04 09:40'\n GROUP BY EQP_ID",
        columns: ['EQP_ID', 'TOTAL', 'RETRIED', 'OK', 'MAX_ATTEMPT'],
        rows: [
          ['PHT-TRK-03', 12, 3, 12, 2],
          ['PHT-TRK-05', 12, 7, 12, 3],
          ['PHT-TRK-07', 11, 2, 11, 2],
        ],
      })
      s.end('ok', 'EDI 수집 100% 성공, 최대 시도 3회', 1600)
    })
    s.skip('resource', '해당 없음 (수집 결과 정상)')
    s.step('cases', () => {
      s.tool('search_similar_cases', { text: 'EDI retry SocketTimeout 성공', alarm_code: 'COL-W-1102' })
      s.evidence({
        id: 'E3',
        kind: 'case',
        title: '과거 처리 사례',
        case_id: 'ACT-2026-1012',
        similarity: 0.91,
        occurred: '2026-10-12',
        root_cause: '설비 EDI 응답 지연 (재시도 후 성공)',
        action: '조치 불필요로 종결',
      })
      s.end('ok', '동일 패턴 과거 사례 다수 · 모두 조치 불필요로 종결', 900)
    })
    s.step('report', () => s.end('ok', '정상 범위 노이즈로 판정', 1500, 200))
    s.report(`## 결론
**정상 범위의 EDI 재시도입니다. 조치가 필요하지 않습니다.** 설비 EDI 응답 지연으로 재시도 경고가 났지만 3번째 시도에서 정상 수집됐습니다.

## 근거
- 이 경고는 재시도마다 발생하고, 재시도를 모두 소진했을 때만 COL-E-1103이 납니다 [E1]
- 최근 1시간 EDI 수집은 모두 성공했고 최대 시도 횟수는 3회입니다. COL-E-1103은 0건입니다 [E2]
- 같은 패턴은 과거에도 조치 없이 종결됐습니다 [E3]

## 참고
PHT-TRK-05의 재시도 비율(7/12)이 다른 설비보다 높습니다. 재시도 소진(COL-E-1103)이 생기면 설비 EDI 서비스 상태를 확인하세요.
`)
    s.done(alarmDisplay({
      analysis_id: id,
      alarm: { code: 'COL-W-1102', occur_time: '2026-12-04T10:41:17+09:00', server: 'PHT-COL-01', lot_id: 'L2612040B', eqp_id: 'PHT-TRK-05' },
      definition: { registered: true, level: 'W', type: 'SYS', standard_action: '재시도 소진 여부 확인', code_locations: [{ file: 'collector/.../HttpEdiCollector.java', line: 156 }] },
      root_cause_candidates: [{ rank: 1, category: 'EDI_TRANSIENT', cause: '설비 EDI 일시 응답 지연 (재시도 후 성공)', confidence: 'high', evidence: ['E1', 'E2', 'E3'] }],
      verdict: 'noise',
      no_action_needed: true,
      actions: [],
      need_check: ['PHT-TRK-05 재시도 비율 추이 (COL-E-1103 발생 시 설비 확인)'],
      masking: [],
      trace: trace(s, 18.6, 22310, 960),
    }))
    return s
  },
}

// ================================================================ S24 커넥션 풀 고갈
const s24: Scenario = {
  example: {
    id: 'S24',
    scenario: 'S24',
    label: 'COM-E-9003 커넥션 풀 고갈',
    kind: 'DB',
    input: JSON.stringify(
      {
        alarm_id: 'ALM-20261205-000877',
        alarm_code: 'COM-E-9003',
        level: 'E',
        module: 'PRS',
        server: 'PHT-PRS-01',
        process: 'prs-p09',
        occur_time: '2026-12-05T16:03:44.912+09:00',
        message: 'Connection pool exhausted active=8 max=8 wait=30000ms',
      },
      null,
      2,
    ),
  },
  match: (i) => i.includes('COM-E-9003'),
  build(id) {
    const s = new Script()
    const r = rng(24)
    const t = times('2026-12-05T13:00:00+09:00', 46, 4)

    s.step('definition', () => {
      s.tool('lookup_alarm', { alarm_code: 'COM-E-9003' })
      s.end('ok', '등록 알람 (E · DB) · 중요 알람 그룹', 700)
    })
    s.step('resource', () => {
      s.tool('db_session_snapshot', { around_time: '2026-12-05T16:03:44+09:00', module: 'PRS' })
      s.evidence({
        id: 'E1',
        kind: 'series',
        title: 'prs-p09 커넥션 풀 ACTIVE',
        summary: '13시부터 계단식으로 증가해 MAX(8) 도달, 반환되지 않음',
        unit: '개',
        threshold: { value: 8, label: 'MAX 8' },
        markers: [{ time: t[45], label: 'COM-E-9003' }],
        series: [
          { name: 'prs-p09', points: series(t, (i) => Math.min(8, Math.floor(i / 6) + 1)) },
          { name: '다른 PRS 프로세스 평균', points: series(t, () => 1.2 + r() * 0.8) },
        ],
      })
      s.evidence({
        id: 'E2',
        kind: 'query',
        source: 'db',
        title: 'INACTIVE 장기 세션',
        summary: 'prs-p09 세션 7개가 30분 이상 INACTIVE',
        query: "SELECT SERVER_ID, PROC_ID, STATUS, COUNT(*) AS CNT, MAX(IDLE_MIN) AS MAX_IDLE_MIN\n  FROM TB_DB_SESSION_HIST\n WHERE SNAP_DT = '2026-12-05 16:00' AND MODULE = 'PRS'\n GROUP BY SERVER_ID, PROC_ID, STATUS\nHAVING MAX(IDLE_MIN) >= 30",
        columns: ['SERVER_ID', 'PROC_ID', 'STATUS', 'CNT', 'MAX_IDLE_MIN'],
        rows: [['PHT-PRS-01', 'prs-p09', 'INACTIVE', 7, 172]],
      })
      s.end('fail', '영향 범위: PRS-01 prs-p09 한 프로세스만 · 다른 서버 정상', 2400)
    })
    s.step('code', () => {
      s.tool('grep', { pattern: 'getConnection\\(', path: 'parser/src' })
      s.tool('read_file', { path: 'parser/src/main/java/com/pht/prs/store/ParseResultDao.java', start: 60, end: 95 })
      s.evidence({
        id: 'E3',
        kind: 'code',
        title: '커넥션 반환 누락',
        summary: '예외 경로에서 close()가 실행되지 않음 (finally 없음)',
        file: 'parser/src/main/java/com/pht/prs/store/ParseResultDao.java',
        start_line: 71,
        lang: 'java',
        highlight: [76, 77, 82],
        code: `    public void saveSummary(String lotId, List<WaferSummary> rows) throws SQLException {
        Connection con = pool.getConnection();
        PreparedStatement ps = con.prepareStatement(INSERT_SUMMARY);
        for (WaferSummary w : rows) {
            bind(ps, lotId, w);
            ps.addBatch();           // 값 형식 오류 시 SQLException
        }
        ps.executeBatch();
        con.commit();
        ps.close();
        con.close();                 // 예외가 나면 여기까지 오지 않음
    }`,
      })
      s.end('fail', 'ParseResultDao.saveSummary 예외 시 커넥션 미반환', 2600)
    })
    s.step('splunk', () => {
      s.tool('splunk_search', { spl: 'index=pht_app sourcetype=pht:prs host=PHT-PRS-01 "prs-p09" (SQLException OR ORA-) earliest=-4h' })
      s.evidence({
        id: 'E4',
        kind: 'log',
        title: 'prs-p09 SQL 예외',
        summary: '13시 이후 ORA-01722 7건 → 세션 7개 미반환과 일치',
        lines: [
          { ts: '13:21:08.410', level: 'ERROR', source: 'pht:prs', text: '[prs-p09] saveSummary failed lot=L2612050A java.sql.SQLException: ORA-01722: invalid number' },
          { ts: '13:47:33.902', level: 'ERROR', source: 'pht:prs', text: '[prs-p09] saveSummary failed lot=L2612050D java.sql.SQLException: ORA-01722: invalid number' },
          { ts: '14:30:12.115', level: 'ERROR', source: 'pht:prs', text: '[prs-p09] saveSummary failed lot=L2612050H java.sql.SQLException: ORA-01722: invalid number' },
          { ts: '16:03:44.912', level: 'ERROR', source: 'pht:prs', text: '[prs-p09] ALARM code=COM-E-9003 Connection pool exhausted active=8 max=8' },
        ],
      })
      s.end('warn', 'ORA-01722 7건 (같은 프로세스)', 2100)
    })
    s.skip('db', '세션 스냅샷으로 대체')
    s.step('cases', () => {
      s.tool('search_similar_cases', { text: 'connection pool exhausted INACTIVE 세션 누적', alarm_code: 'COM-E-9003' })
      s.end('ok', '유사 사례 없음 (처음 보는 유형)', 900)
    })
    s.step('report', () => s.end('ok', '원인 후보 1순위 신뢰도 높음', 1800, 200))
    s.report(`## 결론
**ParseResultDao.saveSummary가 예외 경로에서 커넥션을 반환하지 않는 코드 결함**으로 prs-p09의 커넥션 풀이 점진적으로 고갈됐습니다. DB 자체 문제는 아닙니다.

## 근거
- 영향 범위는 PHT-PRS-01의 prs-p09 한 프로세스이고, ACTIVE가 13시부터 계단식으로 늘어 MAX(8)에 도달했습니다 [E1]
- 같은 프로세스에 30분 넘게 INACTIVE인 세션이 7개 있습니다 [E2]
- saveSummary는 finally 없이 마지막에만 close()를 호출합니다 [E3]
- 13시 이후 같은 프로세스에서 ORA-01722가 7건 발생해 미반환 세션 수와 일치합니다 [E4]

## 조치
1. **prs-p09 재기동**으로 풀 회복 (임시)
2. saveSummary를 try-with-resources로 수정 (ParseResultDao.java:72)
3. ORA-01722를 일으킨 입력값(Lot L2612050A 등) 형식 확인
`)
    s.done(alarmDisplay({
      analysis_id: id,
      alarm: { alarm_id: 'ALM-20261205-000877', code: 'COM-E-9003', occur_time: '2026-12-05T16:03:44+09:00', server: 'PHT-PRS-01' },
      definition: { registered: true, level: 'E', type: 'DB', standard_action: '풀 상태 확인 후 프로세스 재기동', code_locations: [{ file: 'common/.../DbPool.java', line: 54, condition: 'active >= max && waited > timeout' }] },
      root_cause_candidates: [
        { rank: 1, category: 'DB_CONN_LEAK', cause: '예외 경로 커넥션 미반환으로 풀 고갈', confidence: 'high', evidence: ['E1', 'E2', 'E3', 'E4'] },
      ],
      verdict: 'fault',
      no_action_needed: false,
      actions: ['prs-p09 재기동', 'try-with-resources 적용', 'ORA-01722 입력값 확인'],
      need_check: ['다른 DAO의 같은 패턴 여부 (check_alarm_consistency 외 정적 점검)'],
      masking: [],
      trace: trace(s, 33.5, 39870, 1720),
    }))
    return s
  },
}

// ================================================================ S6 Recipe 매핑 누락 (마스킹 시연)
const RCP = 'PH-N3A-M1-07'
const s6: Scenario = {
  example: {
    id: 'S6',
    scenario: 'S6',
    label: 'PRC-E-4010 Recipe 미존재 (마스킹)',
    kind: '장애',
    input: `2026-12-06 07:55:41.660 ERROR [PHT-PRC-02] [prc-p05] [RecipeResolver:97] ALARM code=PRC-E-4010 lot=L2612060E eqp=PHT-SCN-01 recipe=${RCP} msg="recipe not found in master"`,
  },
  match: (i) => i.includes('PRC-E-4010'),
  build(id) {
    const s = new Script()
    s.step('definition', () => {
      s.tool('lookup_alarm', { alarm_code: 'PRC-E-4010' })
      s.end('ok', '등록 알람 (E · DATA) · RecipeResolver.java:97', 700)
    })
    s.step('code', () => {
      s.tool('read_file', { path: 'processor/src/main/java/com/pht/prc/master/RecipeResolver.java', start: 85, end: 105 })
      s.end('ok', 'TB_RECIPE에서 (PRODUCT, LAYER, RECIPE_ID)로 조회, 없으면 알람', 1300)
    })
    s.step('splunk', () => {
      s.tool('splunk_trace', { lot_id: 'L2612060E' })
      s.end('ok', '수집·파싱·송신 정상, PRC 기준정보 조회에서만 실패', 1900)
    })
    s.step('db', () => {
      s.tool('read_query', { sql: "SELECT * FROM TB_RECIPE WHERE RECIPE_ID = '<RCP_001>'" })
      s.evidence({
        id: 'E1',
        kind: 'query',
        source: 'db',
        title: 'Recipe 기준정보',
        summary: '해당 Recipe 행 없음',
        query: `SELECT RECIPE_ID, PRODUCT, LAYER, USE_YN\n  FROM TB_RECIPE\n WHERE RECIPE_ID = '${RCP}'`,
        columns: ['RECIPE_ID', 'PRODUCT', 'LAYER', 'USE_YN'],
        rows: [],
        total_rows: 0,
      })
      s.tool('read_query', { sql: "SELECT PRODUCT, MIN(TRACK_IN_DT) FROM TB_LOT_HIST WHERE PRODUCT='N3A' GROUP BY PRODUCT" })
      s.evidence({
        id: 'E2',
        kind: 'query',
        source: 'db',
        title: '신규 Product 첫 투입',
        summary: 'N3A 첫 투입 07:41, 같은 Product의 Recipe 등록 이력 없음',
        query: "SELECT PRODUCT, MIN(TRACK_IN_DT) AS FIRST_IN, COUNT(DISTINCT LOT_ID) AS LOTS\n  FROM TB_LOT_HIST\n WHERE PRODUCT = 'N3A'\n GROUP BY PRODUCT",
        columns: ['PRODUCT', 'FIRST_IN', 'LOTS'],
        rows: [['N3A', '2026-12-06 07:41:02', 2]],
      })
      s.end('fail', `Recipe 미등록 · 신규 Product 첫 투입과 시각 일치`, 2100)
    })
    s.skip('resource', '해당 없음')
    s.step('cases', () => {
      s.tool('search_similar_cases', { text: 'recipe not found 신규 product', alarm_code: 'PRC-E-4010' })
      s.end('ok', '유사 사례 2건 (기준정보 등록 후 재처리)', 800)
    })
    s.step('report', () => s.end('ok', '원인 후보 1순위 신뢰도 높음', 1400, 200))
    s.report(`## 결론
**신규 Product N3A가 처음 투입됐는데 Recipe ${RCP} 매핑이 TB_RECIPE에 등록되지 않아** 처리 단계에서 실패했습니다.

## 근거
- TB_RECIPE에 ${RCP} 행이 없습니다 [E1]
- N3A의 첫 투입 시각(07:41)과 첫 알람 시각이 맞고, 이미 2개 Lot이 투입됐습니다 [E2]

## 조치
1. 기준정보 담당자에게 ${RCP} 등록 요청
2. 등록 후 Lot **L2612060E** 및 같은 Product Lot 재처리
`)
    s.done(alarmDisplay({
      analysis_id: id,
      alarm: { code: 'PRC-E-4010', occur_time: '2026-12-06T07:55:41+09:00', server: 'PHT-PRC-02', lot_id: 'L2612060E', eqp_id: 'PHT-SCN-01' },
      definition: { registered: true, level: 'E', type: 'DATA', standard_action: '기준정보 등록 후 재처리', code_locations: [{ file: 'processor/.../RecipeResolver.java', line: 97 }] },
      root_cause_candidates: [{ rank: 1, category: 'MASTER_MISSING_RECIPE', cause: '신규 Product Recipe 매핑 누락', confidence: 'high', evidence: ['E1', 'E2'] }],
      verdict: 'fault',
      no_action_needed: false,
      actions: [`${RCP} 기준정보 등록`, 'L2612060E 등 같은 Product Lot 재처리'],
      need_check: ['N3A의 다른 Layer Recipe 등록 여부'],
      masking: [{ token: '<RCP_001>', value: RCP }],
      trace: trace(s, 21.3, 25410, 1010),
    }))
    return s
  },
}

// ================================================================ S26 DB 정기 점검 (계획된 작업)
const s26: Scenario = {
  example: {
    id: 'S26',
    scenario: 'S26',
    label: 'COM-F-9001 DB 접속 실패 (점검)',
    kind: '정상 사유',
    input:
      '2026-12-07 02:00:41.003 FATAL [PHT-COL-02] [col-p01] [DbPool:41] ALARM code=COM-F-9001 msg="DB connect failed ORA-12541: TNS:no listener"',
  },
  match: (i) => i.includes('COM-F-9001'),
  build(id) {
    const s = new Script()
    s.step('definition', () => {
      s.tool('lookup_alarm', { alarm_code: 'COM-F-9001' })
      s.end('ok', '등록 알람 (F · DB) · 중요 알람 그룹', 600)
    })
    s.step('resource', () => {
      s.tool('db_session_snapshot', { around_time: '2026-12-07T02:00:41+09:00' })
      s.evidence({
        id: 'E1',
        kind: 'query',
        source: 'splunk',
        title: 'COM-F-9001 서버별 분포',
        summary: '전 서버·전 모듈 02:00~02:07 동시 발생 후 재접속 성공',
        query: 'index=pht_app "COM-F-9001" earliest=2026-12-07T01:50 latest=2026-12-07T02:30\n| stats count min(_time) as first max(_time) as last by host',
        columns: ['host', 'count', 'first', 'last'],
        rows: [
          ['PHT-COL-01', 32, '02:00:38', '02:06:51'],
          ['PHT-COL-02', 32, '02:00:41', '02:06:49'],
          ['PHT-PRS-01', 64, '02:00:39', '02:06:55'],
          ['PHT-PRS-02', 64, '02:00:40', '02:06:52'],
          ['PHT-PRC-01', 48, '02:00:40', '02:06:58'],
          ['PHT-PRC-02', 48, '02:00:42', '02:06:57'],
        ],
      })
      s.end('warn', '영향 범위: 전 서버 · 7분 내 회복', 1900)
    })
    s.step('code', () => {
      s.tool('read_file', { path: 'docs/ops/db_operation_guide.md' })
      s.end('ok', '운영 문서: 매월 첫째 일요일 02:00~02:10 DB 정기 점검', 1100)
    })
    s.skip('splunk', 'Lot 무관 알람')
    s.step('db', () => {
      s.tool('read_query', { sql: "SELECT MODULE, COUNT(*) FROM TB_FILE_COLLECT_HIST WHERE COLLECT_DT BETWEEN '2026-12-07 02:00' AND '2026-12-07 02:10' AND RESULT <> 'SUCCESS' GROUP BY MODULE" })
      s.evidence({
        id: 'E2',
        kind: 'query',
        source: 'db',
        title: '점검 시간대 처리 실패 건',
        summary: '이력 저장 실패 3건 → 재처리 필요',
        query: "SELECT FILE_NAME, RESULT, ERR_MSG\n  FROM TB_FILE_COLLECT_HIST\n WHERE COLLECT_DT BETWEEN '2026-12-07 02:00' AND '2026-12-07 02:10'\n   AND RESULT <> 'SUCCESS'",
        columns: ['FILE_NAME', 'RESULT', 'ERR_MSG'],
        rows: [
          ['TRK03_SUM_20261207_0200.csv', 'FAIL', 'history save failed'],
          ['TRK05_SUM_20261207_0200.csv', 'FAIL', 'history save failed'],
          ['SCN02_EVT_20261207_0200.xml', 'FAIL', 'history save failed'],
        ],
      })
      s.end('warn', '점검 시간대 실패 3건', 1500)
    })
    s.step('cases', () => {
      s.tool('search_similar_cases', { text: 'ORA-12541 정기 점검', alarm_code: 'COM-F-9001' })
      s.end('ok', '매월 같은 패턴 (재처리만 수행)', 700)
    })
    s.step('report', () => s.end('ok', '계획된 작업으로 판정', 1200, 200))
    s.report(`## 결론
**DB 정기 점검(매월 첫째 일요일 02:00~02:10)에 따른 일시 단절입니다.** 7분 안에 전 서버가 다시 접속했습니다. 장애 조치는 필요 없지만 **점검 시간대 실패 3건은 재처리**해야 합니다.

## 근거
- 전 서버·전 모듈에서 02:00~02:07 사이에만 발생하고 이후 정상입니다 [E1]
- 점검 시간대에 이력 저장 실패 3건이 있습니다 [E2]

## 조치
1. 실패 파일 3건 재수집·재처리
`)
    s.done(alarmDisplay({
      analysis_id: id,
      alarm: { code: 'COM-F-9001', occur_time: '2026-12-07T02:00:41+09:00', server: 'PHT-COL-02' },
      definition: { registered: true, level: 'F', type: 'DB', standard_action: 'DB 상태 확인, DBA 연락', code_locations: [{ file: 'common/.../DbPool.java', line: 41 }] },
      root_cause_candidates: [{ rank: 1, category: 'DB_PLANNED_MAINTENANCE', cause: 'DB 정기 점검으로 인한 일시 단절', confidence: 'high', evidence: ['E1', 'E2'] }],
      verdict: 'normal_reason',
      no_action_needed: false,
      actions: ['점검 시간대 실패 파일 3건 재처리'],
      need_check: [],
      masking: [],
      trace: trace(s, 16.9, 19880, 820),
    }))
    return s
  },
}

export const SCENARIOS: Scenario[] = [s3, s15, s18, s24, s6, s26]

// ================================================================ 일치하는 예시가 없을 때 (판단 보류)
export function fallbackScript(id: string, input: string): Script {
  const code = input.match(/[A-Z]{3}-[FEWI]-\d{4}/)?.[0] ?? 'UNKNOWN'
  const lot = input.match(/L\d{7}[A-Z]/)?.[0]
  const s = new Script()
  s.step('definition', () => {
    s.tool('lookup_alarm', { alarm_code: code })
    s.end('warn', code === 'UNKNOWN' ? '입력에서 알람 코드를 찾지 못함' : `${code}: 예시 데이터에 없는 코드`, 700)
  })
  s.step('code', () => {
    s.tool('grep', { pattern: code, path: '.' })
    s.end('warn', '코드 발생 위치 없음', 900)
  })
  if (lot) {
    s.step('splunk', () => {
      s.tool('splunk_trace', { lot_id: lot })
      s.end('warn', '예시 로그에 해당 Lot 없음', 1100)
    })
  } else s.skip('splunk', 'Lot ID 없음')
  s.skip('db', '조회 대상 미확정')
  s.skip('resource', '조회 대상 미확정')
  s.skip('cases', '알람 코드 미확정')
  s.step('report', () => s.end('ok', '판단 보류', 800, 200))
  s.report(`## 판단 보류
근거가 부족해 원인을 판단하지 않았습니다. **mock 모드에서는 예시 알람 6종만 재생합니다.** 왼쪽 아래 *예시 알람*에서 골라 보세요.

## 추가 확인 사항
- 알람 코드(\`{모듈}-{등급}-{번호}\`)와 발생 시각
- Lot ID 또는 TXID
`)
  s.done(alarmDisplay({
    analysis_id: id,
    alarm: { code, occur_time: new Date().toISOString(), lot_id: lot },
    definition: { registered: false, code_locations: [] },
    root_cause_candidates: [],
    verdict: 'pending',
    no_action_needed: false,
    actions: [],
    need_check: ['알람 코드와 발생 시각', 'Lot ID 또는 TXID'],
    masking: [],
    trace: trace(s, 4.1, 6020, 310),
  }))
  return s
}
