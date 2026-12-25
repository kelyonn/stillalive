<p align="center">
  <img src="docs/readme/banner.svg" width="100%" alt="stillalive, the free API phone book: a red handset on sky blue over a page of APIs, with the dead ones crossed out.">
</p>

<p align="center">
  <b>Every free API, and which ones still pick up.</b><br>
  <sub>A phone book of the free public APIs in the open lists. A script calls every number four times a day and crosses out the dead ones.</sub>
</p>

<p align="center">
  <a href="https://kelyonn.github.io/stillalive/"><b>Open the phone book</b></a>
</p>

<p align="center">
  <sub>
    <a href="#overview">OVERVIEW</a> &nbsp;·&nbsp;
    <a href="#what-the-marks-mean">WHAT THE MARKS MEAN</a> &nbsp;·&nbsp;
    <a href="#how-it-works">HOW IT WORKS</a> &nbsp;·&nbsp;
    <a href="#run-it">RUN IT</a> &nbsp;·&nbsp;
    <a href="#credits">CREDITS</a>
  </sub>
</p>

<br>

<table>
  <tr>
    <td><sub>IN THE BOOK</sub><br><b>4,000+ APIs</b></td>
    <td><sub>ROUNDS</sub><br><b>4 a day</b></td>
    <td><sub>SERVER</sub><br><b>None. GitHub Actions and Pages.</b></td>
    <td><sub>DEPENDENCIES</sub><br><b>0</b></td>
    <td><sub>KEYS</sub><br><b>None</b></td>
  </tr>
</table>

## Overview

Lists of free APIs are long, and nothing in them says who's still there. stillalive calls them all and keeps the record.

New APIs join by themselves when any of the three lists adds them. Dead ones are crossed out, called once a week, and come back when they answer.

## What the marks mean

| Mark | Meaning |
|---|---|
| Picks up | Answered the last call |
| Call refused | Alive, but turned an unknown visitor away |
| Blocks our calls | Silent to us, but answered someone else's test within three weeks |
| Takes ages | Three slow answers in a row, against its own usual |
| Missed a call | Failed just now, twice |
| Not answering | Three or more failed calls over at least 24 hours |
| Crossed out | Two weeks of silence |

> [!NOTE]
> An API behind a key is called without one, so the book only knows that it answers. Many lists link a docs page, and then that page is what gets called. Each entry says which.

## How it works

```mermaid
flowchart LR
    lists[("three open lists")] -->|once a day| cat["data/apis.json"]
    cat --> round["scripts/round.mjs<br/>one small call each"]
    real["data/endpoints.json<br/>real addresses"] --> round
    round --> state[("data/state.tsv<br/>data/history")]
    state --> site["site/<br/>the phone book"]
```

**Gentle.** One request per API, a second apart on the same server. A "too many requests" answer means a day's rest.

**Hard to fool.** A failure is retried on the spot. If a quarter of the healthy APIs fail at once, the round is thrown away.

**Late is not dead.** GitHub can delay or skip a round. That leaves a gap, never a failure.

Know an API's real address? Add it to `data/endpoints.json`. It's used once it answers.

## Run it

Node 22 or newer. There is nothing to install.

```bash
npm test           # the rules, and weeks of rounds against a local server
npm run check      # one real round
npx serve site     # look at it
```

To host your own, set **Settings > Pages > Source** to **GitHub Actions**, then run the **Call round** workflow.

## Credits

The APIs come from [public-apis](https://github.com/public-apis/public-apis), [public-api-lists](https://github.com/public-api-lists/public-api-lists) and [marcelscruz/public-apis](https://github.com/marcelscruz/public-apis). [PolygonLab's weekly test](https://github.com/polygonlab-ai/public-apis-health) gives a second opinion, and the records from before the first round. All four are MIT, with their notices in [`site/licenses.txt`](site/licenses.txt). The fonts are Archivo and Nanum Pen Script, under the SIL Open Font License.
