# Initial operating cost comparison

Pricing checked 3 January 2027 (Australia/Sydney), in USD before tax. Prices
change; confirm them again immediately before purchasing.

## Parents LMS baseline

| Service | Current published starting price | Planning note |
| --- | ---: | --- |
| Vercel Pro | $20/month | Hosting plan with $20 included usage credit; overages and tax may apply |
| Supabase Pro | $25/month | Includes a project, $10 compute credit, daily backups retained 7 days; usage/add-ons may apply |
| Error monitoring | Not fixed here | Depends on the selected monitoring endpoint and event volume |
| Domain and email | Not fixed here | Domain registrar and email delivery vary by provider |
| Baseline hosting + database | **About $45/month** | Before monitoring, domain, email, tax, storage/egress overages and PITR |

Point-in-Time Recovery is listed by Supabase as an additional $100/month for a
7-day retention option. Treat that as an optional recovery upgrade, not part of
the $45 baseline.

## Paid LMS comparison

TalentLMS currently lists a free plan for up to 5 users and 10 courses. Its
Core plan is listed at $119/month for up to 100 active users, with annual billing
discounts shown on the pricing page. That plan includes a managed LMS service,
support and built-in training features; it is not a like-for-like infrastructure
comparison.

For a small pilot, Parents LMS has a lower direct subscription baseline but
requires the business to operate deployments, backups, monitoring, email and
support. TalentLMS costs more at the Core tier but transfers much of that
operational responsibility to the vendor. A final choice should include the
business's own value for setup time, support time, compliance needs and desired
features.

Sources:

- [Supabase pricing](https://supabase.com/pricing)
- [Vercel pricing](https://vercel.com/pricing)
- [TalentLMS pricing](https://www.talentlms.com/prices)
- [TalentLMS plan details](https://help.talentlms.com/hc/en-us/articles/9652402239516-How-TalentLMS-subscription-plans-work)

