export const legal = {
  updated: '最后更新：2026年12月21日',
  terms: {
    title: '服务条款',
    pageTitle: '服务条款 | HeroUI Editor',
    description: 'Blocks Pro 的购买、开发者席位、交付、更新与退款条款。',
    sections: [
      {
        id: 'scope',
        title: '1. 适用范围与独立性',
        paragraphs: [
          '本条款适用于付费 Blocks Pro 源码包，以及用于访问它的站点账号和购买行为。免费的 heroui-editor 核心仍采用 MIT 许可；本条款不限制你在该许可下的权利。',
          'HeroUI Editor 是独立项目，与 HeroUI 团队无关联，未获其背书或赞助。HeroUI 及其他第三方商标归各自权利人所有。',
        ],
      },
      {
        id: 'license',
        title: '2. 购买与许可',
        paragraphs: [
          '一次性购买授予一个开发者席位的非独占、不可转让许可。每位阅读或修改 Blocks Pro 源码的开发者都需要单独的席位。可用于不限数量的自有和客户产品及部署，包括商业产品。',
          '购买包含自购买日起 12 个月内发布的 Blocks Pro 版本。已获得版本可按许可永久使用；该期限之后发布的版本不包含在内。本产品不是订阅，不会自动续费。',
        ],
      },
      {
        id: 'payment',
        title: '3. 付款',
        paragraphs: [
          '购买价格以结账时显示的 USD 标价为准。付款由 Stripe 处理；站点及其 Worker 不存储完整卡数据。适用税费、关税及银行收取的费用由买方承担。',
          '未来版本或购买的价格可能调整，后续调价不影响已完成的购买。',
        ],
      },
      {
        id: 'delivery',
        title: '4. 交付与访问',
        paragraphs: [
          '付款确认后，即可在 /purchases 查看订单并下载源码包。也可使用 heroui-editor-pro CLI 登录、安装和更新有权使用的版本，并通过账号管理 CLI 与 CI 访问令牌。',
          '本产品采用电子交付。源码包内附 LICENSE-PRO.md 或许可声明。付款后如无法访问，请联系 support@tszones.com。',
        ],
      },
      {
        id: 'restrictions',
        title: '5. 许可限制',
        paragraphs: [
          '不得转售、再授权或公开再分发源码；不得用它制作衍生模板、脚手架、组件库、课程等源码分发产品；不得删除版权、许可或第三方声明。',
          '第三方依赖仍受各自许可约束。本条款与交付包内许可文件冲突时，许可授予以该许可文件为准。',
        ],
      },
      {
        id: 'refunds',
        title: '6. 退款',
        paragraphs: [
          '购买后 14 天内可申请全额退款，无需说明理由。请发邮件至 support@tszones.com 申请。退款通过 Stripe 原路退回，到账时间取决于 Stripe 和你的银行。',
          '退款后许可终止，你必须停止使用 Blocks Pro 源码并删除副本。站点及 CLI 或 CI 令牌对付费源码的下载访问将被撤销。',
        ],
      },
      {
        id: 'warranty',
        title: '7. 保证与责任',
        paragraphs: [
          '软件按“现状”提供，不提供任何明示或默示担保，包括适销性、特定用途适用性及不侵权担保。',
          '在法律允许的最大范围内，我们不承担间接或后果性损失，总责任以你实际支付的金额为限。本条款不限制依法不能限制的消费者权利或责任。',
        ],
      },
      {
        id: 'changes',
        title: '8. 条款变更',
        paragraphs: [
          '我们可针对未来购买更新条款。购买时生效的版本适用于该次购买。除非法律要求，后续条款或价格不会改变你对已交付版本的权利。',
        ],
      },
      {
        id: 'contact',
        title: '9. 联系',
        paragraphs: [
          '购买、许可、退款或发票问题，请联系 support@tszones.com。',
        ],
      },
    ],
  },
  privacy: {
    title: '隐私政策',
    pageTitle: '隐私政策 | HeroUI Editor',
    description:
      'HeroUI Editor 如何处理账号、购买、访问令牌、反馈和站点统计数据。',
    sections: [
      {
        id: 'account-data',
        title: '1. 账号数据',
        paragraphs: [
          '我们保存你的邮箱和账号资料。选择 GitHub 登录时，还包括 GitHub 提供的姓名、头像、提供方标识和认证信息。使用邮箱注册时，密码仅以哈希形式保存。',
          'Session 记录包含有效期、认证信息、IP 地址和浏览器 User-Agent，用于登录、安全与防滥用。',
        ],
      },
      {
        id: 'purchase-data',
        title: '2. 购买与访问令牌',
        paragraphs: [
          '我们保存订单 ID、产品版本、条款版本、标价与实付金额、币种、时间、付款状态、Stripe Checkout session 和 PaymentIntent 标识，以及退款和争议记录。卡数据由 Stripe 处理，我们不存储卡号或完整卡数据。',
          'CLI 与 CI 访问令牌记录包含名称、类型、创建时间、最近使用时间和撤销时间。服务端仅存令牌的 SHA-256 哈希，明文只在创建时返回一次。设备授权使用临时哈希设备密钥和短期有效的确认码。下载记录关联账号、令牌、版本和时间。',
        ],
      },
      {
        id: 'feedback',
        title: '3. 反馈与支持',
        paragraphs: [
          '反馈表单收集留言、必填邮箱和你主动上传的图片。反馈保存在内部反馈与 ERP 系统，上传图片保存在 Cloudflare R2。我们也会保存支持邮件往来。',
        ],
      },
      {
        id: 'editor-content',
        title: '4. 编辑器内容',
        paragraphs: [
          '编辑器在浏览器中运行。普通的本地编辑不会向我们发送文档正文、卡片内容或项目源码。你主动在反馈或支持请求中提交的文字和图片除外。',
          '选择托管图片上传时，图片会发送至 Cloudflare R2，并可通过公开图片 URL 访问。使用邮件模板导出时，主题、预览文本和正文会发送至 Worker 生成导出结果，该接口不保存内容。这些操作独立于本地编辑。',
        ],
      },
      {
        id: 'purposes',
        title: '5. 数据用途',
        paragraphs: [
          '数据用于提供账号、结账、下载、许可与更新，处理退款和争议，提供支持，防滥用与保护安全，以及统计页面使用情况、改进产品。我们不出售个人数据。',
        ],
      },
      {
        id: 'processors',
        title: '6. 服务提供方',
        paragraphs: [
          'Cloudflare 提供托管、D1 数据库存储、R2 文件存储与 Email Routing。Stripe 处理支付、退款和争议。仅在选择 GitHub 登录时由 GitHub 处理登录。内部反馈与 ERP 系统及邮箱服务处理反馈和支持邮件。',
          '我们使用 umami.tszones.com 上的自建 Umami，统计聚合页面访问、来源等使用情况，不用于广告或跨站跟踪。数据仅按提供这些服务或其他合法目的所需处理。',
        ],
      },
      {
        id: 'retention',
        title: '7. 存储与保留',
        paragraphs: [
          '账号数据保留至账号删除。订单、付款与退款记录按履约、重新下载、会计、税务及争议处理需要保留。账号删除后，部分记录仍可能因法律义务或争议而保留。',
          '反馈和支持邮件按处理需要保留；你可请求删除支持邮件。令牌记录按有效或撤销状态及账号删除处理。设备授权记录有有效期，过期后不能继续使用。',
        ],
      },
      {
        id: 'storage',
        title: '8. Cookie 与浏览器存储',
        paragraphs: [
          '站点使用认证必需的 session cookie。语言、主题及演示草稿偏好保存在浏览器 localStorage，不用于广告。我们不使用广告或跟踪 cookie。使用 Stripe 付款页或 GitHub 登录页时，其 cookie 由相应服务自行处理。',
        ],
      },
      {
        id: 'rights',
        title: '9. 你的权利',
        paragraphs: [
          '你可通过 support@tszones.com 请求访问、更正或删除数据，询问发票或提出隐私问题。处理请求前，我们可能需要验证你的邮箱。',
          '删除账号会导致无法访问购买记录、下载和令牌。法律要求或争议处理所需的订单记录可能继续保留。',
        ],
      },
      {
        id: 'security',
        title: '10. 安全',
        paragraphs: [
          '我们通过访问控制、密码与访问令牌哈希、加密连接等措施保护数据。任何存储或传输系统都无法保证绝对安全。请妥善保管账号凭据及 CLI 或 CI 令牌。',
        ],
      },
      {
        id: 'children',
        title: '11. 儿童',
        paragraphs: [
          '本服务不面向儿童，也不主动收集儿童的个人数据。如认为儿童已提供个人数据，请联系 support@tszones.com。',
        ],
      },
      {
        id: 'policy-changes',
        title: '12. 政策更新与联系',
        paragraphs: [
          '服务或数据实践变化时，我们可能更新本政策。最新版本及更新日期显示在本页。如有问题，请联系 support@tszones.com。',
        ],
      },
    ],
  },
};
