# Demo project

A six-segment original episode (about 40 seconds), only to show the formats. The story and characters are made up for this example.

```bash
node ../../pipeline/opendrama.mjs check 1
```

The check fails on purpose and lists the reference pictures that do not exist yet
(`refs/linxia/default/front-full.v1.png`, …). Put your own pictures there (character-refs from shuohao-skills makes
them), point `render.workflow` at your ComfyUI workflow, and `check 1` passes.
