---
category: Foundations
---
# LabFetchRoot

Wrap every screen in `LabFetchRoot` once. It sets the warm paper background, charcoal text, the Atkinson Hyperlegible fonts and the theme. Without it, components still pick up the tokens from `:root`, but the page background and font won't be set.

- `theme="auto"` (default) follows the device's light/dark setting. Use `light` or `dark` only when the user picked one.
- `contrast="high"` switches to the accessibility theme: 7:1 text, 18 px body, 56 px targets.

```tsx
<LabFetchRoot theme="auto">
  <App />
</LabFetchRoot>
```
