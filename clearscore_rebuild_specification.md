# Norma Clinical · 澄分 ClearScore — Complete Website Rebuild Specification

> **Source observed:** `https://app-steel-chi-61.vercel.app`  
> **Product title:** `Norma Clinical · 澄分 ClearScore｜臨床評估計分平台`  
> **Tech stack observed:** Next.js (App Router, `/_next/static/chunks/*`), custom CSS & inline SVG visualizations (no external charting library), client-side browser persistence (`localStorage` + JSON import/export), server API route `/api/analyze`.  
> **Languages supported:** Bilingual Traditional Chinese (`中文` / Hong Kong clinical style) and English (`EN`), switchable via header toggle.

---

## 1. Site Architecture & Page Inventory

The platform consists of **3 public/top-level routes** (`/`, `/login`, `/refer`) and **1 authenticated workspace route** (`/app`) containing **4 main views**, **1 fullscreen self-test mode**, and **2 modal dialogs**.

| # | Route / State | Purpose | Access |
|---|---|---|---|
| 1 | `/` | Bilingual marketing & product overview landing page | Public |
| 2 | `/login` | Username + password sign-in form | Public |
| 3 | `/refer` | Client self-test invitation code entry, confirmation, and administration | Public (via code) |
| 4 | `/app` — **Workspace** (`評估工作台`) | Core clinical scoring workbench (case info, scale picker, clinical notes, item verification, AI analysis, live score sidebar) | Authenticated |
| 5 | `/app` — **Client Self-Test** (`開始自評`) | Distraction-free, fullscreen one-question-at-a-time mode on the clinician's device | Authenticated |
| 6 | `/app` — **Generate Code Modal** (`產生自評碼`) | `<dialog>` generating a `N1.<base64url>` self-test token for `/refer` | Authenticated |
| 7 | `/app` — **Onboarding Tour Modal** (`?`) | 3-step introduction modal (`歡迎使用澄分` / `Welcome to ClearScore`) | Authenticated |
| 8 | `/app` — **Scoring Records** (`計分紀錄`) | Saved assessment list, case filter pills, SVG score trend chart, JSON export/import, bulk delete | Authenticated |
| 9 | `/app` — **Report View** (`檢視` / `生成計分報告`) | Printable A4 clinical scoring report with charts, AI analysis, clinician notes, and item table | Authenticated |
| 10 | `/app` — **Scale Library** (`量表資料`) | Reference guide with scoring rules, severity cutoff tables, and academic citations | Authenticated |

---

## 2. Detailed Breakdown of Every Page & Modal

### 2.1 Public Landing Page (`/`)
- **Top Header:** `EN` / `中文` toggle, `登入` (`Sign in`) button navigating to `/login`.
- **Hero:**
  - **ZH:** `澄分 ClearScore 評分平台` — `為香港心理學家而設嘅量表計分工作台。輸入臨床筆記或交由個案自評，逐題核對，再由 AI 輔助整理成可審計嘅計分報告。` | CTA: `登入平台` (`合資格心理學家專用 · 帳戶由 Norma 發放`)
  - **EN:** `ClearScore Scoring Platform` — `A scale-scoring workspace for psychologists in Hong Kong. Enter a clinical note or hand the device to the client, verify every item, then let AI help assemble an auditable scoring report.` | CTA: `Sign in to the platform` (`For qualified psychologists · accounts issued by Norma`)
- **Section 1 — 3-Step Workflow** (`由資料到報告，三步完成` / `From data to report in three steps`):
  1. `輸入或自評` / `Enter or self-test` — Paste a clinical note to extract suggested answers per item, or hand device to client for guided self-administration.
  2. `心理學家核對` / `Psychologist verifies` — Every suggestion carries note evidence and confidence; confirm/change item by item with live scores against clinical cutoffs.
  3. `AI 輔助報告` / `AI-assisted report` — AI organises key findings, functional impact, and risk considerations with evidence; nothing enters the report until reviewed.
- **Section 2 — Four Screening Workhorses** (`四個常用篩查量表` / `Four screening workhorses`):
  - Cards for `PHQ-9` (`0–27`), `GAD-7` (`0–21`), `DASS-21` (`0–126`), `WHO-5` (`0–100`)
  - Validation notice: `正式臨床使用前，請核實適用地區及語言嘅已驗證版本。` / `Verify the validated version for your region and language before clinical use.`
