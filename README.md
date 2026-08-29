# 澜序 LANXU

> **让计划随状态而变。**  
> *Plan around your energy, not just your time.*

澜序（LANXU）是一款面向女性生活情境设计的 AI 个人精力管理与生活规划应用。

很多效率工具都很擅长回答一件事：**你还有多少时间。** 日历知道几点开会，To-do List 知道还有多少任务，旅行软件知道哪里值得去。但真正决定一个人能不能顺利完成这些安排的，并不只有时间。

同样的两个小时，在状态好的上午，可能足够完成一份高强度报告；在连续开会、睡眠不足、情绪波动或身体不适之后，却可能连一个原本很简单的任务都难以开始。周末计划好的 City Walk 也是如此：制定计划时觉得四小时刚刚好，真正到了当天，人的状态却已经发生了变化。

澜序想解决的，就是这种“计划是静态的，人却一直在变化”的矛盾。

我们希望把问题从“今天还有多少时间”进一步推进到：

> **今天的我，适合把精力放在哪里？**

---

## 为什么是 Personal Energy Management

澜序中的“精力”并不是一种可以被直接测量的生理能量，也不是每天醒来固定拥有 100 点、然后一路消耗到 0 的体力条。

在产品里，精力被理解为一种**动态的主观可用状态**：用户在当前时刻，还能够投入多少注意、行动和社会互动。

它会随着时间、任务、情绪、休息、睡眠、旅行和生活事件不断变化。一个活动也并不天然属于“消耗”或“恢复”。有人散步之后状态明显变好，也有人长时间步行之后更加疲惫；同一个人在不同情境下做同一件事，结果也可能完全不同。

因此，澜序的核心不是建立一张固定的“任务耗能表”，而是逐渐学习：谁，在什么状态下，做什么事情，持续多久，处于什么情境，以及过去通常发生了什么。

澜序把这套能力称为 **Personal Energy Model（PEM，个人精力模型）**。
PEM（Personal Energy Model）是一种基于纵向个体数据的动态潜在状态模型，
通过 EMA 与行为、时间及上下文变量持续估计和校正用户的当前可用精力状态，
并预测其未来状态轨迹及不确定性；模型通过在线学习个体时间节律与活动影响，
为下游自适应任务调度提供状态变量，而非将精力建模为固定、单向消耗的每日预算。

PEM 将个体精力表示为随时间变化的状态变量：
<img width="624" height="105" alt="de38e658-7239-4ba9-8201-f082808b6555" src="https://github.com/user-attachments/assets/d491f765-01ee-42ee-9350-ae5d0181b0e5" />

其中，`E(t)` 表示当前精力状态，`Cᵢ(t)` 表示这个人的时间节律，`Iₖ(t)` 表示任务和活动带来的变化，`X(t)` 表示睡眠、情绪、身体情境等修正因素，`ε(t)` 则表示系统无法提前掌握的变化。


---

## EMA：让模型知道“现在的我”是什么样

PEM 需要一个真实的状态锚点。

澜序使用 **EMA（Ecological Momentary Assessment，生态瞬时评估）** 来完成这件事。用户不需要填写复杂问卷，只需要在合适的时刻，用几秒钟告诉系统：

```text
现在大概有多少精力？

0 ━━━━━━━━━●━━━━━━ 100
             58
```

情绪记录可以作为可选输入，例如“低落、烦躁、紧张、平静、轻松、开心、兴奋”，用户也可以选择“说不上来”。

EMA 的价值不在于让用户一天填很多次，而在于让系统拥有少量但重要的校准点。早晨的一次 Check-in 可以成为当天预测的起点；重要任务完成后的一次快速反馈，可以帮助模型判断这项活动到底有多耗费；当预测置信度下降时，系统也可以只问一次“现在大概还有多少精力”，然后立刻重算后续计划。

因此，澜序的基本闭环是：

## 从状态记录走向真正的生活决策

