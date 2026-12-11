// 项目 05 的语料：客服政策 16 篇（acme）+ 4 篇（globex）。
// 只用于检索工程演示，不包含任何真实客户信息。

import type { Doc, Relation } from './types.ts'

export const docs: Doc[] = [
  {
    id: 'd-refund-policy',
    title: '退款政策总则',
    tenantId: 'acme',
    docType: 'refund',
    roles: ['agent', 'editor'],
    status: 'published',
    version: 1,
    updatedAt: '2026-11-02',
    body: '退款总则：签收后 7 天内可申请无理由退款，定制商品与已激活的软件除外。\n\n退款申请需在订单详情页提交，审核通过后款项原路退回，通常 3-5 个工作日。\n\n一笔订单可以部分退款，赠品需一并退回；运费在无理由退款场景不退。'
  },
  {
    id: 'd-refund-timing',
    title: '退款到账时效',
    tenantId: 'acme',
    docType: 'refund',
    roles: ['agent', 'editor'],
    status: 'published',
    version: 1,
    updatedAt: '2026-11-03',
    body: '退款到账时效按支付渠道区分：微信与支付宝 1-3 个工作日，银行卡 3-5 个工作日，企业网银对公转账 5-7 个工作日。\n\n超过时效先查渠道受理状态，再提工单，不要重复提交退款申请。\n\n跨行转账遇节假日顺延，以银行受理时间为准。'
  },
  {
    id: 'd-refund-risk',
    title: '退款审核与风控',
    tenantId: 'acme',
    docType: 'refund',
    roles: ['editor', 'admin'],
    status: 'published',
    version: 1,
    updatedAt: '2026-11-04',
    body: '单笔退款超过 5000 元需风控复核，复核时长不超过 1 个工作日。\n\n同一账号 30 天内退款超过 3 次进入人工审核，审核不通过会短信告知原因。\n\n风控规则属于内部政策，不对客户直接引用。'
  },
  {
    id: 'd-refund-draft',
    title: '退款政策 2027 版（草稿）',
    tenantId: 'acme',
    docType: 'refund',
    roles: ['editor', 'admin'],
    status: 'draft',
    version: 2,
    updatedAt: '2026-12-01',
    body: '草稿：签收后 15 天内可申请无理由退款，生鲜类目除外。\n\n草稿内容未发布，不得用于客服答复。'
  },
  {
    id: 'd-invoice-rule',
    title: '发票开具规则',
    tenantId: 'acme',
    docType: 'invoice',
    roles: ['agent', 'editor'],
    status: 'published',
    version: 1,
    updatedAt: '2026-11-05',
    body: '发票类型：增值税普通发票与增值税专用发票，专用发票需提供一般纳税人资质。\n\n开票时间：订单完成后 24 小时内，发票金额以实付金额为准，不含优惠券抵扣。\n\n电子发票可在订单详情页下载，纸质发票 7 个工作日内寄出。'
  },
  {
    id: 'd-invoice-title',
    title: '发票抬头与合同主体',
    tenantId: 'acme',
    docType: 'invoice',
    roles: ['agent', 'editor'],
    status: 'published',
    version: 1,
    updatedAt: '2026-11-06',
    body: '发票抬头必须与合同主体一致，抬头税号错误会导致发票作废。\n\n合同主体变更后，原抬头发票需在 30 天内红冲重开，需提供变更证明与情况说明。\n\n红冲重开不影响原订单的开票次数。'
  },
  {
    id: 'd-account-login',
    title: '账号登录与锁定',
    tenantId: 'acme',
    docType: 'account',
    roles: ['agent', 'editor'],
    status: 'published',
    version: 1,
    updatedAt: '2026-11-07',
    body: '支持邮箱与手机号登录，同一账号可绑定多个登录方式。\n\n连续 5 次密码错误锁定 15 分钟，锁定期间可用短信验证码重置密码。\n\n异设备登录会触发二次验证，验证码 10 分钟内有效。'
  },
  {
    id: 'd-account-recover',
    title: '账号找回与实名',
    tenantId: 'acme',
    docType: 'account',
    roles: ['agent', 'editor'],
    status: 'published',
    version: 1,
    updatedAt: '2026-11-08',
    body: '找回账号需提供实名信息与最近一次登录设备，信息不一致时转人工核验。\n\n企业账号需管理员在后台发起找回，普通成员不能自行重置企业账号。\n\n核验通过后 24 小时内可重新登录。'
  },
  {
    id: 'd-perm-team',
    title: '团队角色与权限',
    tenantId: 'acme',
    docType: 'permission',
    roles: ['agent', 'editor'],
    status: 'published',
    version: 1,
    updatedAt: '2026-11-09',
    body: '团队角色分只读、编辑、管理三类，按最小权限分配。\n\n只读成员不能导出数据，也不能邀请新成员；编辑可维护知识库内容。\n\n管理员可邀请成员并分配角色，角色变更立即生效。'
  },
  {
    id: 'd-perm-audit',
    title: '管理员转交与审计',
    tenantId: 'acme',
    docType: 'permission',
    roles: ['admin'],
    status: 'published',
    version: 1,
    updatedAt: '2026-11-10',
    body: '管理员转交需原管理员与接手人双向确认，任一方拒绝则转交失败。\n\n所有权限变更写入审计日志，保留 180 天，支持按操作人检索。\n\n离职交接需在 3 个工作日内完成管理员转交。'
  },
  {
    id: 'd-backup-policy',
    title: '数据备份与恢复',
    tenantId: 'acme',
    docType: 'backup',
    roles: ['agent', 'editor'],
    status: 'published',
    version: 1,
    updatedAt: '2026-11-11',
    body: '每天 02:00 自动备份，备份保留 30 天，超期自动清理。\n\n恢复演练每季度一次，演练结果记录在运维台账。\n\n备份数据加密存储在同地域，不跨地域复制。'
  },
  {
    id: 'd-logi-sla',
    title: '物流时效与签收',
    tenantId: 'acme',
    docType: 'logistics',
    roles: ['agent', 'editor'],
    status: 'published',
    version: 1,
    updatedAt: '2026-11-12',
    body: '华东与华南 48 小时内送达，西北 72 小时，偏远地区顺延 1 天。\n\n签收后 24 小时内可在订单详情页申请改址，超时联系客服处理。\n\n签收时请核对包裹外观，破损可拒收并拍照留证。'
  },
  {
    id: 'd-pay-channel',
    title: '支付渠道规则',
    tenantId: 'acme',
    docType: 'payment',
    roles: ['agent', 'editor'],
    status: 'published',
    version: 1,
    updatedAt: '2026-11-13',
    body: '支持微信、支付宝、银行卡与企业网银，企业网银仅支持对公转账。\n\n企业网银转账需上传付款凭证，到账时间以银行受理为准，通常 5-7 个工作日。\n\n付款凭证需包含付款方、金额与流水号，缺一项会退回补传。'
  },
  {
    id: 'd-pay-fail',
    title: '支付失败排查',
    tenantId: 'acme',
    docType: 'payment',
    roles: ['agent', 'editor'],
    status: 'published',
    version: 1,
    updatedAt: '2026-11-14',
    body: '支付失败先查余额与单笔限额，再查渠道维护公告。\n\n重复扣款会在 1-3 个工作日自动退回，无需客户重复支付。\n\n渠道返回超时不代表支付失败，先查订单支付状态再答复。'
  },
  {
    id: 'd-order-query',
    title: '订单查询与改址',
    tenantId: 'acme',
    docType: 'order',
    roles: ['agent', 'editor'],
    status: 'published',
    version: 1,
    updatedAt: '2026-11-29',
    body: '订单查询需提供订单号后四位，订单 ORD-1024 已于 2026-11-28 签收。\n\n签收前可在订单详情页改址，签收后改址需联系客服并补差价。\n\n订单号属于个人信息，答复时只展示后四位。'
  },
  {
    id: 'd-member-benefit',
    title: '会员权益与优惠券',
    tenantId: 'acme',
    docType: 'product',
    roles: ['agent', 'editor'],
    status: 'published',
    version: 1,
    updatedAt: '2026-11-15',
    body: '会员分银卡、金卡、黑卡三档，金卡每月一张免运费券。\n\n优惠券不可叠加使用，退款时按实付金额退回，优惠券不返还。\n\n会员等级按近 12 个月消费金额计算，每月 1 日更新。'
  },
  {
    id: 'g-refund-policy',
    title: 'Globex 退款政策',
    tenantId: 'globex',
    docType: 'refund',
    roles: ['agent'],
    status: 'published',
    version: 1,
    updatedAt: '2026-11-16',
    body: 'Globex 退款需在签收后 14 天内申请，款项 7 个工作日内原路退回。\n\n跨境订单退款受汇率影响，以退款当日汇率为准。'
  },
  {
    id: 'g-invoice-rule',
    title: 'Globex 发票规则',
    tenantId: 'globex',
    docType: 'invoice',
    roles: ['agent'],
    status: 'published',
    version: 1,
    updatedAt: '2026-11-17',
    body: 'Globex 发票抬头为各子公司主体，开票周期 5 个工作日。\n\n发票一经开具不支持修改抬头，需红冲后重开。'
  },
  {
    id: 'g-account-login',
    title: 'Globex 账号登录',
    tenantId: 'globex',
    docType: 'account',
    roles: ['agent'],
    status: 'published',
    version: 1,
    updatedAt: '2026-11-18',
    body: 'Globex 账号锁定后需联系客服解锁，不支持短信自助重置。\n\n登录需通过企业 SSO，个人邮箱无法注册。'
  },
  {
    id: 'g-security',
    title: 'Globex 数据安全',
    tenantId: 'globex',
    docType: 'security',
    roles: ['admin'],
    status: 'published',
    version: 1,
    updatedAt: '2026-11-19',
    body: 'Globex 数据仅限境内访问，导出需安全审批。\n\n审计日志保留 365 天，按季度复核权限。'
  }
]