- **Section 3 — Trust Pillars** (`點解可信` / `Why you can trust it`):
  - `心理學家把關` / `Clinician in the loop`
  - `依據可追溯` / `Traceable evidence`
  - `示範階段聲明` / `Demo-stage notice`
- **Bottom CTA** (`準備好開始` / `Ready to begin`): `登入平台` / `Sign in to the platform`
- **Footer:** `© 2026 Norma Clinical Resources Limited` · `九龍觀塘偉業街137號泛亞中心6樓601室` (`Room 601, 6/F, Pan Asia Centre, 137 Wai Yip Street, Kwun Tong, Kowloon, Hong Kong`) · `training@normaclinical.com`

### 2.2 Login Page (`/login`)
- Centered card (`max-width: 380px`, `padding: 32px 28px`):
  - Heading: `澄分 ClearScore`
  - Prompt: `Sign in · 登入` — `Enter your username and password to use the clinical scoring workspace.` / `請輸入用戶名及密碼以使用臨床評估工作台。`
  - Fields: `Username · 用戶名` (text), `Password · 密碼` (password)
  - Button: `Sign in 登入` (no SSO/OAuth or public sign-up)
  - Footer links: `Local demo · 本機示範版本`, `← 返回首頁 Back` (`/`), `帳號協助 Account help` (`mailto:training@normaclinical.com`)

### 2.3 Client Self-Test Portal (`/refer`)
1. **Code Entry Screen:**
   - Top-right `EN`/`中文` toggle
   - Heading: `自評邀請` / `Self-test invitation`
   - Prompt: `請輸入心理學家提供嘅自評碼` / `Enter the self-test code your psychologist gave you`
   - Input: `自評碼` / `Access code` | Button: `開始` / `Begin`
2. **Confirmation Screen (after decoding `N1.<base64url>`):**
   - Displays decoded metadata: `個案姓名` / `Name`, `個案編號` / `Case ID`, `心理學家` / `Psychologist`, `量表` / `Scale`, recall prompt
   - Expiry notice: `此自評碼有效期為 14 日` / `This code is valid for 14 days`
   - Buttons: `開始自評` / `Start self-test`, `返回` / `Back`
3. **Active Runner Screen:**
   - Fullscreen one-question-at-a-time flow (`1 / N` progress bar, large stacked option buttons with numeric score on the right, `上一題`, `尚餘 N 題`).

### 2.4 Authenticated Shell (`/app`)
- **Sticky Topbar (`height: 48px`):**
  - Left: Brand button `澄分 ClearScore` (returns to Workspace) + nav tabs:
    - `評估工作台` / `Workspace`
    - `計分紀錄` / `Scoring Records`
    - `量表資料` / `Scale Library`
  - Right: Session badge (`本機示範 · 陳心理學家` / `Local demo · 陳心理學家`), `EN`/`中文` toggle, `登出` / `Sign out`, `?` help icon (`説明：重播使用簡介` / `Help: replay the introduction`).
- **Global Footer:**
  - `本機示範版本：資料只儲存於此瀏覽器，請勿輸入可識別的真實個案資料。` / `Local demo: data stays in this browser only. Do not enter identifiable real case data.`

### 2.5 Workspace View (`/app` default)
- **Top Actions:** `開始自評` / `Client self-test`, `產生自評碼` / `Generate self-test code`, `重設評估` / `Reset assessment` (2-click confirmation: changes to `確認重設` / `Confirm reset`).
- **4-Step Progress Strip (`評估進度` / `Assessment progress`):**
  1. `輸入筆記` / `Enter note` (`待輸入` / `Pending` → `已輸入` / `Entered`)
  2. `核對答案` / `Verify answers` (`0/N 題` / `0/N items`)
  3. `AI 分析` / `AI analysis` (`選用` / `Optional`)
  4. `生成報告` / `Generate report` (`待完成` / `Waiting` → `可以生成`)
- **Case Information Card (`個案資料` / `Case information`):**
  - Badge: `示範資料` / `Demo data`
  - Inputs: `個案稱謂` / `Case name` (`示範個案 A`), `個案編號` / `Case ID` (`DEMO-001`), `評估日期` / `Assessment date` (`YYYY-MM-DD`), `心理學家` / `Psychologist` (`陳心理學家`).