澜序并不想停留在“记录情绪”和“画一条趋势图”。

状态记录真正有价值的地方，是它能够改变接下来的计划。

假设用户今天原本安排：

```text
10:00  写 Proposal
14:00  Meeting
16:00  整理资料
17:00  City Walk
20:00  回邮件
```

早晨 Check-in 之后，系统发现用户当前状态低于近期水平，而且下午已经存在固定会议。PEM 更新未来精力曲线后，Planner 可能生成一个新的建议版本：

```text
10:00  写 Proposal
14:00  Meeting
16:00  回邮件
17:30  轻量 City Walk

整理资料 → 明天
```

固定会议不会被移动，用户锁定的事项也不会被修改。所有改变都会先进入 Preview，用户可以全部接受、逐项接受，或者保持原计划。

系统需要说明“为什么改”，而不是只告诉用户“AI 认为这样更好”。

例如：

> 你过去几次在下午 3 点后的高认知任务更容易延期。  
> 所以这个版本把写作放在上午，把资料整理留到明天。

澜序的目标不是把一天塞得更满，而是减少**任务价值、Deadline、个人状态和现实生活之间的错配**。

---

## 工作、生活和旅行，本来就是同一张计划表

现实生活不会按照 App 的功能分类存在。

工作、学习、吃饭、社交、健身、散步、旅行，本来就发生在同一天，也会共同影响一个人的状态。因此，澜序不希望再把它们拆成几个彼此独立的模块。

旅行就是其中一个很典型的场景。

用户可能提前制定了四小时 City Walk：

```text
4 小时
4 个地点
8.2 km
```

真正到了当天，状态只有 47。

系统不会简单地告诉她“取消旅行”，而是可以生成一个轻量版本：

```text
2 小时
2 个地点
3.6 km

保留：
✓ 最想看的展览
✓ 收藏的咖啡馆

延后：
夜景点

移除：
购物街
```

在这个场景里，旅行和写报告使用的是同一套 PEM。它们的差别只是活动类型不同，而不是由两个互不认识的系统分别处理。

这也是澜序希望建立的长期能力：**让整个生活围绕一个持续学习的个人状态模型进行协调。**

---

## Why Women-first

澜序以女性生活情境作为首要设计起点，但它并不建立在“女性比男性更情绪化”这样的假设上。

真正值得关注的是，女性用户可能愿意记录的一些身体与生活信息，在现有产品中经常被分散处理。

工作和学习放在效率工具里，情绪放在 Mood Tracker 里，月经和身体感受放在周期应用里，旅行又在另一个应用里。当用户真正需要决定“今天要不要调整工作”“今晚还适不适合出去”“原计划要不要缩短”时，这些数据并不会自动汇合。

澜序希望让这些信息能够在用户授权的前提下进入同一套个人模型。

月经、疼痛、疲劳、头痛或其他身体感受都是**可选的 Context**。用户可以完全不启用这些功能，也不会影响核心规划能力。

系统同样不会使用这样的固定规则：

```text
经期 = 精力下降
```

只有当长期个人数据表明某个身体因素和用户自身的状态变化存在稳定关系时，它才会逐渐成为 PEM 的一个预测变量。

Women-first 对澜序来说，意味着**女性相关的身体与生活情境值得被认真纳入设计**，但最终如何影响计划，仍然由每个人自己的数据决定。

---

## Today：每天真正需要看的只有几件事

澜序的首页不会被做成一个复杂的健康 Dashboard。

用户打开 Today 后，最重要的是快速知道三件事：**我现在怎么样，今天最重要的事情是什么，下一步做什么比较合适。**

一个典型的 Today 页面可能是：

```text
当前状态：64

接近你的近期水平

预计较高状态窗口：
10:30 - 12:00

建议：
现在比较适合完成 Proposal 提纲。
```

下面是一条未来几个小时的 Energy Curve，以及今天的任务和生活活动。