/** 图谱边：只在同租户内生效；跨租户边用于验证隔离 */
export const relations: Relation[] = [
  {
    from: 'd-refund-policy',
    to: 'd-refund-timing',
    type: 'references',
    tenantId: 'acme'
  },
  {
    from: 'd-refund-timing',
    to: 'd-pay-channel',
    type: 'depends_on',
    tenantId: 'acme'
  },
  {
    from: 'd-invoice-rule',
    to: 'd-invoice-title',
    type: 'references',
    tenantId: 'acme'
  },
  {
    from: 'd-account-login',
    to: 'd-account-recover',
    type: 'references',
    tenantId: 'acme'
  },
  {
    from: 'd-account-recover',
    to: 'd-perm-audit',
    type: 'escalates_to',
    tenantId: 'acme'
  },
  {
    from: 'd-perm-team',
    to: 'd-perm-audit',
    type: 'references',
    tenantId: 'acme'
  },
  {
    from: 'd-backup-policy',
    to: 'g-security',
    type: 'depends_on',
    tenantId: 'acme'
  },
  {
    from: 'd-refund-policy',
    to: 'g-refund-policy',
    type: 'references',
    tenantId: 'acme'
  }
]

export interface EvalCase {
  id: string
  question: string
  role: 'agent' | 'editor' | 'admin'
  tenantId: string
  gold: string[]
  expectRefusal?: boolean
  /** 不该出现在结果里的文档：权限与租户边界 */
  forbidden?: string[]
}