- **Scale Selector (`選擇量表` / `Choose scale`):** Tabs for `PHQ-9`, `GAD-7`, `DASS-21`, `WHO-5`.
- **Two-Column Work Grid (`.work-grid`):**
  - **Left Column:**
    1. **Clinical Note Card (`輸入臨床筆記` / `Enter clinical note`):** Textarea + `擷取並帶入分數` / `Extract and prefill scores` + `載入示範筆記` / `Load sample note` + local-rule notice.
    2. **Item Verification Card (`核對每題答案` / `Verify each answer`):** Keyboard shortcut hint (`0–3` or `0–5` to answer, `↑↓` to move), recall prompt, radio-button items (showing confidence badge e.g. `建議 90%` and matched evidence quote when extracted from notes).
    3. **AI Clinical Analysis Card (`AI 臨床分析` / `AI clinical analysis`):** `開始 AI 分析` / `Start AI analysis` button + server-side quota notice; when run, displays editable summary + structured clinical subsections.
  - **Right Column (`aside` — `即時計分` / `Live scoring`):**
    - SVG circular gauge ring (3 rings for DASS-21) + numeric total (`score / max`)
    - Severity pill (`暫定級別` / `Provisional level`)
    - Answered / unanswered item counts
    - Response distribution mini bar chart
    - Severity threshold reference table
    - Dynamic PHQ-9 Item 9 alert box (visible whenever Item 9 ≥ 1)
    - `心理學家備註（選填）` / `Psychologist’s note (optional)` textarea
    - Primary CTA: `生成計分報告` / `Generate scoring report`
    - Screening disclaimer text

### 2.6 Modals on `/app`
- **`產生自評碼` Modal:**
  - ZH: `自評碼已建立` + token + `個案前往 /refer 輸入此碼即可開始自評，有效期 14 日。完成後紀錄會出現喺你嘅計分紀錄（同一瀏覽器）。` + `複製`, `關閉`.
  - EN: `Self-test code created` + token + `The client opens /refer and enters this code to start. Valid for 14 days. The completed record appears in your Scoring Records (same browser).` + `Copy`, `Close`.
- **`?` Onboarding Tour Modal:**
  - ZH: `歡迎使用澄分` — `三步完成一次評估：輸入筆記或讓個案自評、逐題核對、生成可列印嘅計分報告。AI 分析為選用，所有內容都須由你核對。`
    1. `輸入臨床筆記擷取建議答案，或按「開始自評」交畀個案作答。`
    2. `逐題核對答案，分數同級別即時更新。`
    3. `選用 AI 分析並核對後，生成計分報告。`
    - Button: `開始使用`
  - EN: `Welcome to ClearScore` — `An assessment takes three steps: enter a note or let the client self-test, verify every item, then generate a printable scoring report. AI analysis is optional and everything it produces is reviewed by you.`
    1. `Paste a clinical note to extract suggested answers, or press Client self-test to hand the device over.`
    2. `Verify each answer; the score and band update live.`
    3. `Optionally run the AI analysis, review it, then generate the report.`
    - Button: `Get started`

---

## 3. Complete Assessment Catalog (All 42 Questions & Scoring Rules)

### 3.1 PHQ-9 (`病人健康問卷－9 項` / `Patient Health Questionnaire-9`)
- **Reference:** `https://www.hiv.uw.edu/page/mental-health-screening/phq-9`
- **Recall Prompt:**
  - ZH: `過去兩星期，以下問題困擾個案嘅頻率有幾高？`
  - EN: `Over the past two weeks, how often has each problem bothered the client?`
- **Answer Options (0–3):**
  - `0`: `完全沒有` / `Not at all` (short: `0 無` / `0 None`)
  - `1`: `有幾日` / `Several days` (short: `1 幾日` / `1 Several`)
  - `2`: `超過一半日數` / `More than half the days` (short: `2 過半` / `2 Most days`)
  - `3`: `幾乎每日` / `Nearly every day` (short: `3 每日` / `3 Daily`)

