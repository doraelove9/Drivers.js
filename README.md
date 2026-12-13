# Drivers.js

`Driver.js` をより直感的かつ柔軟に使えるように拡張したラッパーライブラリです。

## 読み込み方法

GitHub Pages で公開した `drivers.js` を読み込むだけで動作します（本家 `driver.js` が未読み込みの場合は自動で CDN から読み込みます）。

```html
<script src="https://doraelove9.github.io/Drivers.js/drivers.js"></script>
```

## 追加機能

### 1. `popover.outofrange` (boolean)
暗いオーバーレイ部分をクリック/タップしたときにツアーを閉じるかどうかを指定します。

- `true`（デフォルト）: 暗い背景をタップで終了する
- `false`: 暗い背景をタップしても終了しない（`×` ボタンは維持）

### 2. `popover.style` (string)
ポップオーバーのテーマを 3 種類から選べます。

- `"usually"`: 標準のスタイル
- `"black"`: ダークでかっこいいスタイル
- `"white"`: クリーンで白いスタイル

### 3. `.arrange(callback)` / `steptext` / `step` / `d.isPopover`
ステップ表示のカスタマイズとポップアップ表示状態の判定ができます。

```js
driver({
  showProgress: true,
  popover: {
    outofrange: false,
    style: "black"
  },
  steps: [
    { element: "#step1", popover: { title: "1", description: "最初" } },
    { element: "#step2", popover: { title: "2", description: "次" } },
    { element: "#step3", popover: { title: "3", description: "最後" } }
  ]
}).arrange(d => {
  d.steptext = `${d.step.start} / ${d.step.now} / ${d.step.end}`;
  if (d.isPopover === true) {
    console.log("表示されてるね！");
  }
}).drive();
```