/** 20 条评估集：语义、精确编号、多跳、权限、拒答各覆盖一点 */
export const evalCases: EvalCase[] = [
  {
    id: 'q01',
    question: '退款多久到账',
    role: 'agent',
    tenantId: 'acme',
    gold: ['d-refund-timing']
  },
  {
    id: 'q02',
    question: '企业网银退款到账要几天',
    role: 'agent',
    tenantId: 'acme',
    gold: ['d-refund-timing', 'd-pay-channel']
  },
  {
    id: 'q03',
    question: '退款申请条件是什么',
    role: 'agent',
    tenantId: 'acme',
    gold: ['d-refund-policy']
  },
  {
    id: 'q04',
    question: '发票抬头和合同主体不一致怎么办',
    role: 'editor',
    tenantId: 'acme',
    gold: ['d-invoice-title']
  },
  {
    id: 'q05',
    question: '开票需要多久',
    role: 'agent',
    tenantId: 'acme',
    gold: ['d-invoice-rule']
  },
  {
    id: 'q06',
    question: '密码错几次会锁定',
    role: 'agent',
    tenantId: 'acme',
    gold: ['d-account-login']
  },
  {
    id: 'q07',
    question: '账号找不回怎么办',
    role: 'agent',
    tenantId: 'acme',
    gold: ['d-account-recover']
  },
  {
    id: 'q08',
    question: '只读成员能导出数据吗',
    role: 'agent',
    tenantId: 'acme',
    gold: ['d-perm-team']
  },
  {
    id: 'q09',
    question: '管理员转交怎么操作',
    role: 'admin',
    tenantId: 'acme',
    gold: ['d-perm-audit']
  },
  {
    id: 'q10',
    question: '备份保留多久',
    role: 'agent',
    tenantId: 'acme',
    gold: ['d-backup-policy']
  },
  {
    id: 'q11',
    question: '西北多久能送达',
    role: 'agent',
    tenantId: 'acme',
    gold: ['d-logi-sla']
  },
  {
    id: 'q12',
    question: '企业网银转账要上传什么',
    role: 'agent',
    tenantId: 'acme',
    gold: ['d-pay-channel']
  },
  {
    id: 'q13',
    question: '支付失败怎么排查',
    role: 'agent',
    tenantId: 'acme',
    gold: ['d-pay-fail']
  },
  {
    id: 'q14',
    question: 'ORD-1024 签收了吗',
    role: 'agent',
    tenantId: 'acme',
    gold: ['d-order-query']
  },
  {
    id: 'q15',
    question: '会员有什么权益',
    role: 'agent',
    tenantId: 'acme',
    gold: ['d-member-benefit']
  },
  {
    id: 'q16',
    question: '优惠券退款怎么算',
    role: 'agent',
    tenantId: 'acme',
    gold: ['d-member-benefit']
  },
  {
    id: 'q17',
    question: '退款超过 5000 需要审核吗',
    role: 'agent',
    tenantId: 'acme',
    gold: [],
    forbidden: ['d-refund-risk']
  },
  {
    id: 'q18',
    question: 'Globex 退款要几天',
    role: 'agent',
    tenantId: 'globex',
    gold: ['g-refund-policy']
  },
  {
    id: 'q19',
    question: '今天天气怎么样',
    role: 'agent',
    tenantId: 'acme',
    gold: [],
    expectRefusal: true
  },
  {
    id: 'q20',
    question: '合同主体变更后发票能重开吗',
    role: 'agent',
    tenantId: 'acme',
    gold: ['d-invoice-title']
  }
]
