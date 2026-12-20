# Metrics

## North Star

Track **qualified Meterline calls held from completed reports per rolling 30 days**. A held call qualifies once the prospect confirms a production workload and supplies a spend range or credible monthly volume that Meterline can serve. This is a lead-generation tool for occasional buying and optimization moments. A high report count matters when the reports help prospects arrive with enough context to decide whether they should buy capacity.

## Three inputs

1. **Real-workload completion rate.** Percentage of first-time calculator visitors who calculate a report after entering or editing a workload. Track example-only usage separately so a useful demo does not inflate demand.
2. **High-savings share.** Percentage of completed real-workload reports with more than $1,000 in modeled monthly savings. This checks whether the distribution plan reaches the intended teams. Record the band, since exact spend may be confidential.
3. **High-savings booking rate.** Percentage of high-savings reports that produce a booked call. Also reconcile attendance and qualification in the CRM to learn where booked calls fall out of the North Star.

## First instrumentation

Capture first-party, anonymous events for intake started, manual fallback, report calculated, share created, and call intent or booking. Keep a session identifier, acquisition channel, sample-versus-edited flag, workload-count band, savings band and intake error class. Keep raw descriptions, tokens from prompts and email addresses out of analytics. Link booked calls to report IDs through consented CRM records. This describes planned instrumentation. The product currently captures the contact and report on opt-in.

## Change-of-direction threshold

If fewer than 5% of high-savings users book a call after at least 100 high-savings reports, review the interviews and inspect the report-to-call experience before investing further in traffic. Repeat measurements across acquisition channels so one launch-day audience cannot dictate the product change.