| # | Traditional Chinese (`中文`) | English (`EN`) |
|---|---|---|
| 1 | 做事時缺乏興趣或樂趣 | Little interest or pleasure in doing things |
| 2 | 感到心情低落、沮喪或絕望 | Feeling down, depressed, or hopeless |
| 3 | 難以入睡、睡眠不安，或睡眠過多 | Trouble falling or staying asleep, or sleeping too much |
| 4 | 感到疲倦或缺乏活力 | Feeling tired or having little energy |
| 5 | 食慾不振或進食過量 | Poor appetite or overeating |
| 6 | 對自己有負面評價，或覺得自己失敗、令自己或家人失望 | Feeling bad about yourself — or that you are a failure or have let yourself or your family down |
| 7 | 難以集中精神，例如閱讀報章或觀看電視 | Trouble concentrating on things, such as reading the newspaper or watching television |
| 8 | 動作或說話緩慢得令人察覺；或相反，比平常更煩躁或坐立不安 | Moving or speaking so slowly that other people could have noticed — or the opposite, being so fidgety or restless that you have been moving around a lot more than usual |
| 9 | 出現「不如死去」或傷害自己的念頭 | Thoughts that you would be better off dead, or of hurting yourself in some way |

- **Scoring & Severity Cutoffs (Sum of 9 items, range `0–27`):**
  - `0–4`: `沒有或極輕微` / `Minimal`
  - `5–9`: `輕度` / `Mild`
  - `10–14`: `中度` / `Moderate`
  - `15–19`: `中重度` / `Moderately severe`
  - `20–27`: `重度` / `Severe`
- **Clinical Safety Trigger (Item 9 ≥ 1):**
  - Live sidebar alert: `第 9 題需要跟進` — `出現非零答案時，應由合資格專業人員進一步評估自殺風險，不應只參考總分。`
  - Scale Library rule: `第 9 題屬單一自殺風險篩查項目；任何非零答案都需要由合資格專業人員作進一步風險評估。` / `Item 9 is a single suicide-risk screening item; any non-zero answer requires further risk assessment by a qualified professional.`

---

### 3.2 GAD-7 (`廣泛性焦慮量表－7 項` / `Generalized Anxiety Disorder-7`)
- **Reference:** `https://www.hiv.uw.edu/page/mental-health-screening/gad-7`
- **Recall Prompt:**
  - ZH: `過去兩星期，以下問題困擾個案嘅頻率有幾高？`
  - EN: `Over the past two weeks, how often has each problem bothered the client?`
- **Answer Options (0–3):** Identical to PHQ-9 (`0–3`).

| # | Traditional Chinese (`中文`) | English (`EN`) |
|---|---|---|
| 1 | 感到緊張、焦慮或繃緊 | Feeling nervous, anxious, or on edge |
| 2 | 無法停止或控制憂慮 | Not being able to stop or control worrying |
| 3 | 對不同事情過度憂慮 | Worrying too much about different things |
| 4 | 難以放鬆 | Trouble relaxing |
| 5 | 坐立不安，難以靜坐 | Being so restless that it is hard to sit still |
| 6 | 容易煩躁或易怒 | Becoming easily annoyed or irritable |
| 7 | 感到害怕，彷彿有可怕的事情將要發生 | Feeling afraid, as if something awful might happen |

- **Scoring & Severity Cutoffs (Sum of 7 items, range `0–21`):**
  - `0–4`: `極輕微` / `Minimal`
  - `5–9`: `輕度` / `Mild`
  - `10–14`: `中度` / `Moderate`
  - `15–21`: `重度` / `Severe`

---

### 3.3 DASS-21 (`抑鬱焦慮壓力量表－21 項` / `Depression Anxiety Stress Scales-21`)
- **Reference:** `https://www2.psy.unsw.edu.au/dass/`
- **Recall Prompt:**
  - ZH: `過去一星期，以下描述有幾適用於個案嘅情況？`
  - EN: `Over the past week, how much did each statement apply to the client?`
- **Answer Options (0–3):**
  - `0`: `不適用於我` / `Did not apply to me` (short: `0 不適用` / `0 None`)
  - `1`: `有時適用` / `Sometimes applied` (short: `1 有時` / `1 Sometimes`)
  - `2`: `經常適用` / `Often applied` (short: `2 經常` / `2 Often`)
  - `3`: `總是適用` / `Applied most of the time` (short: `3 總是` / `3 Always`)

*(Note: Question cards do not display subscale tags inline; subscale mapping is used internally for scoring and report breakdown.)*