用户可以快速记录状态、添加任务、重新规划，也可以直接说：

> 今天下午有点累，但晚上还想出去走走。

AI 会把这句话理解成状态变化和生活意图，再调用 PEM 与 Planner 生成候选计划。

---

## AI 在澜序里负责什么

澜序不会把所有智能都交给一个聊天机器人。

大语言模型适合理解自然语言、解析任务、理解用户表达和解释方案，但它不应该凭“常识”直接计算用户今天有多少精力。

因此系统内部会明确拆分职责：

```text
LLM
├─ 自然语言理解
├─ 任务解析
├─ 情绪文本理解
├─ 方案表达
└─ 调整原因解释

PEM
├─ Current Energy
├─ Energy Forecast
├─ Activity Impact
└─ Confidence

Planner
├─ Deadline
├─ Fixed Events
├─ 时间冲突
├─ 任务优先级
└─ Re-plan

Rules
├─ 数据权限
├─ 约束检查
└─ 安全校验
```

例如，用户说“今天特别烦，我不想把这几个任务都做完”，LLM 可以理解这句话，但最终 Energy 数值由 PEM 负责，哪些任务能够移动由 Planner 决定，固定日程和权限则由规则层保证。

AI 的价值在于让输入和解释变得自然，而不是替代产品本身的机制。

---

## Weekly Insights：真正了解自己的节奏

当数据逐渐积累，澜序会开始产生个人洞察。

例如：

> 你最近在上午 10:00–12:00 完成高认知任务比较稳定。

或者：

> 过去 5 次散步后，你在随后一小时内的自报精力平均提高约 6 分。  
> 样本：n = 5

又或者：

> 本周有 4 个任务实际完成时间比预计高出 30% 以上。

这些信息都应该带有样本量和不确定性。如果数据还不够，系统只会告诉用户：

> 还在学习。

澜序不会因为只有两次记录，就生成一条看起来非常“科学”的个人结论。

---

## 产品结构

澜序的一级导航保持简单：

```text
Today
Plan
Journey
Me
```

`Today` 是日常使用的中心，展示当前状态、Energy Curve、今天的计划和即时建议。`Plan` 管理工作、学习、生活活动和旅行计划。`Journey` 保存状态历史、周报、旅行和生活记录，让用户看到自己长期的变化。`Me` 则负责个人模型、身体情境、数据授权、隐私和设置。

推荐页面结构如下：

```text
/
├── onboarding
│   ├── welcome
│   ├── goals
│   ├── baseline-check
│   ├── optional-body-context
│   └── first-plan
│
├── today
│   ├── check-in
│   ├── energy-detail
│   ├── replan-preview
│   └── quick-add
│
├── plan
│   ├── calendar
│   ├── tasks
│   ├── task/:id
│   ├── activity/:id
│   └── travel/:id
│
├── journey
│   ├── timeline
│   ├── weekly-insight
│   └── day/:date
│
└── me
    ├── personal-model
    ├── body-context
    ├── integrations
    ├── privacy
    └── settings
```

---

## 技术架构

澜序采用移动端优先的 Vue 技术方案，并首先以 Web App / PWA 的形式实现。

前端核心技术栈：

```text
Vue 3
TypeScript
Vite
Vue Router
Pinia
Vant 4
UnoCSS
TanStack Vue Query
VueUse
Apache ECharts
vue-echarts
Day.js
Zod
Iconify / Lucide
vite-plugin-pwa
```

Vue 3 和 TypeScript 负责核心应用结构，Pinia 管理客户端交互状态，TanStack Vue Query 管理服务器状态和缓存。Vant 4 提供 Bottom Sheet、Picker、Dialog、TabBar 等移动端基础组件，品牌感更强的 `EnergyCard`、`EnergyOrb`、`AdaptiveTimeline` 和 `ReplanDiff` 则自行封装。

