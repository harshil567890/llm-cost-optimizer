# Retrospective

**Candidate to complete.** Each of the five answers requires 150–400 words in your own voice. The notes below are evidence from the local Codex collaboration that you can verify before using in your account.

## 1. Hardest bug and how I found it

[Describe your own investigation, including what you suspected, tried and found.]

## 2. A decision I reversed

[Describe a real decision and the evidence that changed it.]

## 3. How the intake prompt evolved

[Include a real failing input from your own prompt trial, the result you observed and the edit you tried. The local validation tests deliberately exercise ambiguous, null, truncated and invalid fields. They did not run the production model.]

## 4. How I used AI coding tools

[Explain your review, corrections, what you did yourself, and one actual time you caught an AI error.]

**Observed in this collaboration:** Codex read the assignment PDF, researched official provider documentation, implemented the local project, drafted its documents and ran local verification. Codex originally wrote an exact floating-point expectation for the $0.67 cache contribution. The test failed because the asserted value was `0.6699999999999999`. It now asserts with a numeric tolerance and checks that the line totals reconcile. This observation is separate from the candidate’s personal account of AI use.

## 5. Self-rating with reasons

[Supply one rating out of 10 and at least one sentence of reasoning for each of discipline, code quality, design sense, problem-solving and product thinking.]
