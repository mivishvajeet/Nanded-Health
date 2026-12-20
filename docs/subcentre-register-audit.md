# Nanded Sub-Centre register — source audit

**Status:** partial named roster; not a complete district directory.  
**Reviewed:** 18 December 2026.

## What was added

The curated JSON contains 67 named Sub-Centre locations extracted from the NHM, Health Department, Zilla Parishad Nanded document titled "Vacancy Sub Center for CHO". The source provides taluka, parent PHC and approved Sub-Centre name. One source serial number is absent (46); source row numbers are retained separately rather than silently renumbering the source.

A separate NHM ZP Nanded CHO seniority/transfer roster calculated service through 28 February 2025 includes additional Nanded Sub-Centre entries and columns for co-location, building status and CHO-post occupancy. The audit records building/co-location/post-status only for matched names. Individual CHO names and personal information are intentionally excluded.

## Aggregate context

MoHFW *Health Dynamics of India 2022–23* reports 377 rural Sub-Centres for Nanded as of 31 March 2023. This is an aggregate district count; it is not the number of records in this partial named roster.

An older Directorate of Health Services list, printed 25 August 2008, is indexed via a document-hosting mirror and shows taluka/PHC/Sub-Centre relationships. It is a valuable reconciliation lead, but the mirror is not treated as a current authoritative source.

## Important interpretation

- A CHO vacancy/transfer roster is an administrative staffing record, not a facility operation certificate.
- "CHO post occupied" is not equivalent to full staffing or facility functionality.
- "Own building" and "non-colocated" are reported attributes from the roster date, not a current building inspection.
- No coordinates, addresses, public phone numbers or live services are asserted.
- Null means not verified, not zero.
- No map markers are added in this milestone.

## Sources

- NHM, Health Department, Z.P. Nanded, "Vacancy Sub Center for CHO": https://cdnbbsr.s3waas.gov.in/s3f7696a9b362ac5a51c3dc8f098b73923/uploads/2025/06/20250617543371666.pdf
- NHM, Z.P. Nanded, inter-district transfer eligible-candidate seniority list with Nanded Sub-Centre details, service period through 28 February 2025: https://cdnbbsr.s3waas.gov.in/s3f7696a9b362ac5a51c3dc8f098b73923/uploads/2025/06/20250617912899955.pdf
- MoHFW, *Health Dynamics of India 2022–23*, Nanded district row, as of 31 March 2023: https://nhm.tn.gov.in/wp-content/uploads/2026/Key_Statistics/RHS/RHS%202022-23.pdf
- Directorate of Health Services, Maharashtra, "District wise locations of Subcentres", printed 25 August 2008 (indexed mirror; historical reconciliation only): https://www.yumpu.com/xx/document/view/12310254/district-wise-locations-of-subcentres-government-of-maharashtra-

## Next verification

Obtain the original DHS Maharashtra 2008/updated SC master file and current ZP Nanded AAM/SC list. Match every source row to a stable facility ID, PHC parent, revenue village/habitation and official coordinates. Reconcile the 377 aggregate before calling the directory complete.