Energy Curve 与周报可使用 ECharts，Zod 用于 API、表单以及 LLM 结构化输出的 Schema 校验。

项目建议保持领域模块化：

```text
src/
├── app/
│   ├── router/
│   ├── stores/
│   └── providers/
│
├── modules/
│   ├── energy/
│   ├── checkin/
│   ├── tasks/
│   ├── planner/
│   ├── travel/
│   ├── body-context/
│   ├── insights/
│   └── assistant/
│
├── components/
│   ├── base/
│   ├── domain/
│   └── charts/
│
├── composables/
├── services/
├── schemas/
├── types/
├── styles/
└── views/
```

---

## UI 方向

澜序的视觉关键词是：**克制、温柔、清醒、低压力、生活感、轻量科技。**

它不会采用“大面积粉色 = 女性”的视觉语言，也不希望做成医疗健康系统常见的临床仪表盘。

基础 Design Tokens 可以从下面开始：

```css
:root {
  --bg-base: #F7F5F4;
  --surface-1: #FFFFFF;

  --text-primary: #29282C;
  --text-secondary: #747079;

  --brand-plum: #8A6F7D;
  --brand-mist: #D9CBD2;

  --energy-high: #7B8F7B;
  --energy-mid: #C3A36F;
  --energy-low: #A77A7D;

  --info: #6F8196;
  --danger: #B35D63;
}
```

Energy 的颜色只代表状态区间，不代表“好”或“坏”。低状态不应该被设计成报错，高状态也不应该被包装成一种必须维持的绩效目标。

---

## PWA 与离线体验

EMA 和任务记录属于非常高频的轻操作，因此澜序不应该因为网络不好就无法使用。

PWA 方案采用：

```text
App Shell
+
IndexedDB
+
Offline Outbox
+
Service Worker
```

断网时仍然可以打开 Today、记录 EMA、创建或修改任务，并查看最近一次 Energy Curve。恢复网络后，再异步同步。

如果 AI 服务暂时不可用，手动计划和基础 PEM 规则仍然应该正常工作。AI 是增强层，而不是整个应用的单点故障。

---

## API Draft

当前 API 可以从一个简单的领域接口开始：

```http
POST   /v1/checkins

GET    /v1/energy/current
GET    /v1/energy/forecast

GET    /v1/tasks
POST   /v1/tasks
PATCH  /v1/tasks/:id

POST   /v1/plans/replan
POST   /v1/plans/:id/apply

POST   /v1/activities/:id/feedback

GET    /v1/travel-plans
POST   /v1/travel-plans

GET    /v1/body-context/settings
PUT    /v1/body-context/settings

GET    /v1/insights/weekly

POST   /v1/assistant/intent
```

所有由 LLM 生成的结构化结果都需要经过 Zod 或 JSON Schema 校验。AI 生成候选操作后，由服务端重新做 Deadline、时间冲突、用户权限和固定日程检查，再允许真正写入。

---

## Core Types

```ts
export interface EnergyObservation {
  id: string
  userId: string
  timestamp: string
  energy: number
  mood?: MoodCode
  stress?: number
  source: 'ema' | 'predicted' | 'imported'
  trigger?: 'morning' | 'task_end' | 'uncertainty' | 'manual'
  note?: string
}

export interface EnergyForecastPoint {
  timestamp: string
  value: number
  lower: number
  upper: number
  confidence: number
  drivers: Array<{
    code: string
    contribution?: number
    label: string
  }>
}
```

---

## 隐私与数据原则

澜序会处理情绪、EMA 以及用户自愿记录的月经和身体情境，因此隐私不是附加功能，而是产品设计的一部分。

任务和一般日程属于普通数据；情绪、EMA 和个人规律属于敏感数据；月经和身体症状则属于更高敏感度的数据。

身体情境默认关闭。用户开启后，也需要单独决定这些信息是否允许进入 PEM。

