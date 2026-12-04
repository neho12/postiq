# model-router

Routes each prompt to the cheapest model that can handle it. Simple prompts (questions, translations, renames, short explanations) run on Haiku, moderate ones on Sonnet, and complex work (design, refactors, debugging, multi-file changes) stays on the session's main model. Rules decide first. In `auto` mode, a Haiku classifier decides the unclear cases. A cheap turn that keeps calling tools escalates back to the main model (after 4 steps on Haiku, 10 on Sonnet).

Commands: `/route auto`, `/route heuristic`, `/route off`, `/route` (mode and stats).

Note: each model keeps its own prompt cache, so switching models costs one uncached request.

## Install

In a Claude Code terminal session:

```
/plugin install model-router --marketplace neho12/model-router
```

Answer `y` to add the marketplace, then choose a scope (user scope loads it in every session on that computer).