| # | Subscale | Traditional Chinese (`中文`) | English (`EN`) |
|---|---|---|---|
| 1 | Stress | 我發覺自己很難令自己平靜下來 | I found it hard to wind down |
| 2 | Anxiety | 我察覺到口部乾燥 | I was aware of dryness of my mouth |
| 3 | Depression | 我完全感受不到任何正面的情緒 | I could not seem to experience any positive feeling at all |
| 4 | Anxiety | 我感到呼吸困難（例如呼吸急速，或沒有體力活動時也氣促） | I experienced breathing difficulty (for example, rapid breathing, breathlessness without physical exertion) |
| 5 | Depression | 我感到缺乏動力去開始做事 | I found it difficult to work up the initiative to do things |
| 6 | Stress | 我對很多事情反應過大 | I tended to over-react to situations |
| 7 | Anxiety | 我感到身體顫抖（例如手震） | I experienced trembling (for example, in the hands) |
| 8 | Stress | 我覺得自己用了許多緊張的神經能量 | I felt I was using a lot of nervous energy |
| 9 | Anxiety | 我擔心一些可能會令自己恐慌或出醜的場合 | I was worried about situations in which I might panic and make a fool of myself |
| 10 | Depression | 我覺得對將來沒有甚麼盼望 | I felt I had nothing to look forward to |
| 11 | Stress | 我發覺自己很容易煩躁或激動 | I found myself getting agitated |
| 12 | Stress | 我發覺自己很難放鬆 | I found it difficult to relax |
| 13 | Depression | 我感到情緒低落和憂鬱 | I felt down-hearted and blue |
| 14 | Stress | 我無法容忍任何事情阻礙我繼續做事 | I was intolerant of anything that kept me from getting on with what I was doing |
| 15 | Anxiety | 我感到自己接近恐慌 | I felt I was close to panic |
| 16 | Depression | 我對任何事情都提不起勁或失去熱情 | I was unable to become enthusiastic about anything |
| 17 | Depression | 我覺得自己沒有甚麼價值 | I felt I was not worth much as a person |
| 18 | Stress | 我覺得自己很容易被觸怒 | I felt I was easily irritated or wound up |
| 19 | Anxiety | 我察覺到心跳加速或心悸（例如沒有運動時） | I was aware of the action of my heart in the absence of physical exertion (for example, raised heart rate) |
| 20 | Anxiety | 我無緣無故感到害怕 | I felt scared without any good reason |
| 21 | Depression | 我覺得生命沒有意義 | I felt that life was meaningless |

- **Scoring Formula:**
  - **Depression (`抑鬱`):** items `{3, 5, 10, 13, 16, 17, 21}` → raw sum (`0–21`) **× 2** = `0–42`
  - **Anxiety (`焦慮`):** items `{2, 4, 7, 9, 15, 19, 20}` → raw sum (`0–21`) **× 2** = `0–42`
  - **Stress (`壓力`):** items `{1, 6, 8, 11, 12, 14, 18}` → raw sum (`0–21`) **× 2** = `0–42`
  - **Total (`0–126`):** `Depression + Anxiety + Stress` (doubled subscales).
  - Live sidebar displays 3 circular gauges (`0/42` each) and surfaces the highest subscale's band as `暫定級別` / `Provisional level` (e.g., `抑鬱：正常` / `Depression: Normal`).
- **Subscale Severity Cutoffs (`0–42` each):**

| Band (ZH / EN) | Depression (`抑鬱`) | Anxiety (`焦慮`) | Stress (`壓力`) |
|---|---|---|---|
| `正常` / `Normal` | `0–9` | `0–7` | `0–14` |
| `輕度` / `Mild` | `10–13` | `8–9` | `15–18` |
| `中度` / `Moderate` | `14–20` | `10–14` | `19–25` |
| `重度` / `Severe` | `21–27` | `15–19` | `26–33` |
| `極重度` / `Extremely severe` | `28–42` | `20–42` | `34–42` |

---

### 3.4 WHO-5 (`世界衛生組織身心健康指數－5 項` / `WHO-5 Well-Being Index`)
- **Reference:** `https://www.who.int/publications/m/item/WHO-UCN-MSD-MHE-2024.01`
- **Recall Prompt:**
  - ZH: `過去兩星期，以下描述同個案嘅感受有幾吻合？`
  - EN: `Over the past two weeks, how well does each statement describe the client?`
