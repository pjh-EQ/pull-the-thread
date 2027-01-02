# Pull the Thread

**Everybody knows the story. Almost nobody knows where it began.**

Pull the Thread is an interactive mystery about the quotes, studies and stories that people love to repeat. Each one is a hand-knitted sweater: the comfort of what we think we know. You say which detail feels wrong, then you pull the yarn. Row by row the sweater comes apart and gives up a clue, a suspect, a twist, and the real source.

Every case ends with:

- **Your hunch**, beside what the sources say
- **A family tree** of versions, with its forks, dead ends and living branches
- **The original** person or study, in its own time
- **An autopsy report** to keep, with every claim graded and every source listed

## The eight cases

| Sweater | The story people tell | What the thread leads to |
|---|---|---|
| Five Monkeys | Monkeys attack whoever climbs a ladder, and never learn why | No such experiment found |
| Hard and Soft | Kurt Vonnegut's advice on New York and San Francisco | Mary Schmich wrote it |
| The Boiling Frog | A slowly warmed frog never jumps out | Real experiments, changed on the way |
| The Hopeful Rats | Rats swim for 60 hours once they have hope | A real study with a new plot |
| The Patient Bamboo | Nothing for five years, then ninety feet in weeks | Two truths, wrongly joined |
| The Calm Zebra | Zebras shake it off and graze minutes later | Half fair, half unmeasured |
| Keep Going | Churchill on going through hell | No sign of Churchill |
| Fourier's Escape | Hours from the guillotine, saved by luck | Real danger, a sentence nobody can prove |

Two small surprises wait for people who pull everything, or who miss most of their guesses. They link to songs on YouTube and to the band’s own sticker on GIPHY. The paintings are original, made with code. There are two tracks to choose from. Grunge is original too, played by Peter and mixed with code. Indie is the opening of “Empireland” by Neil Fernandes, used under its CC BY 4.0 licence. No other recording, melody or lyrics are in this repository.

## The community shelf

Anyone can send in a story they have traced, and it hangs on the page for everyone. It is a **candidate** until it is:

1. **Researched:** somebody followed it back as far as they could.
2. **Cited:** every claim shows a source you can open, or says it is unproven.
3. **Checked:** someone other than the sender opened every source, by hand or with Claude, and the project's owner approved it.

| Step | Who | How |
|---|---|---|
| Send | Anyone with a GitHub account | The **Send** button on the page, or the "Send a story to the shelf" issue form |
| Hang | A collaborator | Put the `hang it` label on the issue |
| Check | Anyone with a GitHub account, except the sender | `/check people 6/6` or `/check claude 6/6` in a comment. See `docs/CHECK-A-THREAD.md` |
| Approve, or take down | The owner, and nobody else | `/approve` counts every check in the comments. `/approve lee mira` counts only the checks by those two. `/take-down` removes the story |

The badges are **Checked by people** and **Checked with Claude**, always with the name of whoever did it. No badge says "verified", because a check can be wrong. Nothing unchecked is ever graded above "likely".

## Share one story

Every story, every clue and every family tree has its own link, made by the **Share** button beside it:

| Link | Opens |
|---|---|
| `/monkeys/` | The whole story, from the hunch |
| `/monkeys/clue-4/` | One clue, with a way back to the start |
| `/monkeys/trace/` | The family tree and its sources. This one gives the ending away |

`tools/share-pages.mjs` makes a small page for each link when the site is built, so that a shared link shows the story's own title and picture. On your own computer the same places open with `#monkeys`, `#monkeys-clue-4` and `#monkeys-trace`.

## Try your own

There are two ways to trace something new.

1. **On Claude.** When the page runs as a Claude artifact and web search is available to the viewer, it can run a quick first search itself. Claude asks the viewer first and uses the viewer's own allowance. People outside the owner's organization don't get this, so they use the second way.
2. **Anywhere.** Copy the detective's brief from the page, paste it into an assistant that can search the web, and paste the answer back. The page knits the tree.

A quick trace is never graded above "likely", because nobody has read its sources in full.

## Run it yourself

It is plain HTML, CSS and JavaScript, with no build step and nothing to install.

```
python3 -m http.server 8000
```

Then open `http://localhost:8000`. It needs a small web server because the page loads its case files. The typeface, Inter Tight, comes from Google Fonts.

