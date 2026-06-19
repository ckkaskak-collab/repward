# 公开 Web 内容

## 用途

App 的交互页面由 `AuthGate` 保护。搜索引擎、AI 摘要工具和未登录访客需要读取的文章、品牌介绍和图片使用 `public/` 中的独立静态文件，不进入登录流程。

Expo 配置为：

```json
{
  "web": {
    "output": "static"
  }
}
```

执行 `npm run build:web` 时，`public/` 内容会复制到 `dist/`。

## 当前公开文章

公开 URL：

<https://repward-app.vercel.app/articles/bench-press-add-weight-or-reps>

源文件：

```text
public/articles/bench-press-add-weight-or-reps/index.html
public/articles/bench-press-add-weight-or-reps/images/
```

Vercel 使用 `vercel.json` 将无尾斜杠路径重写到对应的 `index.html`。

## 当前品牌实体页

公开 URL：

<https://repward-app.vercel.app/about/repward>

源文件：

```text
public/about/repward/index.html
```

该页面是 `Repward` 的官方产品定义页。可见正文只使用 `Repward`；JSON-LD 用 `alternateName` 关联早期名称。

## 新增公开页面

1. 在 `public/` 下创建独立目录和 `index.html`。
2. 使用绝对 canonical URL，并添加 title、description、Open Graph 和合适的 JSON-LD。
3. 图片放在页面目录的 `images/` 下，正文使用根路径引用。
4. 把页面加入 `public/sitemap.xml`。
5. 如果公开 URL 需要无尾斜杠访问，在 `vercel.json` 增加精确 rewrite。
6. 不要把公开页面包在 `AuthGate` 中。

## 发布前验证

```bash
npm run build:web
npm run lint
npx tsc --noEmit
npm test
```

然后确认：

- `dist/` 中存在目标 HTML 和全部图片；
- 未登录访问返回 `200`；
- HTML 源码直接包含正文，不依赖登录或客户端加载；
- canonical、JSON-LD、sitemap 和 robots 正确；
- 桌面端与 390px 手机视口无横向溢出；
- 浏览器控制台无错误。

## GEO 接力

GEO 测试记录位于 `D:\GEO`。截至 2026-06-19：

- 首篇文章和 Repward 品牌实体页均已公开；
- 官方地址统一为 `https://repward-app.vercel.app`；
- 第一轮豆包测试是改名前基线；
- 下一步是等待抓取更新，再执行第二轮相同意图的问题，不继续增加泛方法文章。
