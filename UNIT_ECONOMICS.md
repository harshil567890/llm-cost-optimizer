# Unit economics

## Contract assumptions

Assume a converted engineering team buys a $5,000 monthly capacity contract on a 12-month commitment, or $60,000 in annual contract value. Assume Meterline keeps a 25% gross margin after capacity costs. Annual gross profit is $15,000 and monthly gross profit is $1,250 before acquisition and corporate overhead. These are scenario assumptions for a fictional business. The calculator’s advertised 20% discount is a customer-side savings assumption and does not establish Meterline’s actual margin.

## Acquisition costs

Use the 100 completed real-workload reports from [GTM.md](GTM.md) as a monthly cohort. Assume 10% of completed reports book calls and 20% of booked calls become customers. Use $75 per staff hour, 30 minutes per booked call, no paid traffic and $50 in shared infrastructure for the cohort. Assign the infrastructure in proportion to report volume. The table allocates call time across channels at the same assumed conversion rate.

| Channel | Reports | Channel labor | Calls and infrastructure | Expected customers | CAC |
| --- | ---: | ---: | ---: | ---: | ---: |
| Developer communities | 45 | 8 h × $75 = $600 | $191.25 | 0.90 | $879 |
| Practitioner partnerships | 25 | 6 h × $75 = $450 | $106.25 | 0.50 | $1,113 |
| Founder-led outreach | 20 | 10 h × $75 = $750 | $85.00 | 0.40 | $2,088 |
| Meterline capacity channel | 10 | 3 h × $75 = $225 | $42.50 | 0.20 | $1,338 |

Total monthly acquisition cost is $2,450 for two expected customers, or $1,225 CAC. At $1,250 monthly gross profit the payback is approximately one month if the contract ramps immediately. Cohorts are small, so one missed deal changes the result sharply. Track qualified demand and actual sales time before counting this as a reliable channel.

## Required funnel and $1M in ARR

Let `b` be the share of reports that book calls and `c` the share of booked calls that pay. The cohort breaks even on first-year gross profit when `100 × b × c × $15,000 ≥ $2,075 + 100 × b × $37.50`. At a 10% booking rate, calls must close at 1.64% or higher. At a 20% close rate, at least 0.71% of reports must book calls. A three-month payback at a 10% booking rate requires a higher close rate of 6.54%.

At $60,000 ARR per contract, 17 active customers produce $1.02M ARR. Assume three months for setup and initial sales, followed by 15 months with a repeatable 100-report cohort. Even 8% booking and 15% closing yield 1.2 customers a month, or 18 new contracts over 15 months. Retaining 17 at month 18 gets past $1M ARR. The fragile assumptions are sales capacity, the share of visitors with production-scale workloads and customers renewing after the first contract year. Track those with actual bookings, realized margins and contract dates.
