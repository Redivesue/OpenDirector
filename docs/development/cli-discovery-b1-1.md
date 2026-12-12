# CLI discovery B1_1 / CLI 发现 B1_1

**Decision: reject B1_1 as the basis for the next optimization.** Preserve its measured source, raw traces and corrected usage reports. Return to the archived B1 for analysis, keeping main as a control. The bundled changes failed efficiency acceptance; this single sample does not independently invalidate every subchange.

**决策：本轮 B1_1 优化方案不采纳，不作为下一轮优化的基础。** 保留实测源码、原始 trace 和修正后的统计；回看归档 B1，同时保留 main 对照。这是整组改动未通过效率验收，不代表单次样本已分别证明所有子改动都无效。

## Evidence and limits / 证据与边界

Issue [#778](https://github.com/ThinkFlowLab/OpenDirector/issues/778) proposes layered command discovery. A local comparison against main `3de24d108f08d03f9e7ceca9e307096d6df11b5a` used DeepSeek Harness CLI, the same DeepSeek-V4.1-Flash selection, seven identical prompts covering five adapted stages, and the same image, video and speech services. Both runs disabled the unrelated REA MCP plugin in an isolated process configuration. Each request advertised 24 tools. Both runs completed the five adapted stages.

本地对比固定了 main 版本、DeepSeek Harness CLI 模型、七轮提示词、五个适配阶段和媒体服务，并在独立进程配置中关闭无关 REA MCP 插件；每次请求均为 24 个工具。两次运行均完成五个适配阶段。

| Metric / 指标 | main | B1 |
| --- | ---: | ---: |
| Uncached input / 未缓存输入 | 59,510 | 97,239 |
| Model requests / 模型请求 | 89 | 88 |
| Shell calls containing discovery / 含发现操作的 Shell 调用 | 20 | 28 |
| Wall time / 总耗时（秒） | 291.086 | 319.468 |

This is one run per variant, not a statistically established performance effect. Neither run had a request with zero cache-read tokens. B1's unscoped model list and voice list each produced 49,931-character truncated tool output. Repeated schema descent, an ambiguous JSON-help flag and repeated project reads also enlarged history. Rounds 2, 6 and 7 accounted for about 88% of the uncached-input increase. These observations motivate B1_1; they do not prove how much any individual change will save.

每版只有一次运行，不能据此断言稳定的性能变化。两版均未出现缓存读取归零。B1 的未筛选模型、音色列表各出现一次 49,931 字符的截断输出；多次下钻、JSON 帮助参数歧义及重复读取工程也扩大了历史。第 2、6、7 轮约占未缓存输入增量的 88%。这些证据用于选择优化点，不能证明单项改动的节省幅度。

## Changes and acceptance / 改动与验收

| Observed problem / 问题 | B1_1 behavior / 行为 |
| --- | --- |
| Short field help omitted usable examples / 短帮助缺少可套用示例 | Selected union paths produce complete schema examples, including generation intent and version entries / 按分支生成完整 schema 示例，保留生成意图与版本项 |
| Repeated descent / 多次下钻 | Multiple field paths per call; identical examples deduplicated / 一次查询多个字段，相同示例去重 |
| JSON flag mistaken for a path option / JSON 标志被误当路径参数 | Explicit `--help-field-json PATH`; conflicting formats rejected / 路径参数明确，同时使用两种格式时拒绝 |
| Large catalogs enter model context / 大目录进入上下文 | Filter before paging, default 20 summary records, counts and continuation commands / 先筛选后分页，默认 20 条摘要，附数量和继续命令 |
| Voice selection needs complete provenance / 音色选择需要完整来源 | Preserve connection/cursor/capability metadata; `--full` reads selected voice transcripts and selection fields / 保留连接、游标、能力信息，按需读取完整音色字段 |

Contract validation covers multiple media variants, schema parsing, invalid help with no execution, filtered catalog continuation, provider cursors and full voice-selection readback through HTTP and Agent CLI transports. No business validator, provider admission rule or authorization is relaxed. Summary projection does not reduce service-side catalog fetching. A new comparable end-to-end run is required before claiming token or latency improvement.

契约验证覆盖多种媒体分支、schema 解析、无效帮助不执行、筛选后续查、服务端游标，以及 HTTP 和 Agent CLI 两条传输的完整音色读回。业务校验、服务准入与权限保持有效。摘要投影不会减少服务端目录读取量。Token 和耗时收益需要新的同条件端到端测试确认。

## B1_1 measured outcome / B1_1 实测结果

The candidate passed the same five adapted stages, with 255 automated checks passed and seven skipped. Bilingual catalog checks reported zero problems. Original image, video and audio bytes matched their persisted fingerprints; the image was 1536×1024 and the video was 5.175 seconds. A preliminary attempt without model configuration was stopped and excluded. The valid run copied B1's model configuration byte-for-byte and retained 24 tools and zero REA tools in all seven request headers.

候选版完成相同的五阶段适配流程，自动检查 255 项通过、7 项跳过，双语目录检查无问题。图片、视频和音频原始文件与持久化指纹一致；图片为 1536×1024，视频为 5.175 秒。缺少模型配置的预备运行已停止并排除；正式运行复制 B1 的同一份配置，七个请求头均为 24 个工具，无 REA 工具。

| Metric / 指标 | main | B1 | B1_1 |
| --- | ---: | ---: | ---: |
| Uncached input / 未缓存输入 | 59,510 | 97,239 | 100,049 |
| Model requests / 模型请求 | 89 | 88 | 127 |
| Discovery shell calls / 发现调用 | 20 | 28 | 45 |
| Wall time / 总耗时（秒） | 291.086 | 319.468 | 471.904 |

**Efficiency acceptance is not met in this sample.** B1_1 reduced uncached input in rounds 2 and 6 by a combined 17,075 tokens against B1, but rounds 3, 4 and 7 grew. Round 7 alone grew by 14,984 tokens. More discovery, state reads, recovery and media checks accompanied the run. Model list outputs were approximately 400 characters; the explicit 50-voice query returned 19,548 characters and subsequent filtered queries were smaller. Catalog projection helps bound individual observations; it does not establish an end-to-end efficiency gain. The next iteration should reduce redundant discovery and object reads, improve use of receipt continuations, and trace rejected version/model-option inputs before adding more help.

**该样本未通过效率验收。** 第 2、6 轮未缓存输入合计减少 17,075 token，但第 3、4、7 轮增加，第 7 轮单独增加 14,984 token。运行中出现了更多发现、状态读取、错误恢复和媒体检查。模型列表约 400 字符；明确请求 50 条音色时返回 19,548 字符，后续筛选查询更短。有界目录改善单次观察，不能证明端到端收益。下一轮应减少重复发现和对象读取、提高回执续接的使用率，并追踪版本及模型选项拒绝后再增加帮助文本。

All tables use corrected native usage: join persisted `assistant/message` records to ACP by either `messageId` or `toolCallId`. Message-ID-only extraction omitted 18 main, 15 B1 and 11 B1_1 requests containing only tool calls and empty reasoning. All 89/88/127 native messages are now reconciled with zero unmatched records; earlier extraction reports are retained separately. These figures are model-reported usage, not provider invoices.

表中均使用修正后的原生用量：通过 `messageId` 或 `toolCallId` 关联 ACP 与原生 `assistant/message`。仅按消息标识关联时漏掉了 main 18 次、B1 15 次、B1_1 11 次只有工具调用和空推理的请求；修正后 89／88／127 条原生消息均已核对，无未关联记录，早期统计另行保留。这些数值为模型报告用量，不是服务商账单。

## Returning to B1 and assessing B2 / 回看 B1 与评估 B2

Here “B2” is a local working label for the invocation simplifications in the second half of RFC #778; that RFC does not formally number a B2 stage. B1 reduced individual discovery outputs, but its measured uncached input still exceeded main by 63.4%. In B1 round 2, the agent repeatedly inspected specification, item, binding and submission schemas. The evidence supports investigating the work of constructing a valid command, beyond the size of each help response.

这里的 B2 是 #778 后半段“调用形态简化”的本地简称，RFC 没有正式编号为 B2。B1 缩短了单次发现输出，但实测未缓存输入仍比 main 高 63.4%。B1 第 2 轮反复查询配置、节点、绑定及提交结构，说明值得进一步减少拼装有效命令的工作。

Prioritize separately measurable `image create` and `ref add/list` slices, as proposed by the RFC. They should expand creative intent into existing shared commands, retaining atomicity, operation identities, model/reference validation, locks and version checks. Derive new object identities deterministically from the operation where needed for replay. Version shorthand must preserve every required object version; silently reading and accepting the latest revision defeats optimistic concurrency. Reuse receipt continuations. Placement shorthand depends on the shared placement service in #642.

优先按 RFC 拆成可分别测量的 `image create` 和 `ref add/list`。将创作意图展开为现有共享命令，保留原子性、操作身份、模型与引用校验、锁和版本检查；需要重放时，新对象身份应能由原操作稳定派生。版本简写必须保留全部所需对象版本，不能通过静默读取并接受最新版本绕过乐观锁。续接沿用回执；摆放简写依赖 #642 的共享定位服务。

This mechanism can reduce schema decisions, identifier copying and repair loops, making it a stronger efficiency hypothesis than B1_1. Benefits remain unproven. Hold discovery text and model/voice output constant while testing each slice against both main and B1. Use the RFC's five repetitions per variant, preferably interleaved, with the same adapted workflow and isolated harness profile. Report medians and spread for uncached input, native requests, discovery, rejected commands and elapsed time; require equal creative scope and no loss of reference/adoption correctness. Implementing B2 or running these repetitions is not part of this assessment.

这种机制有机会减少结构选择、标识抄写和错误恢复，比 B1_1 更值得验证，但收益尚未证明。每个切片保持发现文本和模型／音色输出固定，同时对照 main 与 B1；按 RFC 每版五次，尽量交错运行，固定适配流程和隔离配置。报告未缓存输入、原生请求、发现、拒绝次数和耗时的中位数及波动；创作范围不减，引用与采用正确性不得下降。本次只作评估，不启动 B2 实现或多次付费评测。