- **Answer Options (0–5):**
  - `0`: `從來沒有` / `At no time` (short: `0 從不` / `0 Never`)
  - `1`: `有時候` / `Some of the time` (short: `1 有時` / `1 Sometimes`)
  - `2`: `少於一半時間` / `Less than half the time` (short: `2 少半` / `2 <Half`)
  - `3`: `一半以上時間` / `More than half the time` (short: `3 過半` / `3 >Half`)
  - `4`: `大部分時間` / `Most of the time` (short: `4 多數` / `4 Mostly`)
  - `5`: `全部時間` / `All of the time` (short: `5 全部` / `5 Always`)

| # | Traditional Chinese (`中文`) | English (`EN`) |
|---|---|---|
| 1 | 我感到情緒開朗、精神不錯 | I have felt cheerful and in good spirits |
| 2 | 我感到心情平靜和放鬆 | I have felt calm and relaxed |
| 3 | 我感到有活力、精力充沛 | I have felt active and vigorous |
| 4 | 我醒來時感到神清氣爽、休息充分 | I woke up feeling fresh and rested |
| 5 | 我的日常生活充滿有趣的事情 | My daily life has been filled with things that interest me |

- **Scoring & Severity Cutoffs:**
  - Raw sum (`0–25`) **× 4** = percentage score **`0–100`** (higher = better well-being; `<= 50` warrants further assessment).
  - `0–50`: `需要關注` / `Needs attention`
  - `51–75`: `中等` / `Moderate`
  - `76–100`: `良好` / `Good`

---

## 4. Core Functional Workflows & Data Logic

### 4.1 Clinical Note Extraction (`載入示範筆記` & `擷取並帶入分數`)
- **Execution:** Runs **100% client-side** (0 network calls) using local text/keyword rules (`示範版以本機文字規則模擬擷取流程`).
- **UI Behavior:** For each matched item, pre-selects the suggested radio score (`0–3` or `0–5`), displays a confidence chip (e.g., `建議 90%`, `建議 84%`), and shows the matched evidence sentence below the question text.
- **Built-in Demo Notes Observed (`載入示範筆記`):**
  - **PHQ-9:** `過去兩星期，個案表示對日常活動缺乏興趣，幾乎每日都提不起勁。情緒低落及沮喪，一星期約四至五日。入睡困難，間中出現。經常感到疲倦、缺乏精力。食慾不振，有幾日較明顯。沒有覺得自己失敗或令家人失望。專注力下降，幾乎每日影響閱讀。沒有動作或說話緩慢，也沒有坐立不安。否認自傷或輕生念頭。` *(Extracts `12/27` Moderate: Q1=3 [90%], Q2=2 [90%], Q3=1 [84%], Q4=2 [90%], Q5=1 [84%], Q6=0 [90%], Q7=3 [84%], Q8=0 [90%], Q9=0 [90%].)*
  - **GAD-7:** `個案稱過去兩星期經常感到緊張及焦慮。難以控制憂慮，幾乎每日出現。對不同事情過度憂慮，一星期約四至五日。難以放鬆，間中出現。沒有坐立不安。容易煩躁及易怒，有幾日。沒有害怕可怕事情將要發生。`
  - **DASS-21:** `個案表示過去一星期，成日好難令自己平靜落嚟。口部乾燥有時適用。完全感受唔到開心，一直係咁。有時感到呼吸急速同氣促。做事好難提起動力，經常都係咁。對好多小事反應過大，有時。手震有時出現。總是覺得自己用咗好多神經能量。接近恐慌呢項唔適用於個案。擔心有啲場合會令自己恐慌或出醜，有時。對將來嘅盼望好低，經常都係咁。好易覺得煩躁，成日。好難放鬆自己，經常。情緒低落同憂鬱，經常出現。好難容忍啲嘢阻礙自己做嘢，有時。對任何嘢都提不起勁，經常。否認覺得自己冇價值。好易被觸怒，有時。有時覺得心跳加速。否認無緣無故感到害怕。覺得生命意義好低，有時。`
  - **WHO-5:** `個案表示過去兩星期，從來沒有感到情緒開朗、精神唔錯。大部分時間感到心情平靜和放鬆。有時候感到有活力、精力充沛。少於一半時間醒來時覺得神清氣爽、休息充分。間中覺得日常生活充滿有趣嘅事情。`

### 4.2 Self-Test Token Format (`/refer`)
- **Format:** `N1.<base64url(JSON)>`
- **Observed Decoded JSON Schema:**
  ```json
  {
    "s": "dass21",
    "c": "示範個案 A",
    "i": "DEMO-001",
    "d": "陳心理學家",
    "t": 1797329970515
  }
  ```
  - `s`: scale key (`"phq9" | "gad7" | "dass21" | "who5"`)
  - `c`: case name
  - `i`: case ID
  - `d`: psychologist name
  - `t`: creation timestamp (epoch ms), checked against a 14-day validity window.