当用户关闭权限时，后续预测必须停止使用这些字段。删除原始身体记录时，相应的派生特征和模型缓存也应该同步清理。

AI 请求同样遵循最小化原则。系统不应该为了生成一句简单解释，就把用户全部历史数据发送给大模型。

---

## MVP

Hackathon 阶段的目标不是做完所有能力，而是证明最核心的闭环：

```text
EMA
↓
Energy Forecast
↓
Adaptive Planning
↓
Execution
↓
Feedback
↓
Model Update
```

因此 MVP 重点实现 `Onboarding`、`EMA Check-in`、`Today`、`Energy Curve`、基础 `To-do`、固定与可移动任务、AI Re-plan、Before / After Preview，以及一个简单的旅行轻量模式。

真正的个体 ML、完整经期预测、AI Camera、大型 Analytics Dashboard 和自动旅行预订都不应该进入第一阶段。

---

## Hackathon Demo

一个完整的 Demo 可以从一个很普通的周六开始。

用户原本准备上午完成 Proposal，下午参加 Meeting，晚上去 City Walk。

早晨打开澜序后，她报告：

```text
Energy = 54
Mood = 一般
Sleep = 偏少
```

PEM 重新计算当天曲线，发现下午出现高负荷任务堆叠。

用户点击“重新规划”。

固定 Meeting 保持不动，Proposal 被调整到更合适的窗口，一个低优先级任务被延后，City Walk 则切换成轻量版本。

会议结束后，用户再次快速 Check-in：

```text
Energy = 39
```

后续曲线再次改变，澜序重新规划剩余时间。

晚上，用户反馈这次轻量 City Walk 实际让自己的状态有所恢复。这条信息进入 Activity Impact，成为 Personal Energy Model 的一个新样本。

整个 Demo 真正展示的是：

```text
状态发生变化
↓
计划理解变化
↓
用户继续生活
↓
系统从结果中学习
```

这也是澜序最核心的产品逻辑。

---

## Getting Started

```bash
git clone https://github.com/YOUR_NAME/lanxu.git
cd lanxu
pnpm install
pnpm dev
```

构建项目：

```bash
pnpm build
```

预览生产构建：

```bash
pnpm preview
```

---

## Recommended Dependencies

```bash
pnpm add   vue   vue-router   pinia   vant   @tanstack/vue-query   @vueuse/core   echarts   vue-echarts   dayjs   zod   @iconify/vue
```

开发依赖：

```bash
pnpm add -D   vite   @vitejs/plugin-vue   typescript   vue-tsc   unocss   vite-plugin-pwa   vitest   @vue/test-utils   eslint   prettier
```

---

## Roadmap

### V0 — Hackathon

先完成从状态记录到计划调整的核心闭环，让 EMA 真正改变 Energy Curve，让 Energy Curve 真正改变计划。

### V1 — Personalization

加入个人基线、Activity Impact、Active EMA、Weekly Insights 和日历同步，让模型开始从“通用规则”变成“这个人的规律”。

### V2 — Personal Energy Intelligence

继续引入 Mental / Physical / Social Energy、多维任务负荷、预测置信度以及更成熟的个人模型。

### V3 — Life Journey

在核心模型稳定后，再进一步扩展 Life Moment、旅行影像记录、AI 摄影和健康数据连接，让长期状态、生活经历和记忆形成更加完整的个人时间线。

---

## Product Principle

如果删除“AI”两个字，澜序仍然应该是一套成立的状态感知规划系统。

AI 让输入更自然，让规划更灵活，让解释更容易理解。

真正构成产品核心的，仍然是：

```text
Personal Energy Model
+
Adaptive Planning
+
Continuous Feedback
```

---

## License

TBD

---

<p align="center">
  <strong>澜序 LANXU</strong>
</p>

<p align="center">
  让计划随状态而变。
</p>

<p align="center">
  <em>Plan around your energy, not just your time.</em>
</p>
