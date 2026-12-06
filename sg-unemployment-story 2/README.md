# The number that hides two problems: Singapore's unemployment story

An interactive, scroll-driven data story about resident unemployment in Singapore, 2015–2025, built with HTML, CSS, JavaScript and [D3.js v7](https://d3js.org/).

Singapore's headline unemployment rate recovered fully after COVID-19. The story shows what that single number hides: young residents lose jobs most often, older residents stay unemployed longest, degree holders have lower unemployment in mid-career but not after 50, and since 2021 there have been more vacancies than jobseekers.

## How to run

No installation or build step is needed.

- **Locally:** open `index.html` in any modern browser (Chrome, Edge, Firefox, Safari).
- **VS Code:** open the folder and use the *Live Server* extension, or simply open `index.html` in a browser.
- **GitHub Pages:** in the repository go to *Settings → Pages*, choose the branch and the root folder, and the site is published at `https://<username>.github.io/<repo>/`.

D3 is included locally (`d3.v7.min.js`), so the site also works offline.

## Story structure

| Section | Question | Main charts |
|---|---|---|
| The headline | Is unemployment improving, and what does the overall rate hide? | Quarterly rate with COVID band, morphing into age-group lines |
| Chapter 1: Who | Which age group has the highest unemployment rate, and does it differ for men and women? | Age-group lines; men vs women dumbbell chart with year player |
| Chapter 2: How long | Who struggles longest to get back to work? | Waffle charts (100 people per age group); long-term trend |
| Chapter 3: Degrees | How does unemployment differ for people with and without a degree, and did the gap change in 2020–21? | Small multiples with shaded gap between degree and non-degree |
| Chapter 4: Courses | Which course types have weaker job outcomes? | Re-sorting bar race 2013–2024; trend by course cluster |
| Chapter 5: People or jobs | Which past jobs and industries have the highest unemployment, and were there enough vacancies? | Dot plots; vacancy ratio; industry quadrant scatter |
| Chapter 6: COVID | How did COVID affect unemployment, and who recovered fastest? | Index to 2019; two-panel unemployment vs vacancies; diverging bars |
| Chapter 7: So what | What does it mean for each group, and where should support go? | "How often vs how long" scatter with yearly trails; group cards |
| Chapter 8: Beyond age | Which qualification levels and age groups are most affected, in rates and headcounts? | Qualification-level lines; headcount lines |

## Interactivity

- **Scrollytelling:** each chapter has a pinned chart that changes as the story text scrolls past.
- **Global filters** (top bar): Sex, Qualification and Long-term threshold (25+ or 52+ weeks), applied to every chart that has those splits. Chips on each chart show which filters apply.
- **Per-chart filters:** line splits, age groups, periods, sorting, measures, universities, base years, breakdowns and year players.
- **Clickable legends** show or hide individual lines.
- **Tooltips** on every line, bar and dot.
- **Scales to any screen:** text size grows with the screen width (body text never below 16px / 12pt), and charts redraw to fill wide and projector screens, with proportional side padding.
- **Chapter openers:** each chapter opens with a large red chapter number on the left and its title, research question and intro stacked beside it, fading in as the chapter scrolls into view.
- **Data tables:** each chart opens a panel with the data for the current view plus the complete underlying datasets, with search, Copy CSV and Download CSV.

## Project structure

```
sg-unemployment-story/
├── index.html        Page structure and all story text
├── style.css         All styles (layout, scrollytelling, charts, responsive)
├── script.js         All site code: calculations, D3 charts, filters, data tables
├── data.js           The datasets (const DATA), pre-processed from data.gov.sg
├── d3.v7.min.js      D3.js v7 chart library (local copy, so the site works offline)
└── README.md         This file
```

`index.html` loads `style.css`, then `d3.v7.min.js`, `data.js` and `script.js`, in that order. Open `index.html` in any browser; no server or build step is needed.

## Data sources

All data comes from [data.gov.sg](https://data.gov.sg), published by the Ministry of Manpower (MOM) and the Ministry of Education (MOE):

- Resident Unemployment Rate, Quarterly (MOM)
- Unemployed Residents by Age, Duration of Unemployment and Sex, June (MOM)
- Resident Unemployment Rate by Age, Highest Qualification and Sex, June (MOM)
- Unemployed Residents by Age, Highest Qualification and Sex, June (MOM)
- Graduate Employment Survey: NTU, NUS, SIT, SMU, SUSS and SUTD (MOE)
- Unemployed Residents Who Worked Before by Age, Previous Occupation and Sex, June (MOM)
- Employed Residents by Occupation, Age and Sex, June (MOM)
- Unemployed Residents Who Worked Before by Age, Previous Industry and Sex, June (MOM)
- Employed Residents by Industry, Age and Sex, June (MOM)
- Job Vacancy to Unemployed Person Ratio, Quarterly (MOM)
- Number of Job Vacancy by Industry, Annual (MOM)
- Number of Job Vacancy by Occupation, Annual (MOM)

## Method notes

- **Age groups:** Younger = 15–29, Middle = 30–49, Older = 50+.
- **Age-group rates** are rebuilt from MOM's June tables (labour force = unemployed ÷ rate × 100, summed across cells). They match MOM's official June rate within 0.06 percentage points in every year. The validation table is at the bottom of the page.
- **Long-term unemployed** = out of work 25 weeks or more (MOM definition). Median weeks are estimated by interpolating within MOM's duration bands.
- **Rates by previous job or industry** = unemployed who last worked there ÷ (employed + those unemployed). First-time jobseekers are excluded.
- **Graduate Employment Survey** cluster values are simple averages across degrees.
- All patterns are associations, not proof of cause.
