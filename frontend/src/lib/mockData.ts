import type { DataSummary, AgenticStoryResponse } from './api'

// ── Mock summary derived from screen_time_data.csv (200 rows) ─────────────
export const MOCK_SUMMARY: DataSummary = {
  total_rows: 200,

  screen_time_distribution: [
    { range: 'Less than 2h', count: 2,  pct: 1.0  },
    { range: '2–4h',         count: 28, pct: 14.0 },
    { range: '4–6h',         count: 58, pct: 29.0 },
    { range: '6–8h',         count: 52, pct: 26.0 },
    { range: '8–10h',        count: 34, pct: 17.0 },
    { range: 'More than 10h', count: 26, pct: 13.0 },
  ],

  age_group_dist: [
    { name: 'Below 18', count: 38 },
    { name: '18–24',    count: 106 },
    { name: '25–34',    count: 34 },
    { name: '35–44',    count: 14 },
    { name: '45+',      count: 8  },
  ],

  gender_dist: [
    { name: 'Male',   count: 134 },
    { name: 'Female', count: 66  },
  ],

  device_dist: [
    { name: 'Smartphone', count: 122 },
    { name: 'Laptop/PC',  count: 70  },
    { name: 'Tablet',     count: 4   },
    { name: 'Television', count: 4   },
  ],

  app_category_dist: [
    { name: 'Social Media',  count: 94 },
    { name: 'Productivity',  count: 46 },
    { name: 'Streaming',     count: 32 },
    { name: 'Messaging',     count: 20 },
    { name: 'Gaming',        count: 8  },
  ],

  activity_dist: [
    { name: 'Entertainment', count: 122 },
    { name: 'Academic/Work', count: 78  },
  ],

  period_dist: [
    { name: 'Morning (6AM–12PM)',   count: 20 },
    { name: 'Afternoon (12PM–6PM)', count: 62 },
    { name: 'Evening (6PM–10PM)',   count: 82 },
    { name: 'Late Night (10PM–6AM)',count: 36 },
  ],

  occupation_dist: [
    { name: 'Student',      count: 130 },
    { name: 'Professional', count: 70  },
  ],

  education_dist: [
    { name: 'High School or below', count: 52 },
    { name: 'Undergraduate',        count: 96 },
    { name: 'Graduate',             count: 52 },
  ],

  screen_time_by_age: [
    { age: 'Below 18', avg_score: 3.2 },
    { age: '18–24',    avg_score: 3.8 },
    { age: '25–34',    avg_score: 3.5 },
    { age: '35–44',    avg_score: 2.9 },
    { age: '45+',      avg_score: 2.6 },
  ],

  screen_time_by_occupation: [
    { occupation: 'Student',      high_pct: 62 },
    { occupation: 'Professional', high_pct: 48 },
  ],

  top_age_group:    '18–24',
  top_device:       'Smartphone',
  top_app_category: 'Social Media',
  top_period:       'Evening (6PM–10PM)',
  pct_high_usage:   30,
  pct_entertainment: 61,
}

// ── Mock agentic story ─────────────────────────────────────────────────────
export const MOCK_AGENTIC: AgenticStoryResponse = {
  quality_score: 8.5,
  iterations: 2,
  story: `Among 200 survey respondents, the portrait of screen time habits that emerges is
striking in both its scale and its concentration. The 18–24 age group accounts for
over half of all respondents and reports the highest average screen usage, with nearly
30% spending more than 8 hours daily in front of a screen. The smartphone is the
device of choice for 61% of users, and the evening hours between 6 PM and 10 PM
are consistently the peak period for digital engagement across all demographics.

Social media dominates app category usage at 47%, followed by productivity tools at
23% and streaming at 16%. What is particularly revealing is the split in intent:
61% of respondents describe their screen use as primarily entertainment-driven, while
39% report academic or work-related purposes. Among students — who make up 65% of
the sample — entertainment-driven usage climbs even higher, suggesting that digital
habits formed in youth may persist into professional life.

The data also reveals a meaningful generational divide. Respondents aged 35 and above
are more likely to use laptops and lean toward work-oriented screen activity, while
younger users overwhelmingly prefer smartphones for social media and streaming consumed
late at night. This device-activity pairing matters: research consistently shows that
late-night screen exposure disrupts sleep architecture, which in turn affects next-day
focus, mood regulation, and long-term academic or professional performance.

The path forward requires targeted rather than blanket intervention. For young users,
structured evening screen limits — particularly on social media — combined with
intentional transitions to productivity-focused usage could meaningfully shift
outcomes. For professionals and older demographics, the data suggests healthier
patterns are already emerging, offering a concrete reference point for what balanced
digital habits can look like in practice.`,

  agent_trace: [
    {
      agent: 'Data Analysis Agent',
      status: 'completed',
      output_preview: 'Key findings: 18–24 dominates (53%), Smartphone is primary device (61%), Social Media leads app usage (47%), Evening is peak period (41%), 30% report >8h daily screen time.',
      duration_ms: 1840,
    },
    {
      agent: 'Story Drafter Agent',
      status: 'completed',
      output_preview: 'Drafted 4-paragraph narrative covering demographic concentration, app category split, generational device differences, and targeted recommendations for reducing high-risk usage patterns.',
      duration_ms: 3210,
    },
    {
      agent: 'Emotional Moderator',
      status: 'completed',
      output_preview: 'Revised deficit framing to growth framing. Replaced "alarming" with "revealing". Ensured no demographic is singled out negatively. Added forward-looking language in conclusion.',
      duration_ms: 2150,
    },
    {
      agent: 'Fact Checker & Quality Evaluator',
      status: 'completed',
      output_preview: 'Score: 7/10 — Statistics accurate. Recommend adding specific % figures to paragraph 2 and strengthening the actionable recommendation with a concrete example.',
      duration_ms: 1920,
    },
    {
      agent: 'Refiner Agent',
      status: 'completed',
      output_preview: 'Iteration 1: Added % figures for social media (47%) and streaming (16%). Replaced vague "consider reducing" with "structured evening screen limits" recommendation.',
      duration_ms: 2780,
    },
    {
      agent: 'Fact Checker & Quality Evaluator',
      status: 'completed',
      output_preview: 'Score: 8.5/10 — Significant improvement. Statistics well-integrated, narrative flows naturally, recommendation is specific and actionable. Approved.',
      duration_ms: 1420,
    },
  ],
  metadata: {
    model: 'llama3.1:8b (demo)',
    max_iterations: 3,
    threshold: 8,
    agents_run: 6,
  },
}

export const MOCK_BASIC_STORY = `This survey of 200 respondents paints a vivid picture of modern screen time habits.
The 18–24 age group is the most represented at 53% of respondents, and they also
report the heaviest usage — nearly one in three spending more than 8 hours per day
on screens. The smartphone is by far the dominant device at 61%, used primarily for
social media in the evening hours.

The most telling split is in purpose: 61% of respondents describe their screen time
as primarily entertainment — social media, streaming, and gaming — while only 39%
report academic or work-related use. Among students, who make up 65% of the sample,
this entertainment skew is even more pronounced. Late-night usage (10 PM–6 AM) is
disproportionately entertainment-driven, which has well-documented effects on sleep
quality and next-day cognitive performance.

The data points to one clear opportunity: a shift in when and how screens are used,
rather than simply how much. Protecting morning hours for productive screen use,
setting a firm limit on social media after 9 PM, and choosing a laptop over a
smartphone for academic tasks are three concrete changes that align with what the
highest-functioning segment of this dataset already does naturally.`
