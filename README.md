# astro-theme-spectrum

以 [Allo](https://allo.joshpuckett.me) 可变字体、Tailwind CSS 4 与 MDX 构建的 Astro 主题起点。

```sh
pnpm install
pnpm dev
```

## 技术栈

- Astro 7 + `@astrojs/mdx`
- Tailwind CSS 4，通过 `@tailwindcss/vite` 接入
- `allo-font`：`Allo` 可变字体（`wght` / `opsz` / `ROND`）及九个斜体字重

## 字体

字体在 `src/layouts/BaseLayout.astro` 顶部引入：

```astro
import "allo-font";
```

主题在 `src/styles/global.css` 中把 `--font-sans` 指向 `Allo`，正文默认
`font-variation-settings: "ROND" 50`。

需要更小的体积时可以改用 `import "allo-font/friendly";`（圆润度固定为 50）。

## 亮暗主题

- 默认跟随系统 `prefers-color-scheme`，`<head>` 里的内联脚本在首屏渲染前设置
  `html.dark`，避免闪烁。
- 头部按钮手动切换，选择写入 `localStorage.theme`，之后以手动选择为准。
- 颜色令牌在 `:root` / `.dark` 中定义，通过 `@theme inline` 映射为 Tailwind 颜色；
  Tailwind 的 `dark:` 变体由 `@custom-variant dark` 绑定到 `.dark` 类。
