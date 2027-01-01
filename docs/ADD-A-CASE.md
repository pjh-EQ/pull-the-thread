# Add a case

A case is one JSON file in `cases/`, plus one entry in `cases/index.json`. The quickest start is to copy an existing file, such as `cases/schmich.json`, and replace its contents.

## 1. Research it first

Follow `skill/pull-the-thread/SKILL.md`. Don't start the file until you have read the original, or can say exactly why you couldn't.

## 2. Write the file

| Field | What goes in it |
|---|---|
| `id` | Short, lower case, the same as the file name |
| `kind` | `Quote`, `Study`, `Fact` or `Story` |
| `title` | Two to four words |
| `claim` | The story, the way people usually tell it |
| `credited` | Who usually gets the credit |
| `researched` | The date you finished |
| `verdict` | `label` (four words at most) and `line` (one sentence) |
| `parts` | Three to five details for the hunch: `t` (the detail), `about` (`who`, `when`, `numbers`, `wording` or `event`), `status`, `truth` |
| `pulls` | Six steps: `kind`, `date`, `head` (two short lines), `text`, `status`, `src` |
| `asks` | Guesses before a reveal, keyed by the number of the pull they come before, counting from 0: `q`, `options`, `right` (the position of the right option, also from 0) |
| `original` | `name`, `date`, `place`, `who`, `scene`, `why`, `really`, `src` |
| `nodes` | The family tree, parents before children: `id`, `from` (the parent's id, or `null`), `also` (other parents), `date`, `title`, `text`, `change`, `role`, `link`, `src` |
| `versions` | The story at five moments: `date`, `where`, `text`, `changed`, `src` |
| `wonder` | One surprising true thing: `head`, `text`, `src` |
| `findings` | `claim`, `evidence`, `conf` (`High`, `Medium` or `Low`), `src` |
| `open` | What you could not settle |
| `method` | What you searched and what you could not open |
| `sources` | `id`, `title`, `url`, `read` (`source` if you read it there, `secondhand` if not) |
| `knit` | The sweater: `words` (one or two short lines), `motif`, `wool` |

`status` and `link` are `documented`, `likely` or `unproven`. `role` is `origin`, `version`, `deadend`, `correction` or `living`. `src` is a list of source ids.

The motifs are `sheep`, `monkey`, `frog`, `rat`, `panda`, `zebra`, `friends`, `cat`, `pigeon`, `city` and `yarn`. The wools are the undyed ones: `coal`, `sand`, `stone` and `oat`. To draw a new motif, add a small grid to `js/knit.js`. To put a scene under the sweater, add one to `js/exhibits.js` under your case's id.

Each case also has an ink-wash animal in two stages, `art/NAME-wash.webp` (soft colour, no lines or eyes) and `art/NAME.webp` (finished). Link your case to them in `OF` in `js/ink.js`; without that, the sheep steps in. To paint a new one, add a painter to `tools/ink/zen.py` and run `python3 tools/ink/zen.py art NAME NAME-wash`. It needs numpy, scipy and Pillow.

## 3. Write it well

- The first line of each `head` sets up, and the second pays off. Each should make sense alone.
- Keep quotes to one short line, with their source. Link to the original for the rest.
- Don't guess anyone's gender. Use the name, or "they", unless a source says.
- Nobody in the story should look foolish for repeating it.

## 4. Check it

```
node tools/check-cases.mjs
```

Then open the page, play your case from start to finish on a phone-sized window, and open every source link once.
