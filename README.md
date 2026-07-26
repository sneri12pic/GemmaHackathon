# GemmaHackathon

A study companion that turns a topic — or a pile of documents, lectures and videos — into a
visual **Tree Roadmap**, then walks the learner through it with a calm, animated bunny instead
of a stopwatch.

The product goal is motivational, not just organisational: replace deadline pressure and human
accountability with a companion, gentle pacing, and visible progress.

---

## Product overview
### 1. Onboard & build the tree

A learner enters a topic or uploads documents, lectures or videos, picks a learning preference,
and Gemma builds a visual tree map of the subject. Unfinished topics render grey; finished
topics glow with colour. Trees can also be entered manually instead of generated.
_(issues #2, #3)_

### 2. Personalisation

A mandatory onboarding screen captures the learner's preferred explanation style — **Analogies**,
**Simple Terms**, or **Complex** — saved to the global user profile and used to shape every
later AI response. _(issue #14)_
### 3. The Study Room

A room built around the material: a header with the rabbit animation, Gemma-generated headers
from uploaded files and user input, video headers with timecodes, and a shared canvas for notes
and drawings. _(issue #4)_

### 4. The 10-minute hook

The learner clicks a topic and commits to *just 10 minutes*. A cute animated bunny pushes a
boulder across the top of the screen — shifting the mood from high-pressure deadline to a
relaxed, shared activity. The bunny is the accountability partner: the boulder's position on the
bar *is* the session progress. _(issues #6, #11)_

### 5. Adaptive pacing & help

- Idle time is tracked during a sprint. Past **120 seconds** of idle, the bunny animation pauses
  and a clickable bubble offers a micro-intervention via the Gemma API. _(issue #12)_
- Overwhelm is detected from backspace patterns, rapid toggling between resources, or two
  minutes of inactivity — surfacing a gentle `?` bubble with an AI micro-hint. _(issue #5)_

  ### 6. Breaks & decompression

Work/break routines of **25/5** or **50/10**. At the end of a cycle the bunny sits down and
offers *Start Next Sprint*, *End Session*, or *Take Break*, plus optional AI-generated rewards.
Decompression loops run at 24 or 50 minutes with animated rabbit visuals in place of a digital
timer, and always keep a clear exit visible. _(issues #7, #13)_

### 7. Stickers, streaks & weak spots

- On completing a node the learner tags it with a sticker: 🔴 **Struggling**, 🟡 **Okay**,
  🟢 **Nailed it**. Stickers live permanently on the node. _(issues #8, #15)_
- Nodes move from greyscale to vibrant colour as they complete, acting as visual streaks and
  positive reinforcement. _(issue #10)_
- A single **Review Weak Spots** button dims every green and yellow node and highlights only
  the red ones. _(issues #9, #15)_

  ### 8. The picture over time

Node colours and stickers persist across sessions, so the tree becomes a heatmap of the
learner's history. The dashboard scales visually as the tree grows, without turning into
clutter. _(issue #16)_