### 4.3 AI Clinical Analysis (`POST /api/analyze`)
- Triggered by `開始 AI 分析` / `Start AI analysis` (`Content-Type: application/json`, returns HTTP `200`).
- **Observed Response Schema:**
  ```json
  {
    "analysis": {
      "summary": "string (editable in UI)",
      "keyFindings": [
        {
          "finding": "string",
          "evidence": "string",
          "item": "string (e.g. '1', '2、4')"
        }
      ],
      "functionalImpact": "string",
      "riskConsiderations": ["string"],
      "followUpQuestions": ["string"],
      "suggestedNextSteps": ["string"],
      "uncertainty": "string"
    }
  }
  ```
- **Rendered AI Blocks:**
  1. `臨床摘要（可編輯）` (editable textarea/summary)
  2. `重點與依據` (cards grouped by item `第 X 題`, finding + evidence)
  3. `功能影響`
  4. `風險考慮` (bulleted list)
  5. `跟進時可問` / `跟進問題` (bulleted list)
  6. `可討論嘅下一步` (bulleted list)
  7. `資料限制` / uncertainty notice

### 4.4 Report Generation & Structure
Clicking `生成計分報告` / `Generate scoring report` (or `檢視` from Scoring Records) renders the printable report view in `/app`:
- **Top Toolbar (`.no-print`):** `返回修改`, `<SCALE> 計分報告 · <CASE_ID>`, `儲存紀錄`, `列印／儲存 PDF` (calls `window.print()`).
- **Printable Sheet (`.report-sheet`, `max-width: 980px`, `padding: 44px 48px 26px`):**
  1. **Header:** `澄分 ClearScore` brand + `機密 · 臨床輔助文件` / `Confidential · Clinical support document`
  2. **Title Block:** `<SCALE> 計分報告` / `<SCALE> Scoring Report`, subtitle (`<Scale Name> · <N> 個項目 · <Date>`), `報告編號` / `Report ID` (`<SCALE>-<epochMs>`, e.g., `PHQ9-1794281526960`)
  3. **Case Metadata Grid (`.report-meta`):** `個案稱謂`, `個案編號`, `評估日期`, `心理學家`
  4. **Score & Severity Card (`.report-result`):** Large total (`4 / 27` or `72 / 126`), completed items count, severity badge (`症狀級別` / `Highest subscale level`), and dynamic interpretive summary paragraph
  5. **DASS-21 Subscale Breakdown (`.report-subscores`, DASS-21 only):** Cards for `Depression`, `Anxiety`, `Stress` (`score / 42` + severity pill + note `Each subscale score is doubled to match DASS-42`)
  6. **Score Position Bar (`.score-bands`):** Segmented threshold bar with position marker (`分數位置` / `Score position`; 3 stacked bars for DASS-21)
  7. **Response Distribution (`.report-analytics`):** Horizontal frequency bar chart for each option (`0..3` or `0..5`) + total item count
  8. **AI Assisted Clinical Analysis (`.report-ai-analysis`, optional):** Badge `已由心理學家核對`, summary, 2-col `重點與依據` cards, 2-col `功能影響` / `風險考慮` / `跟進問題` / `可討論嘅下一步`, and `資料限制：` box
  9. **Clinician Notes (`.report-comment`):** Rendered if psychologist note is non-empty
  10. **Item-by-Item Table (`.report-responses`):** Legend row + table (`項目`, `評估內容`, `答案`, `分數`) + `總分` footer row
  11. **Usage Note (`.report-note`):** `報告使用說明` / `How to use this report`
  12. **Footer (`.report-footer`):** `由澄分 ClearScore 產生 · 心理學家核對後使用 · <SCALE>` / `Produced by ClearScore 澄分 · for use after psychologist review · <SCALE>`

### 4.5 Scoring Records (`計分紀錄`)
- Client filter pills (`全部個案`, per-case IDs such as `DEMO-001`)
- Toolbar: `匯出紀錄 JSON` (downloads `norma-clearscore-records.json`), `匯入 JSON`, `刪除全部`, `新增評估`
- **Score Trend Chart (`分數趨勢`):** Custom SVG line chart showing score trajectory per scale with dashed cutoff threshold lines
- **Records Table:** Columns `個案／報告`, `量表`, `分數`, `操作` (`檢視` button)

