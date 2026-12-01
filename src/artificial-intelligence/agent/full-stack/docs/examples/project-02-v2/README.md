# 项目 02 v2：图化客服系统

把 2.x 的 `createAgent` 客服 v1 改写成显式 `StateGraph`：节点、State、条件路由、人工审批与断点恢复都在代码里。

## 安装

```bash
bun install
```

## 无 Key 验收

```bash
bun run demo
```

预期 8 个 PASS：

1. 图按 `agent → tools → agent` 跑通 FAQ 工具循环，`events` 由 reducer 追加。
2. 退款触发 `interrupt`，`approve` 后继续执行 `refund`，且恢复不重置 `steps`。
3. `reject` 后不执行退款，同一轮所有挂起 `tool_call` 都补 error `ToolMessage`。
4. 模型反复要工具时，业务上限 `MAX_STEPS` 截断并转人工；fallback 为当前轮所有 `tool_call` 补 `ToolMessage`，不抛 `GraphRecursionError`。
5. 同一 `thread_id` 的下一轮请求把 `steps` 重置为 0，不被上一次 `fallback` 影响。
6. 裸环在 `recursionLimit: 3` 下抛 `GraphRecursionError`。
7. 两轮工具后的正常回答不被业务计数器误判成 `fallback`。
8. 非 `admin` 调用退款时，`permission_denied` 冒泡到入口映射 403。

## CLI 对话

```bash
OPENAI_API_KEY=sk-xxx bun run chat ticket-1001
```

- 普通问题直接回答。
- 触发退款时，CLI 会问 `approve refund? (y/n)`；`y` 走 `Command({ resume })` 恢复。
- 同一 `thread_id` 的第二轮会带上历史消息。

## 启动服务

```bash
SERVICE_API_KEY=dev-key \
OPENAI_API_KEY=sk-xxx \
PORT=8787 \
bun run start
```

```bash
# 普通问题
curl -s http://127.0.0.1:8787/api/chat \
  -H 'authorization: Bearer dev-key' \
  -H 'x-role: admin' \
  -H 'x-tenant-id: t_acme' \
  -H 'content-type: application/json' \
  -d '{"threadId":"t1","message":"退款多久到账？"}'

# 触发退款审批（返回 202）
curl -s http://127.0.0.1:8787/api/chat \
  -H 'authorization: Bearer dev-key' \
  -H 'x-role: admin' \
  -H 'x-tenant-id: t_acme' \
  -H 'content-type: application/json' \
  -d '{"threadId":"t1","message":"退掉 ORD-1024"}'

# 审批通过（同一 threadId）
curl -s http://127.0.0.1:8787/api/chat \
  -H 'authorization: Bearer dev-key' \
  -H 'x-role: admin' \
  -H 'x-tenant-id: t_acme' \
  -H 'content-type: application/json' \
  -d '{"threadId":"t1","decision":"approve"}'
```

## 文件职责

| 文件 | 职责 |
|------|------|
| `src/state.ts` | `CustomerState`：messages / intent / approved / steps / events |
| `src/tools.ts` | `search_faq` 与 `refund`，退款工具内部校验 `admin` |
| `src/graph.ts` | 图装配：agent / tools / approval / fallback + 两条条件边 |
| `src/demo.ts` | 假模型，8 条断言，不需要 Key |
| `src/chat.ts` | CLI 入口，演示 `interrupt` → `Command({ resume })` |
| `src/server.ts` | Hono 入口，复用 v1 的 API Key 鉴权 |

## 边界

- 演示用 `MemorySaver`；跨进程审批要换 `PostgresSaver`，见 2.4 与 4.4。
- 审批只暴露 `approve` / `reject`；`edit` 需要参数编辑 UI。
- `server.ts` 只保留最小接线，未并入 v1 的 traceId、30s 超时与 usage 统计；这些以 v1 与阶段十为准。
- 示例信任 `x-role` 请求头；生产必须从 token / session 解析角色，不能信客户端声明。
- 成本单价、模型名与限流策略不在本篇范围。