## What is inside

| Path | What it does |
|---|---|
| `index.html`, `css/` | The page and its look |
| `js/knit.js` | Draws the sweaters stitch by stitch and unravels them |
| `js/tree.js` | Lays out the family tree |
| `js/trace.js` | The detective's brief, and the checks on whatever comes back |
| `js/report.js` | The report as text, a page or a picture |
| `js/ink.js`, `art/` | The ink-wash animals, each in two stages: soft colour first, then the finished picture as the evidence comes in |
| `art/making/` | Three earlier frogs, kept for the behind-the-scenes section |
| `js/sound.js`, `audio/` | The sound, off until the visitor turns it on, with a slider between two tracks at the same loudness. **Indie** (`indie.mp3`, `indie-end.mp3`) is the first four bars of [Empireland](https://freemusicarchive.org/music/neil-fernandes/single/empireland/) by Neil Fernandes, where the guitar plays alone. `tools/indie/cut.py` cuts it from the downloaded song. **Grunge** (`loop.mp3`, `end.mp3`) is “Undone Grunge”, an original guitar loop inspired by Weezer’s “Undone – The Sweater Song”, built from strums that Peter Jin Hong played and recorded. The file is the 24 seconds Peter picked by ear: two rounds and the first chord landing again. Each pull plays both rounds, with a quick fade in and a long fade out. The last pull ends on one last chord. `tools/guitar/played.py` builds it from the twelve strums in `tools/guitar/strums/`, with a warm amplifier, a big room and a soft bass. The G is played by the F sharp strums, because a second string rang through every G in the recording |
| `js/exhibits.js` | The drawings under each sweater |
| `js/app.js` | The game itself |
| `cases/` | One file for each of the eight stories |
| `community/`, `js/shelf.js` | The shelf: its list, one file for each story sent in, and what each badge means |
| `tools/community.mjs`, `.github/` | The form, the shelf's rules, and the page's own website |
| `docs/ADD-A-CASE.md` | How to add a story |
| `skill/` | The tracing method, written so that a person or an assistant can follow it |
| `tools/share-pages.mjs`, `art/share/` | The small pages behind each shared link, and their pictures |
| `tools/check-cases.mjs` | Checks the case files |

## How we decide what is true

- **Documented:** a dated source shows it.
- **Likely:** a source supports it, but something is missing.
- **Unproven:** nothing was found, or the sources contradict it.

"Not found" describes a search. It does not prove that nothing exists. If you know an older copy of any of these stories, that is the best contribution you can make.

The eight cases were researched and written with AI on January 1, 2027. Some older sources could only be read second-hand, and each case says which. Open the sources before you quote a case.

## Why it exists

You can always pull on the thread. The question is not whether AI is smarter than we are. It is how we use our own intuition and creativity beside it. Human experience is the well that inspiration comes from, and AI can help us explore it.

## Credit

Created by Peter Jin Hong, humans+AI. To cite it, see `CITATION.cff`. Thanks are in `ACKNOWLEDGEMENTS.md`.

## Licence

- **Code** (`index.html`, `css/`, `js/`, `tools/`): MIT, in `LICENSE`.
- **Stories and words** (`cases/`, `skill/`, `docs/`, the paintings in `art/`, the Grunge loop in `audio/loop.mp3` and `audio/end.mp3`, the recorded strums in `tools/guitar/strums/`, and the text on the page): Creative Commons Attribution 4.0 International (CC BY 4.0), in `LICENSE-STORIES`.
- **The clothes hanger**: [Clothes Hanger](https://thenounproject.com/icon/clothes-hanger-7905/) by Justin Alexander from Noun Project, CC BY 3.0, redrawn. It keeps its own licence.
- **The Indie track** (`audio/indie.mp3`, `audio/indie-end.mp3`): [Empireland](https://freemusicarchive.org/music/neil-fernandes/single/empireland/) by Neil Fernandes, from Free Music Archive, [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). Only the opening bars, looped and faded. It stays under its own licence, so credit Neil Fernandes, not this project.

You can use, change and share both, including commercially. Keep the copyright notice with the code. With the stories, credit Peter Jin Hong, link to the licence, and say what you changed.

Short quotes inside the stories belong to their authors and are not covered. Each one names its source.