---

## 5. Visual Design System & CSS Specifications

### 5.1 Typography
- **UI Sans:** `"Geist", "Noto Sans TC", "PingFang HK", "Microsoft JhengHei", system-ui, sans-serif`
- **Editorial Serif:** `Georgia, Times New Roman, Noto Sans TC, PingFang HK, Microsoft JhengHei, serif`
- **Monospace (IDs, codes, numeric scores):** `ui-monospace, Geist Mono, monospace`

### 5.2 Color Palette (`:root` Tokens)
- **Surfaces & Neutrals:**
  - `--ground: #f2f4f7` | `--surface: #fff` | `--raised: #f7f8fa` | `--active: #e9ebee`
  - `--border: #e6e6e6` | `--rule: #f0f0f0` | `--control: #d4d4d4`
- **Text:**
  - `--text: #0a0a0a` | `--ink-soft: #3d4451` | `--muted: #62697a`
- **Brand & Charts:**
  - `--primary: #141414` | `--brand: #0a2e6b` | `--brand-deep: #08245a`
  - `--chart-1: #141414` | `--chart-2: #8a8a8a` | `--chart-3: #1d5fbf`
- **Severity Tones & Pills:**
  - Minimal: text `#1e5b26`, bg `#e3f1e5`, accent `#2e7d32`
  - Mild: text `#8a5a14`, bg `#faf1dc`
  - Moderate: text `#92400e`, bg `#f9e9cf`
  - High / Moderately Severe: text `#a03a12`, bg `#fae7db`, accent `#b23a10`
  - Severe: text `#831c1e`, bg `#fdecea`, accent `#c4242a`
  - Neutral: text `#3d3d3d`, bg `#eee`

### 5.3 Layout, Breakpoints & Print CSS
- **Tokens:** `--radius-card: 8px`, `--radius-control: 6px`, `--radius-chip: 4px`, `--gap: 16px`, `--pad: 24px`, `--control-height: 36px`
- **Containers:** `.topbar` (`padding-inline: max(24px, 50vw - 604px)`, `height: 48px`), `.workspace` / `.secondary-page` (`max-width: 1256px`), `.report-sheet` (`max-width: 980px`).
- **Breakpoints:**
  - `<= 1180px`: `.work-grid` sidebar narrows to `288px`
  - `<= 1020px`: `.work-grid` stacks to 1 column with `.score-column` moved to top (`order: -1`) as a 2-col `.score-panel`; `.case-strip` becomes 2 columns; records table hides 4th column
  - `<= 960px` / `<= 900px`: item response rows stack vertically (`1fr`), touch target `min-height: 46px`
  - `<= 820px`: `.topbar` wraps nav to second row (`order: 3; width: 100%`), hides `.clinician`, progress strip becomes 2×2, report analytics & AI columns stack to 1 column
  - `<= 620px` / `<= 560px`: hides `.brand small`, `.case-strip` & `.subscore-grid` become 1 column, report sheet drops borders/radius (`padding: 24px 18px 20px`)
- **Print Rules (`@media print`):**
  - `@page { size: A4; margin: 12mm }`
  - `.no-print { display: none !important }`
  - White background, removes sheet borders/shadows/padding, enforces `print-color-adjust: exact`, applies `break-inside: avoid` across cards, rows, charts, and AI findings.

---

## 6. Issues Observed in Reference Site (Avoid When Rebuilding)

1. **Seeded Data Encoding (`???? A`):** Existing seeded `DEMO-001` records in Scoring Records and Report View showed `???? A` instead of `示範個案 A`. Ensure UTF-8 encoding is preserved in seed files and `localStorage` serialization.
2. **Mixed Simplified/Traditional Script in AI Output:** One AI response contained Simplified Chinese (`照顧日常事务方面`) inside a Traditional Chinese (`zh-HK`) session. Enforce `繁體中文（香港書面語／粵語語氣選項）` in the `/api/analyze` system prompt.
3. **Tablet Grid Gap (`862px`):** In the Case Information card at ~862px width, the `示範資料` badge occupied the first grid cell and pushed `個案稱謂` to the right, leaving blank space below the badge. Place the badge in the card header instead of inside the form grid.
